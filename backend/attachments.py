"""Attachment storage, validation, and text extraction."""

from __future__ import annotations

import base64
import binascii
import html
import mimetypes
import os
import re
import shutil
import subprocess
import tempfile
import uuid
import zipfile
from pathlib import Path
from typing import Any
from xml.etree import ElementTree


UPLOADS_DIR = Path(__file__).parent.parent / "data" / "uploads"
MAX_UPLOAD_BYTES = 20 * 1024 * 1024
MAX_EXTRACTED_TEXT_CHARS = 120_000

TEXT_EXTENSIONS = {".txt", ".md", ".markdown", ".csv", ".tsv", ".json", ".log", ".py", ".js", ".jsx", ".ts", ".tsx"}
IMAGE_EXTENSIONS = {".png", ".jpg", ".jpeg", ".webp", ".gif"}
DOCUMENT_EXTENSIONS = {".pdf", ".docx", ".xlsx"}

IMAGE_MIME_TYPES = {"image/png", "image/jpeg", "image/webp", "image/gif"}
TEXT_MIME_TYPES = {
    "text/plain",
    "text/markdown",
    "text/csv",
    "text/tab-separated-values",
    "application/json",
}
DOCUMENT_MIME_TYPES = {
    "application/pdf",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
}


class AttachmentError(ValueError):
    """Raised when an uploaded attachment fails validation or processing."""


def store_attachment(
    *,
    conversation_id: str,
    filename: str,
    content_type: str,
    data_base64: str,
    uploads_dir: Path | str | None = None,
) -> dict[str, Any]:
    """Validate and persist a base64-encoded attachment."""
    original_name = sanitize_filename(filename)
    suffix = Path(original_name).suffix.lower()
    content_type = normalize_content_type(content_type, suffix)
    kind = classify_attachment(suffix, content_type)
    data = decode_base64_payload(data_base64)

    if len(data) > MAX_UPLOAD_BYTES:
        raise AttachmentError(f"File too large. Max size is {MAX_UPLOAD_BYTES // 1024 // 1024}MB.")

    uploads_root = uploads_dir or UPLOADS_DIR
    attachment_id = str(uuid.uuid4())
    stored_name = f"{attachment_id}{suffix or '.bin'}"
    conversation_dir = safe_conversation_dir(uploads_root, conversation_id)
    conversation_dir.mkdir(parents=True, exist_ok=True)
    path = conversation_dir / stored_name
    path.write_bytes(data)

    extracted_text = extract_text(path, kind, suffix)

    return {
        "id": attachment_id,
        "conversation_id": conversation_id,
        "original_name": original_name,
        "stored_name": stored_name,
        "content_type": content_type,
        "size": len(data),
        "kind": kind,
        "extracted_text": extracted_text,
    }


def build_attachment_parts(
    attachments: list[dict[str, Any]],
    *,
    uploads_dir: Path | str | None = None,
) -> list[dict[str, Any]]:
    """Build internal text/image parts from stored attachment metadata."""
    uploads_root = uploads_dir or UPLOADS_DIR
    parts: list[dict[str, Any]] = []

    for attachment in attachments:
        if attachment.get("kind") == "image":
            path = safe_attachment_path(uploads_root, attachment)
            data_base64 = base64.b64encode(path.read_bytes()).decode("ascii")
            parts.append(
                {
                    "type": "image",
                    "mime_type": attachment["content_type"],
                    "data": data_base64,
                    "name": attachment["original_name"],
                }
            )
        elif attachment.get("extracted_text"):
            parts.append(
                {
                    "type": "text",
                    "text": format_attachment_text(attachment["original_name"], attachment["extracted_text"]),
                }
            )

    return parts


def build_attachment_text_context(attachments: list[dict[str, Any]]) -> str:
    """Return a prompt-safe text summary of the attachments."""
    sections = []

    for attachment in attachments:
        name = attachment.get("original_name", "attachment")
        if attachment.get("extracted_text"):
            sections.append(format_attachment_text(name, attachment["extracted_text"]))
        elif attachment.get("kind") == "image":
            sections.append(f"[Image attached: {name}]")
        else:
            sections.append(f"[Attachment included: {name}]")

    if not sections:
        return ""

    return "Attached files:\n\n" + "\n\n---\n\n".join(sections)


def sanitize_filename(filename: str) -> str:
    """Keep only a safe basename with conservative characters."""
    raw = Path(filename or "attachment").name
    cleaned = re.sub(r"[^A-Za-z0-9._ -]+", "_", raw).strip(" .")
    return cleaned or "attachment"


def normalize_content_type(content_type: str, suffix: str) -> str:
    """Resolve missing browser MIME types from the file extension."""
    normalized = (content_type or "").split(";", 1)[0].strip().lower()
    if normalized and normalized != "application/octet-stream":
        return normalized
    guessed, _ = mimetypes.guess_type(f"file{suffix}")
    return guessed or normalized or "application/octet-stream"


def classify_attachment(suffix: str, content_type: str) -> str:
    """Map extension/MIME to supported attachment kind."""
    if suffix in IMAGE_EXTENSIONS and content_type in IMAGE_MIME_TYPES:
        return "image"
    if suffix in TEXT_EXTENSIONS and (content_type in TEXT_MIME_TYPES or content_type.startswith("text/")):
        return "text"
    if suffix in DOCUMENT_EXTENSIONS and content_type in DOCUMENT_MIME_TYPES:
        return "document"
    raise AttachmentError(f"Unsupported file type: {suffix or content_type}")


def decode_base64_payload(data_base64: str) -> bytes:
    """Decode plain base64 or data URL payloads."""
    if not data_base64:
        raise AttachmentError("Missing file data")
    payload = data_base64.split(",", 1)[1] if data_base64.startswith("data:") else data_base64
    try:
        return base64.b64decode(payload, validate=True)
    except binascii.Error as exc:
        raise AttachmentError("Invalid base64 file data") from exc


def extract_text(path: Path, kind: str, suffix: str) -> str:
    """Extract text from supported text/document files."""
    if kind == "image":
        return ""
    if kind == "text":
        return trim_extracted_text(path.read_text(encoding="utf-8", errors="replace"))
    if suffix == ".docx":
        return trim_extracted_text(extract_docx_text(path))
    if suffix == ".xlsx":
        return trim_extracted_text(extract_xlsx_text(path))
    if suffix == ".pdf":
        return trim_extracted_text(extract_pdf_text(path))
    return ""


def extract_docx_text(path: Path) -> str:
    """Extract text from a DOCX file using the zipped XML structure."""
    with zipfile.ZipFile(path) as zf:
        xml = zf.read("word/document.xml")
    root = ElementTree.fromstring(xml)
    texts = [node.text or "" for node in root.iter() if node.tag.endswith("}t")]
    return "\n".join(text for text in texts if text)


def extract_xlsx_text(path: Path) -> str:
    """Extract visible shared strings and worksheet cell values from an XLSX file."""
    values: list[str] = []
    with zipfile.ZipFile(path) as zf:
        shared_strings = read_xlsx_shared_strings(zf)
        for name in sorted(n for n in zf.namelist() if n.startswith("xl/worksheets/") and n.endswith(".xml")):
            root = ElementTree.fromstring(zf.read(name))
            for cell in root.iter():
                if not cell.tag.endswith("}c"):
                    continue
                cell_type = cell.attrib.get("t")
                value = next((child.text for child in cell if child.tag.endswith("}v")), "")
                if value is None:
                    continue
                if cell_type == "s":
                    try:
                        values.append(shared_strings[int(value)])
                    except (ValueError, IndexError):
                        continue
                else:
                    values.append(value)
    return "\n".join(v for v in values if v)


def read_xlsx_shared_strings(zf: zipfile.ZipFile) -> list[str]:
    try:
        root = ElementTree.fromstring(zf.read("xl/sharedStrings.xml"))
    except KeyError:
        return []
    strings = []
    for item in root.iter():
        if item.tag.endswith("}si"):
            text = "".join(node.text or "" for node in item.iter() if node.tag.endswith("}t"))
            strings.append(text)
    return strings


def extract_pdf_text(path: Path) -> str:
    """Extract PDF text via pdftotext when available."""
    pdftotext = shutil.which("pdftotext")
    if not pdftotext:
        return ""

    with tempfile.NamedTemporaryFile(suffix=".txt") as output:
        result = subprocess.run(
            [pdftotext, "-layout", str(path), output.name],
            check=False,
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            text=True,
            timeout=15,
        )
        if result.returncode != 0:
            return ""
        return Path(output.name).read_text(encoding="utf-8", errors="replace")


def trim_extracted_text(text: str) -> str:
    return text.strip()[:MAX_EXTRACTED_TEXT_CHARS]


def format_attachment_text(name: str, text: str) -> str:
    safe_name = html.escape(name)
    return f"file: {safe_name}\n\n{text.strip()}"


def safe_conversation_dir(uploads_dir: Path | str, conversation_id: str) -> Path:
    root = Path(uploads_dir).resolve()
    safe_id = re.sub(r"[^A-Za-z0-9_-]+", "_", conversation_id)
    path = (root / safe_id).resolve()
    if os.path.commonpath([root, path]) != str(root):
        raise AttachmentError("Invalid conversation path")
    return path


def safe_attachment_path(uploads_dir: Path | str, attachment: dict[str, Any]) -> Path:
    conversation_dir = safe_conversation_dir(uploads_dir, attachment["conversation_id"])
    path = (conversation_dir / attachment["stored_name"]).resolve()
    if os.path.commonpath([conversation_dir, path]) != str(conversation_dir):
        raise AttachmentError("Invalid attachment path")
    return path

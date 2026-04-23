import base64
import tempfile
import unittest
import zipfile
from pathlib import Path

from backend import attachments


class AttachmentStorageTests(unittest.TestCase):
    def setUp(self):
        self.tempdir = tempfile.TemporaryDirectory()
        self.addCleanup(self.tempdir.cleanup)
        self.uploads_dir = Path(self.tempdir.name)

    def test_store_text_attachment_sanitizes_name_and_extracts_text(self):
        payload = base64.b64encode("hello council".encode("utf-8")).decode("ascii")

        attachment = attachments.store_attachment(
            conversation_id="conv-1",
            filename="../notes.md",
            content_type="text/markdown",
            data_base64=payload,
            uploads_dir=self.uploads_dir,
        )

        self.assertEqual(attachment["original_name"], "notes.md")
        self.assertEqual(attachment["kind"], "text")
        self.assertEqual(attachment["extracted_text"], "hello council")
        self.assertTrue((self.uploads_dir / "conv-1" / attachment["stored_name"]).exists())
        self.assertNotIn("..", attachment["stored_name"])

    def test_store_image_attachment_preserves_base64_for_multimodal_models(self):
        image_bytes = b"\x89PNG\r\n\x1a\nfake"
        payload = base64.b64encode(image_bytes).decode("ascii")

        attachment = attachments.store_attachment(
            conversation_id="conv-1",
            filename="diagram.png",
            content_type="image/png",
            data_base64=payload,
            uploads_dir=self.uploads_dir,
        )

        parts = attachments.build_attachment_parts([attachment], uploads_dir=self.uploads_dir)

        self.assertEqual(parts[0]["type"], "image")
        self.assertEqual(parts[0]["mime_type"], "image/png")
        self.assertEqual(parts[0]["data"], payload)
        self.assertEqual(parts[0]["name"], "diagram.png")

    def test_store_docx_attachment_extracts_document_text(self):
        docx_bytes = self._make_docx("alpha beta")
        payload = base64.b64encode(docx_bytes).decode("ascii")

        attachment = attachments.store_attachment(
            conversation_id="conv-1",
            filename="brief.docx",
            content_type="application/vnd.openxmlformats-officedocument.wordprocessingml.document",
            data_base64=payload,
            uploads_dir=self.uploads_dir,
        )

        self.assertEqual(attachment["kind"], "document")
        self.assertIn("alpha beta", attachment["extracted_text"])

    def test_rejects_unsupported_file_type(self):
        payload = base64.b64encode(b"#!/bin/sh").decode("ascii")

        with self.assertRaises(attachments.AttachmentError) as ctx:
            attachments.store_attachment(
                conversation_id="conv-1",
                filename="run.sh",
                content_type="application/x-sh",
                data_base64=payload,
                uploads_dir=self.uploads_dir,
            )

        self.assertIn("Unsupported file type", str(ctx.exception))

    def test_rejects_files_over_size_limit(self):
        oversized = base64.b64encode(b"x" * (attachments.MAX_UPLOAD_BYTES + 1)).decode("ascii")

        with self.assertRaises(attachments.AttachmentError) as ctx:
            attachments.store_attachment(
                conversation_id="conv-1",
                filename="large.txt",
                content_type="text/plain",
                data_base64=oversized,
                uploads_dir=self.uploads_dir,
            )

        self.assertIn("File too large", str(ctx.exception))

    def _make_docx(self, text: str) -> bytes:
        doc_xml = (
            "<?xml version='1.0' encoding='UTF-8' standalone='yes'?>"
            "<w:document xmlns:w='http://schemas.openxmlformats.org/wordprocessingml/2006/main'>"
            f"<w:body><w:p><w:r><w:t>{text}</w:t></w:r></w:p></w:body>"
            "</w:document>"
        )
        with tempfile.NamedTemporaryFile(suffix=".docx") as tmp:
            with zipfile.ZipFile(tmp.name, "w") as zf:
                zf.writestr("word/document.xml", doc_xml)
            return Path(tmp.name).read_bytes()


class AttachmentContextTests(unittest.TestCase):
    def test_build_text_context_includes_file_names_and_extracted_text(self):
        context = attachments.build_attachment_text_context(
            [
                {
                    "id": "a1",
                    "kind": "text",
                    "original_name": "notes.txt",
                    "extracted_text": "important facts",
                },
                {
                    "id": "a2",
                    "kind": "image",
                    "original_name": "plot.png",
                    "extracted_text": "",
                },
            ]
        )

        self.assertIn("notes.txt", context)
        self.assertIn("important facts", context)
        self.assertIn("plot.png", context)
        self.assertIn("Image attached", context)


if __name__ == "__main__":
    unittest.main()

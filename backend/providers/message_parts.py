"""Provider-specific conversion for multimodal message parts."""

from __future__ import annotations

from typing import Any


Message = dict[str, Any]


def to_openai_compatible_messages(messages: list[Message]) -> list[Message]:
    """Convert internal messages to OpenAI-compatible chat content arrays."""
    return [
        {
            **message,
            "content": to_openai_content(message.get("content", "")),
        }
        for message in messages
    ]


def to_openai_content(content: str | list[dict[str, Any]]) -> str | list[dict[str, Any]]:
    if isinstance(content, str):
        return content

    converted: list[dict[str, Any]] = []
    for part in content:
        if part.get("type") == "text":
            converted.append({"type": "text", "text": part.get("text", "")})
        elif part.get("type") == "image":
            converted.append(
                {
                    "type": "image_url",
                    "image_url": {
                        "url": f"data:{part.get('mime_type', 'application/octet-stream')};base64,{part.get('data', '')}"
                    },
                }
            )
    return converted


def to_gemini_contents(messages: list[Message]) -> tuple[list[dict[str, Any]], dict[str, Any] | None]:
    """Convert internal messages to Gemini generateContent payload pieces."""
    contents: list[dict[str, Any]] = []
    system_instruction = None

    for message in messages:
        role = message.get("role")
        if role == "system":
            system_instruction = {"parts": [{"text": flatten_content(message.get("content", ""))}]}
            continue

        gemini_role = "model" if role == "assistant" else "user"
        parts = to_gemini_parts(message.get("content", ""))
        contents.append({"role": gemini_role, "parts": parts})

    return contents, system_instruction


def to_gemini_parts(content: str | list[dict[str, Any]]) -> list[dict[str, Any]]:
    if isinstance(content, str):
        return [{"text": content}]

    parts: list[dict[str, Any]] = []
    for part in content:
        if part.get("type") == "text":
            parts.append({"text": part.get("text", "")})
        elif part.get("type") == "image":
            parts.append(
                {
                    "inline_data": {
                        "mime_type": part.get("mime_type", "application/octet-stream"),
                        "data": part.get("data", ""),
                    }
                }
            )
    return parts or [{"text": ""}]


def to_text_only_messages(messages: list[Message]) -> list[Message]:
    """Flatten multimodal content to text for text-only providers."""
    return [
        {
            **message,
            "content": flatten_content(message.get("content", "")),
        }
        for message in messages
    ]


def flatten_content(content: str | list[dict[str, Any]]) -> str:
    if isinstance(content, str):
        return content

    lines: list[str] = []
    for part in content:
        if part.get("type") == "text":
            lines.append(part.get("text", ""))
        elif part.get("type") == "image":
            lines.append(f"[Image attached: {part.get('name', 'image')}]")

    return "\n\n".join(line for line in lines if line)

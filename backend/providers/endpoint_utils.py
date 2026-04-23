"""Helpers for provider endpoint normalization."""

from urllib.parse import urlparse


def normalize_base_url(url: str | None, default: str | None = None) -> str:
    """Return a normalized base URL without a trailing slash."""
    raw_value = (url or "").strip()
    if not raw_value:
        raw_value = (default or "").strip()

    return raw_value.rstrip("/")


def is_custom_endpoint(url: str | None, default_url: str) -> bool:
    """Return True when the configured URL differs from the provider default."""
    normalized_url = normalize_base_url(url)
    if not normalized_url:
        return False

    return normalized_url != normalize_base_url(default_url)


def get_openai_compatible_base_url(url: str | None, default: str | None = None) -> str:
    """
    Normalize an OpenAI-compatible base URL.

    Many local gateways expose `/v1/*` under a bare host root. If the provided
    URL does not already look versioned, append `/v1`.
    """
    base_url = normalize_base_url(url, default)
    if not base_url:
        return ""

    parsed = urlparse(base_url)
    path = parsed.path.rstrip("/")

    if path.endswith("/v1") or path.endswith("/openai/v1"):
        return base_url

    if path in {"", "/"}:
        return f"{base_url}/v1"

    return base_url

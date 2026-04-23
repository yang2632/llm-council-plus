import asyncio
import unittest
from unittest.mock import patch

from backend.providers.custom_openai import CustomOpenAIProvider
from backend.providers.google import GoogleProvider
from backend.providers.groq import GroqProvider
from backend.providers.openai import OpenAIProvider
from backend.providers.openrouter import OpenRouterProvider


class FakeResponse:
    status_code = 200
    text = ""
    data = {
        "choices": [
            {
                "message": {
                    "content": "ok",
                }
            }
        ]
    }

    def json(self):
        return self.data


class RecordingAsyncClient:
    last_request = None
    response_data = None

    def __init__(self, *args, **kwargs):
        self.timeout = kwargs.get("timeout")

    async def __aenter__(self):
        return self

    async def __aexit__(self, exc_type, exc, tb):
        return False

    async def post(self, url, headers=None, json=None, params=None):
        RecordingAsyncClient.last_request = {
            "url": url,
            "headers": headers or {},
            "json": json or {},
            "params": params or {},
        }
        FakeResponse.data = RecordingAsyncClient.response_data or {
            "choices": [
                {
                    "message": {
                        "content": "ok",
                    }
                }
            ]
        }
        return FakeResponse()


class ProviderRequestPayloadTests(unittest.TestCase):
    def setUp(self):
        RecordingAsyncClient.last_request = None
        RecordingAsyncClient.response_data = None

    def test_openai_query_forces_non_streaming_json(self):
        provider = OpenAIProvider()
        provider._get_config = lambda: ("token", "http://openai-gateway.test/")  # type: ignore[method-assign]

        with patch("backend.providers.openai.httpx.AsyncClient", RecordingAsyncClient):
            result = asyncio.run(
                provider.query(
                    "openai:gpt-5.4",
                    [{"role": "user", "content": "你好"}],
                )
            )

        self.assertFalse(result["error"])
        self.assertEqual(
            RecordingAsyncClient.last_request["url"],
            "http://openai-gateway.test/v1/chat/completions",
        )
        self.assertFalse(RecordingAsyncClient.last_request["json"]["stream"])

    def test_openai_query_sends_image_parts_as_image_urls(self):
        provider = OpenAIProvider()
        provider._get_config = lambda: ("token", "http://openai-gateway.test/")  # type: ignore[method-assign]

        with patch("backend.providers.openai.httpx.AsyncClient", RecordingAsyncClient):
            result = asyncio.run(
                provider.query(
                    "openai:gpt-5.4",
                    [
                        {
                            "role": "user",
                            "content": [
                                {"type": "text", "text": "描述图片"},
                                {
                                    "type": "image",
                                    "mime_type": "image/png",
                                    "data": "abc123",
                                    "name": "plot.png",
                                },
                            ],
                        }
                    ],
                )
            )

        self.assertFalse(result["error"])
        sent_content = RecordingAsyncClient.last_request["json"]["messages"][0]["content"]
        self.assertEqual(sent_content[0], {"type": "text", "text": "描述图片"})
        self.assertEqual(
            sent_content[1],
            {"type": "image_url", "image_url": {"url": "data:image/png;base64,abc123"}},
        )

    def test_google_custom_endpoint_query_forces_non_streaming_json(self):
        provider = GoogleProvider()
        provider._get_config = lambda: ("token", "http://gemini-gateway.test/")  # type: ignore[method-assign]

        with patch("backend.providers.google.httpx.AsyncClient", RecordingAsyncClient):
            result = asyncio.run(
                provider.query(
                    "google:gemini-2.5-flash-lite",
                    [{"role": "user", "content": "你好"}],
                )
            )

        self.assertFalse(result["error"])
        self.assertEqual(
            RecordingAsyncClient.last_request["url"],
            "http://gemini-gateway.test/v1/chat/completions",
        )
        self.assertFalse(RecordingAsyncClient.last_request["json"]["stream"])

    def test_google_official_query_sends_image_parts_as_inline_data(self):
        provider = GoogleProvider()
        provider._get_config = lambda: ("token", "")  # type: ignore[method-assign]
        RecordingAsyncClient.response_data = {
            "candidates": [
                {
                    "content": {
                        "parts": [
                            {"text": "ok"},
                        ]
                    }
                }
            ]
        }

        with patch("backend.providers.google.httpx.AsyncClient", RecordingAsyncClient):
            result = asyncio.run(
                provider.query(
                    "google:gemini-2.5-flash-lite",
                    [
                        {
                            "role": "user",
                            "content": [
                                {"type": "text", "text": "描述图片"},
                                {
                                    "type": "image",
                                    "mime_type": "image/jpeg",
                                    "data": "abc123",
                                    "name": "photo.jpg",
                                },
                            ],
                        }
                    ],
                )
            )

        self.assertFalse(result["error"])
        sent_parts = RecordingAsyncClient.last_request["json"]["contents"][0]["parts"]
        self.assertEqual(sent_parts[0], {"text": "描述图片"})
        self.assertEqual(
            sent_parts[1],
            {"inline_data": {"mime_type": "image/jpeg", "data": "abc123"}},
        )

    def test_grok_query_forces_non_streaming_json(self):
        provider = GroqProvider()
        provider._get_config = lambda: ("token", "http://xai-gateway.test/")  # type: ignore[method-assign]

        with patch("backend.providers.groq.httpx.AsyncClient", RecordingAsyncClient):
            result = asyncio.run(
                provider.query(
                    "groq:grok-4.20-fast",
                    [{"role": "user", "content": "你好"}],
                )
            )

        self.assertFalse(result["error"])
        self.assertEqual(
            RecordingAsyncClient.last_request["url"],
            "http://xai-gateway.test/v1/chat/completions",
        )
        self.assertFalse(RecordingAsyncClient.last_request["json"]["stream"])

    def test_grok_query_sends_image_parts_as_image_urls(self):
        provider = GroqProvider()
        provider._get_config = lambda: ("token", "http://xai-gateway.test/")  # type: ignore[method-assign]

        with patch("backend.providers.groq.httpx.AsyncClient", RecordingAsyncClient):
            result = asyncio.run(
                provider.query(
                    "groq:grok-4.20-fast",
                    [
                        {
                            "role": "user",
                            "content": [
                                {"type": "text", "text": "描述图片"},
                                {
                                    "type": "image",
                                    "mime_type": "image/png",
                                    "data": "abc123",
                                    "name": "plot.png",
                                },
                            ],
                        }
                    ],
                )
            )

        self.assertFalse(result["error"])
        sent_content = RecordingAsyncClient.last_request["json"]["messages"][0]["content"]
        self.assertEqual(
            sent_content[1],
            {"type": "image_url", "image_url": {"url": "data:image/png;base64,abc123"}},
        )

    def test_custom_openai_query_forces_non_streaming_json(self):
        provider = CustomOpenAIProvider()
        provider._get_config = lambda: ("Custom", "http://custom-gateway.test/", "token")  # type: ignore[method-assign]

        with patch("backend.providers.custom_openai.httpx.AsyncClient", RecordingAsyncClient):
            result = asyncio.run(
                provider.query(
                    "custom:gpt-5.4",
                    [{"role": "user", "content": "你好"}],
                )
            )

        self.assertFalse(result["error"])
        self.assertEqual(
            RecordingAsyncClient.last_request["url"],
            "http://custom-gateway.test/v1/chat/completions",
        )
        self.assertFalse(RecordingAsyncClient.last_request["json"]["stream"])

    def test_openrouter_provider_flattens_image_parts_to_text_placeholders(self):
        provider = OpenRouterProvider()
        captured = {}

        async def fake_query_model(model, messages, timeout=120.0, temperature=0.7):
            captured["messages"] = messages
            return {"content": "ok", "error": False}

        with patch("backend.providers.openrouter.openrouter.query_model", side_effect=fake_query_model):
            result = asyncio.run(
                provider.query(
                    "openrouter:openai/gpt-4o",
                    [
                        {
                            "role": "user",
                            "content": [
                                {"type": "text", "text": "描述图片"},
                                {
                                    "type": "image",
                                    "mime_type": "image/png",
                                    "data": "abc123",
                                    "name": "plot.png",
                                },
                            ],
                        }
                    ],
                )
            )

        self.assertFalse(result["error"])
        self.assertIn("描述图片", captured["messages"][0]["content"])
        self.assertIn("[Image attached: plot.png]", captured["messages"][0]["content"])
        self.assertNotIn("abc123", captured["messages"][0]["content"])

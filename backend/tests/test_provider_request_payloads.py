import asyncio
import unittest
from unittest.mock import patch

from backend.providers.custom_openai import CustomOpenAIProvider
from backend.providers.google import GoogleProvider
from backend.providers.groq import GroqProvider
from backend.providers.openai import OpenAIProvider


class FakeResponse:
    status_code = 200
    text = ""

    def json(self):
        return {
            "choices": [
                {
                    "message": {
                        "content": "ok",
                    }
                }
            ]
        }


class RecordingAsyncClient:
    last_request = None

    def __init__(self, *args, **kwargs):
        self.timeout = kwargs.get("timeout")

    async def __aenter__(self):
        return self

    async def __aexit__(self, exc_type, exc, tb):
        return False

    async def post(self, url, headers=None, json=None):
        RecordingAsyncClient.last_request = {
            "url": url,
            "headers": headers or {},
            "json": json or {},
        }
        return FakeResponse()


class ProviderRequestPayloadTests(unittest.TestCase):
    def setUp(self):
        RecordingAsyncClient.last_request = None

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

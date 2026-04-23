import unittest

from backend.main import UpdateSettingsRequest
from backend.settings import Settings


class ProviderBaseUrlSettingsTests(unittest.TestCase):
    def test_settings_accept_direct_provider_base_urls(self):
        settings = Settings(
            openai_base_url="http://openai-gateway.test/",
            google_base_url="http://gemini-gateway.test/",
            groq_base_url="http://xai-gateway.test/",
        )

        self.assertEqual(settings.openai_base_url, "http://openai-gateway.test/")
        self.assertEqual(settings.google_base_url, "http://gemini-gateway.test/")
        self.assertEqual(settings.groq_base_url, "http://xai-gateway.test/")

    def test_update_settings_request_accepts_direct_provider_base_urls(self):
        request = UpdateSettingsRequest(
            openai_base_url="http://openai-gateway.test/",
            google_base_url="http://gemini-gateway.test/",
            groq_base_url="http://xai-gateway.test/",
        )

        self.assertEqual(request.openai_base_url, "http://openai-gateway.test/")
        self.assertEqual(request.google_base_url, "http://gemini-gateway.test/")
        self.assertEqual(request.groq_base_url, "http://xai-gateway.test/")

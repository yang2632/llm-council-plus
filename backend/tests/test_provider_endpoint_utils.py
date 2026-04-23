import unittest

from backend.providers.endpoint_utils import (
    get_openai_compatible_base_url,
    is_custom_endpoint,
    normalize_base_url,
)


class ProviderEndpointUtilsTests(unittest.TestCase):
    def test_normalize_base_url_strips_trailing_slash(self):
        self.assertEqual(
            normalize_base_url("http://openai-gateway.test/"),
            "http://openai-gateway.test",
        )

    def test_empty_base_url_falls_back_to_default(self):
        self.assertEqual(
            normalize_base_url("", "https://api.openai.com/v1"),
            "https://api.openai.com/v1",
        )

    def test_custom_endpoint_detection_ignores_same_default_url(self):
        self.assertFalse(
            is_custom_endpoint(
                "https://api.groq.com/openai/v1/",
                "https://api.groq.com/openai/v1",
            )
        )

    def test_custom_endpoint_detection_flags_local_gateway(self):
        self.assertTrue(
            is_custom_endpoint(
                "http://gemini-gateway.test/",
                "https://generativelanguage.googleapis.com/v1beta/models",
            )
        )

    def test_openai_compatible_base_url_adds_v1_for_root_gateway(self):
        self.assertEqual(
            get_openai_compatible_base_url("http://openai-gateway.test/"),
            "http://openai-gateway.test/v1",
        )

    def test_openai_compatible_base_url_preserves_existing_v1(self):
        self.assertEqual(
            get_openai_compatible_base_url("https://api.groq.com/openai/v1/"),
            "https://api.groq.com/openai/v1",
        )

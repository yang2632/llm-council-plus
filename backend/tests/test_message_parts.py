import unittest

from backend.providers import message_parts


class MessagePartsTests(unittest.TestCase):
    def test_openai_compatible_messages_keep_text_and_image_parts(self):
        messages = [
            {
                "role": "user",
                "content": [
                    {"type": "text", "text": "Describe this"},
                    {
                        "type": "image",
                        "mime_type": "image/png",
                        "data": "abc123",
                        "name": "plot.png",
                    },
                ],
            }
        ]

        converted = message_parts.to_openai_compatible_messages(messages)

        self.assertEqual(converted[0]["content"][0], {"type": "text", "text": "Describe this"})
        self.assertEqual(
            converted[0]["content"][1],
            {
                "type": "image_url",
                "image_url": {"url": "data:image/png;base64,abc123"},
            },
        )

    def test_gemini_contents_keep_text_and_inline_image_data(self):
        messages = [
            {
                "role": "user",
                "content": [
                    {"type": "text", "text": "Describe this"},
                    {
                        "type": "image",
                        "mime_type": "image/jpeg",
                        "data": "abc123",
                        "name": "photo.jpg",
                    },
                ],
            }
        ]

        contents, system_instruction = message_parts.to_gemini_contents(messages)

        self.assertIsNone(system_instruction)
        self.assertEqual(contents[0]["role"], "user")
        self.assertEqual(contents[0]["parts"][0], {"text": "Describe this"})
        self.assertEqual(
            contents[0]["parts"][1],
            {"inline_data": {"mime_type": "image/jpeg", "data": "abc123"}},
        )

    def test_text_only_messages_replace_images_with_safe_placeholders(self):
        messages = [
            {
                "role": "user",
                "content": [
                    {"type": "text", "text": "Analyze files"},
                    {
                        "type": "image",
                        "mime_type": "image/png",
                        "data": "abc123",
                        "name": "chart.png",
                    },
                ],
            }
        ]

        converted = message_parts.to_text_only_messages(messages)

        self.assertEqual(converted[0]["role"], "user")
        self.assertIn("Analyze files", converted[0]["content"])
        self.assertIn("[Image attached: chart.png]", converted[0]["content"])
        self.assertNotIn("abc123", converted[0]["content"])


if __name__ == "__main__":
    unittest.main()

import asyncio
import base64
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from backend import attachments, storage
from backend.council import stage1_collect_responses


class CouncilAttachmentTests(unittest.TestCase):
    def setUp(self):
        self.tempdir = tempfile.TemporaryDirectory()
        self.addCleanup(self.tempdir.cleanup)
        self.original_data_dir = storage.DATA_DIR
        self.original_uploads_dir = attachments.UPLOADS_DIR
        storage.DATA_DIR = str(Path(self.tempdir.name) / "conversations")
        attachments.UPLOADS_DIR = Path(self.tempdir.name) / "uploads"
        conversation = storage.create_conversation("conv-1")
        self.conversation_id = conversation["id"]

    def tearDown(self):
        storage.DATA_DIR = self.original_data_dir
        attachments.UPLOADS_DIR = self.original_uploads_dir

    def test_stage1_builds_multimodal_message_with_attachment_context(self):
        image_payload = base64.b64encode(b"\x89PNG\r\n\x1a\nfake").decode("ascii")
        text_payload = base64.b64encode("policy details".encode("utf-8")).decode("ascii")

        image_attachment = attachments.store_attachment(
            conversation_id=self.conversation_id,
            filename="chart.png",
            content_type="image/png",
            data_base64=image_payload,
            uploads_dir=attachments.UPLOADS_DIR,
        )
        text_attachment = attachments.store_attachment(
            conversation_id=self.conversation_id,
            filename="notes.txt",
            content_type="text/plain",
            data_base64=text_payload,
            uploads_dir=attachments.UPLOADS_DIR,
        )
        storage.add_attachment(self.conversation_id, image_attachment)
        storage.add_attachment(self.conversation_id, text_attachment)

        captured = {}

        async def fake_query_model(model, messages, timeout=120.0, temperature=0.7):
            captured["messages"] = messages
            return {"content": "ok", "error": False}

        async def collect():
            results = []
            with patch("backend.council.get_council_models", return_value=["openai:gpt-5.4"]):
                with patch("backend.council.query_model", side_effect=fake_query_model):
                    async for item in stage1_collect_responses(
                        "Summarize",
                        attachment_ids=[image_attachment["id"], text_attachment["id"]],
                        conversation_id=self.conversation_id,
                    ):
                        results.append(item)
            return results

        results = asyncio.run(collect())

        self.assertEqual(results[0], 1)
        user_message = captured["messages"][0]
        self.assertEqual(user_message["role"], "user")
        self.assertIsInstance(user_message["content"], list)
        self.assertEqual(user_message["content"][0]["type"], "text")
        self.assertIn("Summarize", user_message["content"][0]["text"])
        self.assertIn("notes.txt", user_message["content"][0]["text"])
        self.assertIn("policy details", user_message["content"][0]["text"])
        self.assertEqual(user_message["content"][1]["type"], "image")
        self.assertEqual(user_message["content"][1]["name"], "chart.png")


if __name__ == "__main__":
    unittest.main()

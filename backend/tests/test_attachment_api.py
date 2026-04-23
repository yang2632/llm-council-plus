import base64
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from fastapi.testclient import TestClient

from backend import attachments, storage
from backend.main import app


class AttachmentApiTests(unittest.TestCase):
    def setUp(self):
        self.tempdir = tempfile.TemporaryDirectory()
        self.addCleanup(self.tempdir.cleanup)
        self.data_dir = Path(self.tempdir.name) / "conversations"
        self.uploads_dir = Path(self.tempdir.name) / "uploads"
        self.original_data_dir = storage.DATA_DIR
        self.original_uploads_dir = attachments.UPLOADS_DIR
        storage.DATA_DIR = str(self.data_dir)
        attachments.UPLOADS_DIR = self.uploads_dir
        self.client = TestClient(app)
        response = self.client.post("/api/conversations", json={})
        self.conversation_id = response.json()["id"]

    def tearDown(self):
        storage.DATA_DIR = self.original_data_dir
        attachments.UPLOADS_DIR = self.original_uploads_dir

    def test_upload_attachment_returns_safe_metadata(self):
        payload = base64.b64encode(b"hello api").decode("ascii")

        response = self.client.post(
            f"/api/conversations/{self.conversation_id}/attachments",
            json={
                "filename": "../notes.txt",
                "content_type": "text/plain",
                "data_base64": payload,
            },
        )

        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertEqual(data["original_name"], "notes.txt")
        self.assertEqual(data["kind"], "text")
        self.assertEqual(data["extracted_text"], "hello api")
        self.assertNotIn("data_base64", data)

        conversation = storage.get_conversation(self.conversation_id)
        self.assertEqual(conversation["attachments"][0]["id"], data["id"])

        download = self.client.get(
            f"/api/conversations/{self.conversation_id}/attachments/{data['id']}/content"
        )
        self.assertEqual(download.status_code, 200)
        self.assertEqual(download.content, b"hello api")

    def test_upload_to_missing_conversation_returns_404(self):
        payload = base64.b64encode(b"hello").decode("ascii")

        response = self.client.post(
            "/api/conversations/missing/attachments",
            json={
                "filename": "notes.txt",
                "content_type": "text/plain",
                "data_base64": payload,
            },
        )

        self.assertEqual(response.status_code, 404)

    def test_stream_message_passes_attachment_ids_and_persists_user_metadata(self):
        payload = base64.b64encode(b"hello api").decode("ascii")
        upload = self.client.post(
            f"/api/conversations/{self.conversation_id}/attachments",
            json={
                "filename": "notes.txt",
                "content_type": "text/plain",
                "data_base64": payload,
            },
        ).json()

        captured = {}

        async def fake_stage1(user_query, search_context="", request=None, attachment_ids=None, conversation_id=None):
            captured["attachment_ids"] = attachment_ids
            captured["conversation_id"] = conversation_id
            yield 1
            yield {"model": "openai:gpt-5.4", "response": "ok", "error": None}

        with patch("backend.main.stage1_collect_responses", side_effect=fake_stage1):
            response = self.client.post(
                f"/api/conversations/{self.conversation_id}/message/stream",
                json={
                    "content": "Analyze attachment",
                    "web_search": False,
                    "execution_mode": "chat_only",
                    "attachments": [upload["id"]],
                },
            )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(captured["attachment_ids"], [upload["id"]])
        self.assertEqual(captured["conversation_id"], self.conversation_id)

        conversation = storage.get_conversation(self.conversation_id)
        user_message = conversation["messages"][0]
        self.assertEqual(user_message["attachments"][0]["id"], upload["id"])


if __name__ == "__main__":
    unittest.main()

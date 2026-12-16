from __future__ import annotations

import io
import json
import os
import shutil
import tempfile
import unittest
from contextlib import closing
from datetime import UTC, datetime, timedelta
from pathlib import Path
from uuid import uuid4

from fastapi.testclient import TestClient
from PIL import Image

# 在导入 app.main 前创建跨平台的隔离运行目录，避免测试触碰项目实际 SQLite 或上传文件。
TEST_ROOT = Path(tempfile.mkdtemp(prefix="rollpig-web-backend-"))
os.environ["ROLLPIG_SUBMISSIONS_DATA_DIR"] = str(TEST_ROOT / "data")
os.environ["ROLLPIG_SUBMISSIONS_UPLOADS_DIR"] = str(TEST_ROOT / "uploads")
os.environ.pop("BAIDU_CENSOR_API_KEY", None)
os.environ.pop("BAIDU_CENSOR_SECRET_KEY", None)

from app import main as api_main  # noqa: E402
from app.retry_moderation import retry_submission  # noqa: E402
from app.schemas import ContentStatus  # noqa: E402
from app.storage import verify_image  # noqa: E402


def png_bytes() -> bytes:
    image = Image.new("RGB", (4, 4), "pink")
    output = io.BytesIO()
    image.save(output, "PNG")
    return output.getvalue()


def full_payload(image_key: str) -> dict[str, object]:
    return {
        "type": "完整小猪",
        "nickname": "测试投稿者",
        "contact": "private@example.test",
        "pigName": "测试小猪",
        "description": "端茶倒水样样精通。",
        "analysis": "用于验证最小投稿安全链路。",
        "isPublic": True,
        "showCredit": True,
        "creditName": "测试署名",
        "originalConfirmed": True,
        "adaptationConsent": True,
        "fullImage": image_key,
        "creativeImages": [],
        "exLevels": [],
    }


class PassingService:
    def moderate(self, *_: object) -> tuple[ContentStatus, str, None, list[dict[str, str]]]:
        return ContentStatus.PASS, "test", None, [{"provider": "test", "status": "PASS"}]


class SubmissionApiTests(unittest.TestCase):
    def setUp(self) -> None:
        api_main.DATABASE.initialize()
        with closing(api_main.DATABASE.connect()) as connection, connection:
            connection.execute("DELETE FROM submissions")
        self.client = TestClient(api_main.app)
        self.original_builder = api_main.build_moderation_service

    def tearDown(self) -> None:
        api_main.build_moderation_service = self.original_builder

    def create(self) -> tuple[dict[str, object], str]:
        image_key = str(uuid4())
        response = self.client.post(
            "/v1/submissions",
            data={"payload": json.dumps(full_payload(image_key), ensure_ascii=False)},
            files=[("files", (image_key, png_bytes(), "image/png"))],
        )
        self.assertEqual(response.status_code, 201, response.text)
        return response.json(), image_key

    def test_unconfigured_create_keeps_record_private_and_hashed(self) -> None:
        created, image_key = self.create()
        self.assertEqual(created["contentStatus"], "ERROR")
        self.assertNotIn("privateCode", self.client.get("/v1/submissions").text)
        self.assertEqual(self.client.get("/v1/submissions").json(), [])
        self.assertEqual(self.client.get(f"/v1/submissions/{created['id']}/assets/{image_key}").status_code, 404)

        details = self.client.get(f"/v1/submissions/private/{created['privateCode']}")
        self.assertEqual(details.status_code, 200)
        self.assertEqual(details.json()["contact"], "private@example.test")
        row = api_main.DATABASE.get_by_id(created["id"])
        self.assertIsNotNone(row)
        assert row is not None
        self.assertNotIn(created["privateCode"], row["private_code_hash"])
        self.assertNotIn(created["privateCode"], row["payload_json"])
        self.assertEqual(row["moderation_attempts"], 1)
        self.assertIsNone(row["moderation_lock"])

    def test_public_pass_exposes_only_owned_asset(self) -> None:
        api_main.build_moderation_service = lambda: PassingService()
        created, image_key = self.create()
        public = self.client.get("/v1/submissions").json()
        self.assertEqual(len(public), 1)
        self.assertEqual(public[0]["id"], created["id"])
        self.assertTrue(public[0]["imageUrl"].endswith(image_key))
        asset = self.client.get(public[0]["imageUrl"])
        self.assertEqual(asset.status_code, 200)
        self.assertEqual(asset.headers["content-type"], "image/png")
        self.assertEqual(self.client.get(f"/v1/submissions/{created['id']}/assets/{uuid4()}").status_code, 404)

    def test_review_status_and_note_are_exposed_in_public_and_private_dtos(self) -> None:
        api_main.build_moderation_service = lambda: PassingService()
        created, _ = self.create()
        self.assertTrue(api_main.DATABASE.update_review(str(created["id"]), "APPROVED", "加急养猪中"))
        public = self.client.get("/v1/submissions").json()
        self.assertEqual(public[0]["reviewStatus"], "APPROVED")
        self.assertEqual(public[0]["reviewNote"], "加急养猪中")
        private = self.client.get(f"/v1/submissions/private/{created['privateCode']}").json()
        self.assertEqual(private["reviewStatus"], "APPROVED")
        self.assertEqual(private["reviewNote"], "加急养猪中")

    def test_retry_error_but_not_review(self) -> None:
        created, _ = self.create()
        api_main.build_moderation_service = lambda: PassingService()
        cutoff = (datetime.now(UTC) - timedelta(minutes=15)).isoformat()
        self.assertTrue(retry_submission(created["id"], ContentStatus.ERROR, cutoff))
        row = api_main.DATABASE.get_by_id(created["id"])
        assert row is not None
        self.assertEqual(row["content_status"], ContentStatus.PASS)
        self.assertEqual(row["moderation_attempts"], 2)
        with closing(api_main.DATABASE.connect()) as connection, connection:
            connection.execute("UPDATE submissions SET content_status = 'REVIEW'")
        self.assertFalse(retry_submission(created["id"], ContentStatus.REVIEW, cutoff))

    def test_invalid_images_are_rejected(self) -> None:
        with self.assertRaises(Exception):
            verify_image(b"not-an-image", "image/png")
        with self.assertRaises(Exception):
            verify_image(png_bytes(), "image/jpeg")

        wide = Image.new("RGB", (4097, 1), "pink")
        output = io.BytesIO()
        wide.save(output, "PNG")
        with self.assertRaises(Exception):
            verify_image(output.getvalue(), "image/png")

        frames = [Image.new("RGB", (4, 4), (index * 4, 0, 0)) for index in range(61)]
        output = io.BytesIO()
        frames[0].save(output, "GIF", save_all=True, append_images=frames[1:])
        with self.assertRaises(Exception):
            verify_image(output.getvalue(), "image/gif")


def tearDownModule() -> None:
    shutil.rmtree(TEST_ROOT, ignore_errors=True)

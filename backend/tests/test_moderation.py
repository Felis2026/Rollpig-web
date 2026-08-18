from __future__ import annotations

import unittest
import json
from unittest.mock import patch

from app.moderation import (
    BaiduModerationProvider,
    ModerationService,
    ProviderResult,
    UnconfiguredModerationProvider,
    TencentModerationProvider,
    normalize_baidu_result,
    normalize_tencent_result,
)
from app.schemas import ContentStatus, SubmissionCreatePayload


def payload() -> SubmissionCreatePayload:
    return SubmissionCreatePayload(
        type="创意",
        nickname="测试投稿者",
        pigName="测试猪",
        description="一句创意",
        analysis="详细创意",
        isPublic=True,
        showCredit=False,
        originalConfirmed=True,
        adaptationConsent=True,
    )


class StaticProvider:
    def __init__(self, name: str, status: ContentStatus) -> None:
        self.name = name
        self.status = status
        self.calls = 0

    def moderate_text(self, _: str) -> ProviderResult:
        self.calls += 1
        return ProviderResult(self.status, self.name)

    def moderate_image(self, _: bytes) -> ProviderResult:
        self.calls += 1
        return ProviderResult(self.status, self.name)


class FakeResponse:
    """以 urllib 的上下文管理器形状返回确定的官方 API 示例响应。"""

    def __init__(self, body: dict[str, object]) -> None:
        self.body = body

    def __enter__(self) -> "FakeResponse":
        return self

    def __exit__(self, *_: object) -> None:
        return None

    def read(self) -> bytes:
        return json.dumps(self.body).encode("utf-8")


class ModerationNormalizationTests(unittest.TestCase):
    def test_baidu_statuses(self) -> None:
        self.assertEqual(normalize_baidu_result({"conclusionType": 1}).status, ContentStatus.PASS)
        self.assertEqual(normalize_baidu_result({"conclusionType": 2}).status, ContentStatus.BLOCK)
        self.assertEqual(normalize_baidu_result({"conclusionType": 3}).status, ContentStatus.REVIEW)
        self.assertEqual(normalize_baidu_result({"conclusionType": 4}).status, ContentStatus.ERROR)

    def test_tencent_statuses(self) -> None:
        self.assertEqual(normalize_tencent_result({"Suggestion": "Pass"}).status, ContentStatus.PASS)
        self.assertEqual(normalize_tencent_result({"Suggestion": "Block"}).status, ContentStatus.BLOCK)
        self.assertEqual(normalize_tencent_result({"Suggestion": "Review"}).status, ContentStatus.REVIEW)
        self.assertEqual(normalize_tencent_result({"Suggestion": "Unknown"}).status, ContentStatus.ERROR)

    def test_fallback_only_runs_for_primary_error(self) -> None:
        fallback = StaticProvider("fallback", ContentStatus.PASS)
        status, _, _, _ = ModerationService(StaticProvider("primary", ContentStatus.ERROR), fallback, True).moderate(payload(), [b"a"])
        self.assertEqual(status, ContentStatus.PASS)
        self.assertEqual(fallback.calls, 2)

        for primary_status in (ContentStatus.BLOCK, ContentStatus.REVIEW):
            fallback = StaticProvider("fallback", ContentStatus.PASS)
            status, _, _, _ = ModerationService(StaticProvider("primary", primary_status), fallback, True).moderate(payload(), [b"a"])
            self.assertEqual(status, primary_status)
            self.assertEqual(fallback.calls, 0)

    def test_unconfigured_provider_fails_closed(self) -> None:
        status, _, error, _ = ModerationService(UnconfiguredModerationProvider()).moderate(payload(), [])
        self.assertEqual(status, ContentStatus.ERROR)
        self.assertIsNotNone(error)

    def test_baidu_uses_user_defined_endpoints_and_reuses_token(self) -> None:
        provider = BaiduModerationProvider("api-key", "secret-key")
        with patch(
            "app.moderation.urllib.request.urlopen",
            side_effect=[
                FakeResponse({"access_token": "cached-token", "expires_in": 3600}),
                FakeResponse({"conclusionType": 1}),
                FakeResponse({"conclusionType": 1}),
            ],
        ) as request:
            self.assertEqual(provider.moderate_text("审核文本").status, ContentStatus.PASS)
            self.assertEqual(provider.moderate_image(b"image").status, ContentStatus.PASS)

        self.assertEqual(request.call_count, 3)
        token_request = request.call_args_list[0].args[0]
        text_request = request.call_args_list[1].args[0]
        image_request = request.call_args_list[2].args[0]
        self.assertEqual(token_request.full_url, provider.token_url)
        self.assertIn(b"grant_type=client_credentials", token_request.data)
        self.assertEqual(text_request.full_url, provider.text_url)
        self.assertIn(b"text=", text_request.data)
        self.assertEqual(image_request.full_url, provider.image_url)
        self.assertIn(b"image=", image_request.data)
        self.assertNotIn(b"imgType=", image_request.data)

    def test_tencent_sends_text_to_tms_and_image_to_ims(self) -> None:
        provider = TencentModerationProvider("secret-id", "secret-key", "ap-guangzhou", "text-rule", "image-rule")
        with patch(
            "app.moderation.urllib.request.urlopen",
            side_effect=[FakeResponse({"Response": {"Suggestion": "Pass"}}), FakeResponse({"Response": {"Suggestion": "Pass"}})],
        ) as request:
            self.assertEqual(provider.moderate_text("审核文本").status, ContentStatus.PASS)
            self.assertEqual(provider.moderate_image(b"image").status, ContentStatus.PASS)

        text_request = request.call_args_list[0].args[0]
        image_request = request.call_args_list[1].args[0]
        self.assertEqual(text_request.full_url, "https://tms.tencentcloudapi.com")
        self.assertEqual(image_request.full_url, "https://ims.tencentcloudapi.com")
        self.assertIn(b'"BizType":"text-rule"', text_request.data)
        self.assertIn(b'"BizType":"image-rule"', image_request.data)

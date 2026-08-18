from __future__ import annotations

import base64
import hashlib
import hmac
import json
import os
import time
import urllib.parse
import urllib.request
from dataclasses import dataclass
from datetime import UTC, datetime
from threading import Lock
from typing import Protocol

from .schemas import ContentStatus, SubmissionCreatePayload


@dataclass(frozen=True)
class ProviderResult:
    status: ContentStatus
    provider: str
    error: str | None = None
    raw_summary: dict[str, object] | None = None


class ModerationProvider(Protocol):
    name: str

    def moderate_text(self, text: str) -> ProviderResult: ...

    def moderate_image(self, content: bytes) -> ProviderResult: ...


# ================================ 响应归一化 ================================ #
# 路由与业务层只处理统一状态，不依赖供应商响应的字段结构。


def normalize_baidu_result(data: dict[str, object], provider: str = "baidu") -> ProviderResult:
    if data.get("error_code"):
        error_code = str(data["error_code"])
        return ProviderResult(
            ContentStatus.ERROR,
            provider,
            error=f"百度审核接口返回错误（{error_code}）。",
            raw_summary={"error_code": error_code},
        )
    conclusion_type = str(data.get("conclusionType", ""))
    conclusion = str(data.get("conclusion", ""))
    if conclusion_type == "1" or conclusion in {"合规", "通过"}:
        status = ContentStatus.PASS
    elif conclusion_type == "2" or conclusion in {"不合规", "违规"}:
        status = ContentStatus.BLOCK
    elif conclusion_type == "3" or conclusion in {"疑似", "需人工复核"}:
        status = ContentStatus.REVIEW
    else:
        status = ContentStatus.ERROR
    return ProviderResult(status, provider, raw_summary={"conclusionType": conclusion_type, "conclusion": conclusion})


def normalize_tencent_result(data: dict[str, object], provider: str = "tencent") -> ProviderResult:
    suggestion = str(data.get("Suggestion", data.get("suggestion", ""))).lower()
    if suggestion in {"pass", "通过"}:
        status = ContentStatus.PASS
    elif suggestion in {"block", "不通过", "违规"}:
        status = ContentStatus.BLOCK
    elif suggestion in {"review", "人工复核", "疑似"}:
        status = ContentStatus.REVIEW
    else:
        status = ContentStatus.ERROR
    return ProviderResult(status, provider, raw_summary={"suggestion": suggestion})


class UnconfiguredModerationProvider:
    name = "unconfigured"

    def moderate_text(self, _: str) -> ProviderResult:
        return ProviderResult(ContentStatus.ERROR, self.name, "审核 provider 未配置。")

    def moderate_image(self, _: bytes) -> ProviderResult:
        return ProviderResult(ContentStatus.ERROR, self.name, "审核 provider 未配置。")


# ================================ 百度内容审核 ================================ #
# 自定义审核 v2 使用 text/image 字段；access token 仅在后端内存中缓存，绝不进入日志或 DTO。


class BaiduModerationProvider:
    name = "baidu"
    token_url = "https://aip.baidubce.com/oauth/2.0/token"
    text_url = "https://aip.baidubce.com/rest/2.0/solution/v1/text_censor/v2/user_defined"
    image_url = "https://aip.baidubce.com/rest/2.0/solution/v1/img_censor/v2/user_defined"

    def __init__(self, api_key: str, secret_key: str, timeout: float = 10.0) -> None:
        self.api_key = api_key
        self.secret_key = secret_key
        self.timeout = timeout
        self._access_token: str | None = None
        self._token_expires_at = 0.0
        self._token_lock = Lock()

    def _token(self) -> str:
        """按 expires_in 缓存 OAuth token，并预留一分钟刷新窗口避免临界失效。"""
        now = time.monotonic()
        if self._access_token and now < self._token_expires_at:
            return self._access_token
        with self._token_lock:
            now = time.monotonic()
            if self._access_token and now < self._token_expires_at:
                return self._access_token
            form = urllib.parse.urlencode(
                {
                    "grant_type": "client_credentials",
                    "client_id": self.api_key,
                    "client_secret": self.secret_key,
                }
            ).encode("utf-8")
            request = urllib.request.Request(
                self.token_url,
                data=form,
                headers={"Content-Type": "application/x-www-form-urlencoded"},
                method="POST",
            )
            try:
                with urllib.request.urlopen(request, timeout=self.timeout) as response:
                    data = json.loads(response.read().decode("utf-8"))
            except (OSError, json.JSONDecodeError) as error:
                raise RuntimeError("百度 OAuth token 请求失败。") from error
            token = data.get("access_token")
            if not token:
                raise RuntimeError("百度 OAuth token 响应缺少 access_token。")
            try:
                expires_in = max(int(data.get("expires_in", 0)), 0)
            except (TypeError, ValueError):
                expires_in = 0
            self._access_token = str(token)
            self._token_expires_at = now + max(expires_in - 60, 0)
            return self._access_token

    def _post(self, endpoint: str, form: dict[str, str]) -> dict[str, object]:
        body = urllib.parse.urlencode({**form, "access_token": self._token()}).encode("utf-8")
        request = urllib.request.Request(
            endpoint,
            data=body,
            headers={"Content-Type": "application/x-www-form-urlencoded"},
            method="POST",
        )
        try:
            with urllib.request.urlopen(request, timeout=self.timeout) as response:
                return json.loads(response.read().decode("utf-8"))
        except (OSError, json.JSONDecodeError) as error:
            raise RuntimeError("百度内容审核请求失败。") from error

    def moderate_text(self, text: str) -> ProviderResult:
        try:
            return normalize_baidu_result(self._post(self.text_url, {"text": text}))
        except RuntimeError as error:
            return ProviderResult(ContentStatus.ERROR, self.name, str(error))

    def moderate_image(self, content: bytes) -> ProviderResult:
        try:
            return normalize_baidu_result(
                self._post(
                    self.image_url,
                    {"image": base64.b64encode(content).decode("ascii")},
                )
            )
        except RuntimeError as error:
            return ProviderResult(ContentStatus.ERROR, self.name, str(error))


# ================================ 腾讯文本与图片审核 ================================ #
# TextModeration 属于 TMS；ImageModeration 属于 IMS。二者虽同为 TC3 签名，但 host/service 必须分别参与签名。


class TencentModerationProvider:
    name = "tencent"
    tms_host = "tms.tencentcloudapi.com"
    tms_service = "tms"
    ims_host = "ims.tencentcloudapi.com"
    ims_service = "ims"
    version = "2020-12-29"

    def __init__(
        self,
        secret_id: str,
        secret_key: str,
        region: str,
        tms_biz_type: str = "",
        ims_biz_type: str = "",
        timeout: float = 10.0,
    ) -> None:
        self.secret_id = secret_id
        self.secret_key = secret_key
        self.region = region
        self.tms_biz_type = tms_biz_type
        self.ims_biz_type = ims_biz_type
        self.timeout = timeout

    def _sign(self, host: str, service: str, action: str, payload: bytes) -> dict[str, str]:
        now = int(datetime.now(UTC).timestamp())
        timestamp = str(now)
        date = datetime.fromtimestamp(now, UTC).strftime("%Y-%m-%d")
        content_type = "application/json; charset=utf-8"
        hashed_payload = hashlib.sha256(payload).hexdigest()
        canonical_headers = f"content-type:{content_type}\nhost:{host}\n"
        canonical_request = f"POST\n/\n\n{canonical_headers}\ncontent-type;host\n{hashed_payload}"
        credential_scope = f"{date}/{service}/tc3_request"
        string_to_sign = (
            "TC3-HMAC-SHA256\n"
            + timestamp
            + "\n"
            + credential_scope
            + "\n"
            + hashlib.sha256(canonical_request.encode()).hexdigest()
        )
        secret_date = hmac.new(("TC3" + self.secret_key).encode(), date.encode(), hashlib.sha256).digest()
        secret_service = hmac.new(secret_date, service.encode(), hashlib.sha256).digest()
        secret_signing = hmac.new(secret_service, b"tc3_request", hashlib.sha256).digest()
        signature = hmac.new(secret_signing, string_to_sign.encode(), hashlib.sha256).hexdigest()
        authorization = (
            f"TC3-HMAC-SHA256 Credential={self.secret_id}/{credential_scope}, "
            f"SignedHeaders=content-type;host, Signature={signature}"
        )
        return {
            "Authorization": authorization,
            "Content-Type": content_type,
            "Host": host,
            "X-TC-Action": action,
            "X-TC-Version": self.version,
            "X-TC-Region": self.region,
            "X-TC-Timestamp": timestamp,
        }

    def _post(self, host: str, service: str, action: str, params: dict[str, object]) -> dict[str, object]:
        payload = json.dumps(params, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
        request = urllib.request.Request(
            f"https://{host}",
            data=payload,
            headers=self._sign(host, service, action, payload),
            method="POST",
        )
        try:
            with urllib.request.urlopen(request, timeout=self.timeout) as response:
                data = json.loads(response.read().decode("utf-8"))
        except (OSError, json.JSONDecodeError) as error:
            raise RuntimeError("腾讯云内容审核请求失败。") from error
        response_data = data.get("Response", data)
        if isinstance(response_data, dict) and response_data.get("Error"):
            raise RuntimeError("腾讯云内容审核返回错误。")
        return response_data if isinstance(response_data, dict) else {}

    def moderate_text(self, text: str) -> ProviderResult:
        try:
            params: dict[str, object] = {"Content": base64.b64encode(text.encode("utf-8")).decode("ascii")}
            if self.tms_biz_type:
                params["BizType"] = self.tms_biz_type
            return normalize_tencent_result(self._post(self.tms_host, self.tms_service, "TextModeration", params))
        except RuntimeError as error:
            return ProviderResult(ContentStatus.ERROR, self.name, str(error))

    def moderate_image(self, content: bytes) -> ProviderResult:
        try:
            params: dict[str, object] = {"FileContent": base64.b64encode(content).decode("ascii")}
            if self.ims_biz_type:
                params["BizType"] = self.ims_biz_type
            return normalize_tencent_result(self._post(self.ims_host, self.ims_service, "ImageModeration", params))
        except RuntimeError as error:
            return ProviderResult(ContentStatus.ERROR, self.name, str(error))


def build_provider(name: str | None) -> ModerationProvider:
    normalized = (name or "").strip().lower()
    if normalized == "baidu" and os.getenv("BAIDU_CENSOR_API_KEY") and os.getenv("BAIDU_CENSOR_SECRET_KEY"):
        return BaiduModerationProvider(os.environ["BAIDU_CENSOR_API_KEY"], os.environ["BAIDU_CENSOR_SECRET_KEY"])
    if normalized == "tencent" and os.getenv("TENCENT_SECRET_ID") and os.getenv("TENCENT_SECRET_KEY"):
        return TencentModerationProvider(
            os.environ["TENCENT_SECRET_ID"],
            os.environ["TENCENT_SECRET_KEY"],
            os.getenv("TENCENT_REGION", "ap-guangzhou"),
            os.getenv("TENCENT_TMS_BIZ_TYPE", ""),
            os.getenv("TENCENT_IMS_BIZ_TYPE", ""),
        )
    return UnconfiguredModerationProvider()


def build_moderation_text(payload: SubmissionCreatePayload) -> str:
    fields = [
        ("nickname", payload.nickname),
        ("creditName", payload.creditName if payload.showCredit else None),
        ("pigName", payload.pigName),
        ("description", payload.description),
        ("analysis", payload.analysis),
        ("visual", payload.visual),
        ("otherCreators", payload.otherCreators),
        ("exTarget", payload.exTarget),
        ("exNote", payload.exNote),
    ]
    for level in payload.exLevels:
        fields.extend([(f"{level.level}.description", level.description), (f"{level.level}.analysis", level.analysis)])
    return "\n".join(f"[{field}] {value}" for field, value in fields if value and str(value).strip())


def aggregate(results: list[ProviderResult]) -> ContentStatus:
    statuses = [result.status for result in results]
    if ContentStatus.BLOCK in statuses:
        return ContentStatus.BLOCK
    if ContentStatus.REVIEW in statuses:
        return ContentStatus.REVIEW
    if ContentStatus.ERROR in statuses:
        return ContentStatus.ERROR
    return ContentStatus.PASS


class ModerationService:
    def __init__(self, primary: ModerationProvider, fallback: ModerationProvider | None = None, auto_fallback: bool = False) -> None:
        self.primary = primary
        self.fallback = fallback
        self.auto_fallback = auto_fallback

    def moderate(self, payload: SubmissionCreatePayload, images: list[bytes]) -> tuple[ContentStatus, str, str | None, list[dict[str, object]]]:
        results = [self.primary.moderate_text(build_moderation_text(payload))]
        results.extend(self.primary.moderate_image(image) for image in images)
        status = aggregate(results)
        if status == ContentStatus.ERROR and self.auto_fallback and self.fallback:
            fallback_results = [self.fallback.moderate_text(build_moderation_text(payload))]
            fallback_results.extend(self.fallback.moderate_image(image) for image in images)
            results = fallback_results
            status = aggregate(results)
        errors = "; ".join(result.error or "" for result in results if result.error) or None
        summary = [{"provider": result.provider, "status": result.status, "raw": result.raw_summary} for result in results]
        provider_names = ",".join(sorted({result.provider for result in results}))
        return status, provider_names, errors, summary


def build_moderation_service() -> ModerationService:
    primary_name = os.getenv("MODERATION_PROVIDER", "baidu")
    fallback_name = os.getenv("MODERATION_FALLBACK_PROVIDER", "tencent")
    return ModerationService(
        build_provider(primary_name),
        build_provider(fallback_name),
        os.getenv("MODERATION_AUTO_FALLBACK", "false").lower() == "true",
    )

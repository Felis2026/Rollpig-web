from __future__ import annotations

import hashlib
import json
import os
import secrets
import sqlite3
from contextlib import asynccontextmanager
from datetime import UTC, datetime
from pathlib import Path
from typing import cast

from fastapi import FastAPI, File, Form, HTTPException, Query, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from pydantic import ValidationError

from .database import SubmissionDatabase, parse_json
from .moderation import ProviderResult, build_moderation_service
from .schemas import (
    ContentStatus,
    CreatedSubmissionDto,
    PrivateSubmissionDto,
    PublicSubmissionDto,
    ReviewStatus,
    SubmissionCreatePayload,
    SubmissionType,
)
from .storage import discard_private_uploads, private_upload_path, read_private_uploads, save_private_uploads

DATA_DIR = Path(os.getenv("ROLLPIG_SUBMISSIONS_DATA_DIR", "backend/data"))
UPLOADS_DIR = Path(os.getenv("ROLLPIG_SUBMISSIONS_UPLOADS_DIR", "backend/uploads"))
DATABASE = SubmissionDatabase(DATA_DIR / "submissions.sqlite3")
CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"


# ================================ DTO 转换与私有查询码 ================================ #
# 查询码只保存哈希；明文仅在创建成功和精确私密查询时短暂返回给调用方。


def code_hash(code: str) -> str:
    return hashlib.sha256(code.encode("utf-8")).hexdigest()


def create_private_code() -> str:
    return "-".join("".join(secrets.choice(CODE_ALPHABET) for _ in range(4)) for _ in range(3))


def payload_levels(payload: dict[str, object]) -> list[dict[str, object]]:
    return cast(list[dict[str, object]], payload.get("exLevels", []))


def parse_files(value: str) -> dict[str, str]:
    return cast(dict[str, str], json.loads(value))


def public_image_key(payload: dict[str, object], files: dict[str, str]) -> str | None:
    if payload.get("type") == "完整小猪":
        candidate = payload.get("fullImage")
        return str(candidate) if candidate in files else None
    if payload.get("type") == "创意":
        creative_images = payload.get("creativeImages", [])
        candidate = creative_images[0] if isinstance(creative_images, list) and creative_images else None
        return str(candidate) if candidate in files else None
    for level in payload_levels(payload):
        candidate = level.get("image")
        if level.get("imageEnabled") and candidate in files:
            return str(candidate)
    return None


def to_public(row: sqlite3.Row, payload: dict[str, object], files: dict[str, str] | None = None) -> PublicSubmissionDto:
    levels = payload_levels(payload)
    description = str(payload.get("description") or next((level.get("description") for level in levels if level.get("description")), ""))
    asset_id = public_image_key(payload, files or {}) if row["is_public"] and row["content_status"] == ContentStatus.PASS else None
    return PublicSubmissionDto(
        id=row["id"],
        type=payload["type"],
        pigName=payload.get("pigName"),
        exTarget=payload.get("exTarget"),
        exLevels=[str(level["level"]) for level in levels],
        description=description,
        author=str(payload["nickname"]),
        imageUrl=f"/v1/submissions/{row['id']}/assets/{asset_id}" if asset_id else None,
        contentStatus=row["content_status"],
        reviewStatus=row["review_status"],
        reviewNote=row["review_note"] if "review_note" in row.keys() else None,
        submittedAt=row["created_at"],
    )


def to_private(row: sqlite3.Row, payload: dict[str, object], private_code: str) -> PrivateSubmissionDto:
    public = to_public(row, payload, parse_files(row["files_json"]))
    return PrivateSubmissionDto(
        **public.model_dump(),
        privateCode=private_code,
        contact=payload.get("contact"),
        analysis=str(payload.get("analysis") or ""),
        visual=payload.get("visual"),
        otherCreators=payload.get("otherCreators"),
        showCredit=bool(payload["showCredit"]),
        creditName=payload.get("creditName"),
        originalConfirmed=bool(payload["originalConfirmed"]),
        adaptationConsent=bool(payload["adaptationConsent"]),
        exNote=payload.get("exNote"),
        exLevelsData=payload_levels(payload),
    )


# ================================ 审核落库工作流 ================================ #
# 文件先保存在私有目录，再以 PENDING 入库；供应商故障也保留可重试的投稿记录。


def moderation_error_summary(error: Exception) -> str:
    """返回可诊断但不包含上传内容、查询码或密钥的简短错误摘要。"""
    message = " ".join(str(error).split()) or error.__class__.__name__
    return f"审核服务执行失败：{message[:300]}"


def complete_moderation(row: sqlite3.Row, lock_id: str) -> ContentStatus:
    """审核已被原子抢占的投稿并释放锁，任何异常均以 ERROR 闭合。"""
    try:
        payload = SubmissionCreatePayload.model_validate_json(row["payload_json"])
        files = parse_files(row["files_json"])
        images = read_private_uploads(files, UPLOADS_DIR)
        status, provider, error, summary = build_moderation_service().moderate(payload, images)
    except Exception as exception:  # provider / 磁盘异常绝不允许意外公开。
        status = ContentStatus.ERROR
        provider = "internal"
        error = moderation_error_summary(exception)
        summary = [
            ProviderResult(status, provider, error=error, raw_summary={"reason": "unexpected_error"}).__dict__
        ]
    DATABASE.update_moderation(
        submission_id=str(row["id"]),
        lock_id=lock_id,
        status=status,
        provider=provider,
        error=error,
        result_json=json.dumps(summary, ensure_ascii=False),
        checked_at=datetime.now(UTC).isoformat(),
    )
    return status


@asynccontextmanager
async def lifespan(_: FastAPI):
    DATABASE.initialize()
    yield


app = FastAPI(title="RollPig Submissions API", version="0.1.0", lifespan=lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_origins=os.getenv("ROLLPIG_SUBMISSIONS_CORS_ORIGINS", "http://localhost:8443").split(","),
    allow_credentials=False,
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type"],
)


@app.get("/healthz")
def healthz() -> dict[str, str]:
    return {"status": "ok"}


@app.get("/v1/submissions", response_model=list[PublicSubmissionDto])
def list_public_submissions(query: str = "", type: SubmissionType | None = Query(default=None)) -> list[PublicSubmissionDto]:
    results: list[PublicSubmissionDto] = []
    normalized_query = query.strip().lower()
    for row in DATABASE.list_public():
        result = to_public(row, parse_json(row["payload_json"]), parse_files(row["files_json"]))
        searchable = " ".join(filter(None, [result.pigName, result.exTarget, result.author, result.id])).lower()
        if (type and result.type != type) or (normalized_query and normalized_query not in searchable):
            continue
        results.append(result)
    return results


@app.get("/v1/submissions/private/{private_code}", response_model=PrivateSubmissionDto)
def get_private_submission(private_code: str) -> PrivateSubmissionDto:
    normalized_code = private_code.strip().upper()
    row = DATABASE.get_private(code_hash(normalized_code))
    if not row:
        raise HTTPException(status_code=404, detail="未找到对应投稿。")
    return to_private(row, parse_json(row["payload_json"]), normalized_code)


@app.get("/v1/submissions/{submission_id}/assets/{asset_id}")
def get_public_asset(submission_id: str, asset_id: str) -> FileResponse:
    """仅在投稿公开且内容审核 PASS 时输出属于该投稿的图片文件。"""
    row = DATABASE.get_by_id(submission_id)
    if not row or not row["is_public"] or row["content_status"] != ContentStatus.PASS:
        raise HTTPException(status_code=404, detail="资源不存在。")
    files = parse_files(row["files_json"])
    relative_path = files.get(asset_id)
    if not relative_path:
        raise HTTPException(status_code=404, detail="资源不存在。")
    try:
        path = private_upload_path(relative_path, UPLOADS_DIR)
    except ValueError:
        raise HTTPException(status_code=404, detail="资源不存在。") from None
    if not path.is_file():
        raise HTTPException(status_code=404, detail="资源不存在。")
    return FileResponse(path)


@app.post("/v1/submissions", response_model=CreatedSubmissionDto, status_code=201)
async def create_submission(payload: str = Form(...), files: list[UploadFile] = File(default=[])) -> CreatedSubmissionDto:
    try:
        submission = SubmissionCreatePayload.model_validate_json(payload)
    except ValidationError as error:
        raise HTTPException(status_code=422, detail=error.errors()) from error

    references = set(submission.creativeImages)
    if submission.fullImage:
        references.add(submission.fullImage)
    references.update(level.image for level in submission.exLevels if level.image)
    upload_keys = [upload.filename or "" for upload in files]
    if len(upload_keys) != len(set(upload_keys)) or references != set(upload_keys):
        raise HTTPException(status_code=422, detail="上传文件与投稿 payload 的引用不一致。")

    submission_id = f"RP-PIG-{secrets.token_hex(6).upper()}"
    private_code = create_private_code()
    lock_id = secrets.token_urlsafe(24)
    uploads = await save_private_uploads(submission_id, files, UPLOADS_DIR)
    created_at = datetime.now(UTC).isoformat()
    row = {
        "id": submission_id,
        "private_code_hash": code_hash(private_code),
        "is_public": int(submission.isPublic),
        "content_status": ContentStatus.PENDING,
        "review_status": ReviewStatus.PENDING,
        "payload_json": submission.model_dump_json(),
        "files_json": json.dumps(uploads, ensure_ascii=False),
        "created_at": created_at,
        "moderation_provider": "",
        "moderation_attempts": 1,
        "moderation_checked_at": None,
        "moderation_last_error": None,
        "moderation_result_json": "{}",
        "moderation_lock": lock_id,
        "moderation_locked_at": created_at,
    }
    try:
        DATABASE.insert(row)
    except Exception:
        # 先存私有文件是保证审核失败可恢复的前提；若 SQLite 本身写入失败，立即清理本次孤儿目录。
        discard_private_uploads(submission_id, UPLOADS_DIR)
        raise
    stored_row = DATABASE.get_by_id(submission_id)
    if not stored_row:  # SQLite 写入成功后理论上不可能发生，保留 fail-closed 保护。
        raise HTTPException(status_code=500, detail="投稿保存失败。")
    content_status = complete_moderation(stored_row, lock_id)
    return CreatedSubmissionDto(
        id=submission_id,
        privateCode=private_code,
        isPublic=submission.isPublic,
        contentStatus=content_status,
        reviewStatus=ReviewStatus.PENDING,
    )

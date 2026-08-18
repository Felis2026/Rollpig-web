from __future__ import annotations

from uuid import UUID
from io import BytesIO
from pathlib import Path

from fastapi import HTTPException, UploadFile
from PIL import Image, UnidentifiedImageError
from PIL.Image import DecompressionBombError

ALLOWED_CONTENT_TYPES = {
    "image/png": ".png",
    "image/jpeg": ".jpg",
    "image/webp": ".webp",
    "image/gif": ".gif",
}
MAX_IMAGE_BYTES = 8 * 1024 * 1024
MAX_TOTAL_IMAGE_BYTES = 32 * 1024 * 1024
MAX_IMAGE_COUNT = 12
MAX_IMAGE_WIDTH = 4096
MAX_IMAGE_HEIGHT = 4096
MAX_IMAGE_PIXELS = 16_000_000
MAX_GIF_FRAMES = 60

FORMAT_TO_CONTENT_TYPE = {
    "PNG": "image/png",
    "JPEG": "image/jpeg",
    "WEBP": "image/webp",
    "GIF": "image/gif",
}


def verify_image(content: bytes, declared_content_type: str) -> str:
    """用 Pillow 解码并验证格式、尺寸、像素数与 GIF 帧数。"""
    try:
        with Image.open(BytesIO(content)) as image:
            image.verify()
        with Image.open(BytesIO(content)) as image:
            actual_content_type = FORMAT_TO_CONTENT_TYPE.get(image.format or "")
            if actual_content_type != declared_content_type:
                raise HTTPException(status_code=422, detail="图片真实格式与声明 MIME 不一致。")
            width, height = image.size
            if width > MAX_IMAGE_WIDTH or height > MAX_IMAGE_HEIGHT or width * height > MAX_IMAGE_PIXELS:
                raise HTTPException(status_code=422, detail="图片尺寸或总像素超过限制。")
            if image.format == "GIF" and getattr(image, "n_frames", 1) > MAX_GIF_FRAMES:
                raise HTTPException(status_code=422, detail="GIF 帧数超过限制。")
            return actual_content_type
    except (UnidentifiedImageError, OSError, DecompressionBombError) as error:
        raise HTTPException(status_code=422, detail="上传内容不是可解码的图片。") from error


# ================================ 私有上传文件访问 ================================ #
# 数据库存储的是相对 uploads 根目录的路径；所有读取前必须再次确认它没有逃逸根目录。


def private_upload_path(relative_path: str, uploads_root: Path) -> Path:
    """解析受控相对路径，拒绝损坏数据库或手工篡改造成的目录穿越。"""
    root = uploads_root.resolve()
    candidate = (root / relative_path).resolve()
    if not candidate.is_relative_to(root):
        raise ValueError("上传路径不在私有存储根目录中。")
    return candidate


def read_private_uploads(files: dict[str, str], uploads_root: Path) -> list[bytes]:
    """按已入库的受控路径读取审核图片，缺失文件会让审核安全失败。"""
    images: list[bytes] = []
    for relative_path in files.values():
        path = private_upload_path(relative_path, uploads_root)
        if not path.is_file():
            raise FileNotFoundError("审核图片不存在。")
        images.append(path.read_bytes())
    return images


def discard_private_uploads(submission_id: str, uploads_root: Path) -> None:
    """仅在 SQLite 写入失败时删除本次生成的已知私有上传目录。"""
    if not submission_id.startswith("RP-PIG-"):
        raise ValueError("拒绝清理未知上传目录。")
    destination = (uploads_root.resolve() / submission_id).resolve()
    if not destination.is_relative_to(uploads_root.resolve()) or not destination.is_dir():
        return
    for child in destination.iterdir():
        if child.is_file():
            child.unlink()
    destination.rmdir()


async def save_private_uploads(submission_id: str, uploads: list[UploadFile], uploads_root: Path) -> dict[str, str]:
    """校验并保存私有上传，返回 payload 上传键到相对路径的映射。"""
    if len(uploads) > MAX_IMAGE_COUNT:
        raise HTTPException(status_code=422, detail="单次投稿图片数量超过限制。")
    destination = uploads_root / submission_id
    destination.mkdir(parents=True, exist_ok=True)
    stored: dict[str, str] = {}
    total_bytes = 0
    for upload in uploads:
        try:
            upload_key = str(UUID(upload.filename or ""))
        except ValueError as error:
            raise HTTPException(status_code=422, detail="上传文件标识无效。") from error
        suffix = ALLOWED_CONTENT_TYPES.get(upload.content_type or "")
        if not suffix:
            raise HTTPException(status_code=422, detail="仅支持 PNG、JPEG、WebP 或 GIF 图片。")
        content = await upload.read(MAX_IMAGE_BYTES + 1)
        if not content or len(content) > MAX_IMAGE_BYTES:
            raise HTTPException(status_code=422, detail="图片为空或超过 8 MiB 限制。")
        total_bytes += len(content)
        if total_bytes > MAX_TOTAL_IMAGE_BYTES:
            raise HTTPException(status_code=422, detail="单次投稿图片总大小超过限制。")
        verify_image(content, upload.content_type or "")
        file_path = destination / f"{upload_key}{suffix}"
        file_path.write_bytes(content)
        stored[upload_key] = file_path.relative_to(uploads_root).as_posix()
    return stored

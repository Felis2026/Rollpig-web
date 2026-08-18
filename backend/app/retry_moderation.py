from __future__ import annotations

import argparse
import os
import secrets
from datetime import UTC, datetime, timedelta

from .main import DATABASE, complete_moderation
from .schemas import ContentStatus


def retry_age() -> timedelta:
    """读取 PENDING 和遗留锁的最短重试间隔，避免两个进程同时审核。"""
    try:
        seconds = int(os.getenv("MODERATION_PENDING_RETRY_AFTER_SECONDS", "900"))
    except ValueError:
        seconds = 900
    return timedelta(seconds=max(seconds, 60))


def retry_submission(submission_id: str, status: ContentStatus, cutoff: str) -> bool:
    """抢占一条 ERROR 或超时 PENDING 投稿，并同步完成一次安全审核。"""
    if status not in {ContentStatus.ERROR, ContentStatus.PENDING}:
        return False
    pending_before = cutoff if status == ContentStatus.PENDING else None
    row = DATABASE.claim_for_moderation(
        submission_id,
        (status,),
        pending_before,
        cutoff,
        secrets.token_urlsafe(24),
    )
    if not row:
        return False
    complete_moderation(row, str(row["moderation_lock"]))
    return True


def main() -> int:
    parser = argparse.ArgumentParser(description="重试 RollPig 投稿内容审核。")
    selection = parser.add_mutually_exclusive_group(required=True)
    selection.add_argument("--status", choices=[ContentStatus.ERROR, ContentStatus.PENDING])
    selection.add_argument("--id", dest="submission_id")
    args = parser.parse_args()

    DATABASE.initialize()
    cutoff = (datetime.now(UTC) - retry_age()).isoformat()
    if args.submission_id:
        original = DATABASE.get_by_id(args.submission_id)
        if not original:
            parser.error("未找到指定投稿。")
        status = ContentStatus(original["content_status"])
        if status not in {ContentStatus.ERROR, ContentStatus.PENDING}:
            parser.error("只有 ERROR 或超时 PENDING 投稿可以重试。")
        submission_ids = [args.submission_id]
    else:
        status = ContentStatus(args.status)
        submission_ids = DATABASE.retry_ids(str(status), cutoff if status == ContentStatus.PENDING else None, cutoff)

    succeeded = sum(retry_submission(submission_id, status, cutoff) for submission_id in submission_ids)
    print(f"已重试 {succeeded}/{len(submission_ids)} 条投稿。")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

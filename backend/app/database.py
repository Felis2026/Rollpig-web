from __future__ import annotations

import json
import sqlite3
from contextlib import closing
from datetime import UTC, datetime
from pathlib import Path


class SubmissionDatabase:
    def __init__(self, database_path: Path) -> None:
        self.database_path = database_path

    def connect(self) -> sqlite3.Connection:
        connection = sqlite3.connect(self.database_path)
        connection.row_factory = sqlite3.Row
        return connection

    def initialize(self) -> None:
        self.database_path.parent.mkdir(parents=True, exist_ok=True)
        with closing(self.connect()) as connection, connection:
            connection.execute(
                """
                CREATE TABLE IF NOT EXISTS submissions (
                    id TEXT PRIMARY KEY,
                    private_code_hash TEXT NOT NULL UNIQUE,
                    is_public INTEGER NOT NULL,
                    content_status TEXT NOT NULL,
                    review_status TEXT NOT NULL,
                    payload_json TEXT NOT NULL,
                    files_json TEXT NOT NULL,
                    created_at TEXT NOT NULL,
                    moderation_provider TEXT NOT NULL DEFAULT '',
                    moderation_attempts INTEGER NOT NULL DEFAULT 0,
                    moderation_checked_at TEXT,
                    moderation_last_error TEXT,
                    moderation_result_json TEXT NOT NULL DEFAULT '{}',
                    moderation_lock TEXT,
                    moderation_locked_at TEXT,
                    review_note TEXT
                )
                """
            )
            columns = {row["name"] for row in connection.execute("PRAGMA table_info(submissions)")}
            additions = {
                "moderation_provider": "TEXT NOT NULL DEFAULT ''",
                "moderation_attempts": "INTEGER NOT NULL DEFAULT 0",
                "moderation_checked_at": "TEXT",
                "moderation_last_error": "TEXT",
                "moderation_result_json": "TEXT NOT NULL DEFAULT '{}'",
                "moderation_lock": "TEXT",
                "moderation_locked_at": "TEXT",
                "review_note": "TEXT",
            }
            for name, definition in additions.items():
                if name not in columns:
                    connection.execute(f"ALTER TABLE submissions ADD COLUMN {name} {definition}")
            connection.execute("CREATE INDEX IF NOT EXISTS idx_submissions_public ON submissions(is_public, content_status)")

    def insert(self, row: dict[str, object]) -> None:
        with closing(self.connect()) as connection, connection:
            connection.execute(
                """INSERT INTO submissions (id, private_code_hash, is_public, content_status, review_status, payload_json, files_json, created_at, moderation_provider, moderation_attempts, moderation_checked_at, moderation_last_error, moderation_result_json, moderation_lock, moderation_locked_at)
                VALUES (:id, :private_code_hash, :is_public, :content_status, :review_status, :payload_json, :files_json, :created_at, :moderation_provider, :moderation_attempts, :moderation_checked_at, :moderation_last_error, :moderation_result_json, :moderation_lock, :moderation_locked_at)""",
                row,
            )

    def list_public(self) -> list[sqlite3.Row]:
        with closing(self.connect()) as connection, connection:
            return connection.execute(
                "SELECT * FROM submissions WHERE is_public = 1 AND content_status = 'PASS' ORDER BY created_at DESC"
            ).fetchall()

    def get_private(self, private_code_hash: str) -> sqlite3.Row | None:
        with closing(self.connect()) as connection, connection:
            return connection.execute("SELECT * FROM submissions WHERE private_code_hash = ?", (private_code_hash,)).fetchone()

    def get_by_id(self, submission_id: str) -> sqlite3.Row | None:
        with closing(self.connect()) as connection, connection:
            return connection.execute("SELECT * FROM submissions WHERE id = ?", (submission_id,)).fetchone()

    def claim_for_moderation(
        self,
        submission_id: str,
        allowed_statuses: tuple[str, ...],
        pending_before: str | None,
        lock_before: str,
        lock_id: str,
    ) -> sqlite3.Row | None:
        """原子抢占可重试审核，过期锁只能随已到重试时间的投稿被回收。"""
        with closing(self.connect()) as connection, connection:
            placeholders = ",".join("?" for _ in allowed_statuses)
            conditions = [
                "id = ?",
                f"content_status IN ({placeholders})",
                "(moderation_lock IS NULL OR moderation_locked_at IS NULL OR moderation_locked_at <= ?)",
            ]
            parameters: list[object] = [submission_id, *allowed_statuses, lock_before]
            if pending_before:
                conditions.append("(content_status != 'PENDING' OR created_at <= ?)")
                parameters.append(pending_before)
            connection.execute(
                f"UPDATE submissions SET moderation_lock = ?, moderation_locked_at = ?, moderation_attempts = moderation_attempts + 1 WHERE {' AND '.join(conditions)}",
                [lock_id, datetime.now(UTC).isoformat(), *parameters],
            )
            if connection.total_changes == 0:
                return None
            return connection.execute("SELECT * FROM submissions WHERE id = ?", (submission_id,)).fetchone()

    def update_moderation(self, submission_id: str, lock_id: str, status: str, provider: str, error: str | None, result_json: str, checked_at: str) -> None:
        with closing(self.connect()) as connection, connection:
            connection.execute(
                """UPDATE submissions SET content_status = ?, moderation_provider = ?, moderation_checked_at = ?, moderation_last_error = ?, moderation_result_json = ?, moderation_lock = NULL, moderation_locked_at = NULL WHERE id = ? AND moderation_lock = ?""",
                (status, provider, checked_at, error, result_json, submission_id, lock_id),
            )

    def update_review(self, submission_id: str, review_status: str, review_note: str | None = None) -> bool:
        """更新人工编辑审核状态与公开说明。"""
        normalized_note = (review_note or "").strip() or None
        with closing(self.connect()) as connection, connection:
            cursor = connection.execute(
                "UPDATE submissions SET review_status = ?, review_note = ? WHERE id = ?",
                (review_status, normalized_note, submission_id),
            )
            return cursor.rowcount > 0

    def retry_ids(self, status: str, pending_before: str | None, lock_before: str) -> list[str]:
        """列出可抢占的审核任务，包含锁已过期的异常中断任务。"""
        with closing(self.connect()) as connection, connection:
            if status == "PENDING" and pending_before:
                rows = connection.execute(
                    """SELECT id FROM submissions
                    WHERE content_status = 'PENDING' AND created_at <= ?
                    AND (moderation_lock IS NULL OR moderation_locked_at IS NULL OR moderation_locked_at <= ?)""",
                    (pending_before, lock_before),
                ).fetchall()
            else:
                rows = connection.execute(
                    """SELECT id FROM submissions WHERE content_status = ?
                    AND (moderation_lock IS NULL OR moderation_locked_at IS NULL OR moderation_locked_at <= ?)""",
                    (status, lock_before),
                ).fetchall()
            return [str(row["id"]) for row in rows]


def parse_json(value: str) -> dict[str, object]:
    return json.loads(value)

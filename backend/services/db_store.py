import json
import sqlite3
from contextlib import contextmanager
from datetime import datetime, timezone
from pathlib import Path
from typing import Dict, List, Optional

from ..config import SQLITE_PATH, USE_SQLITE


DB_PATH = Path(SQLITE_PATH)


@contextmanager
def _conn():
    DB_PATH.parent.mkdir(parents=True, exist_ok=True)
    con = sqlite3.connect(DB_PATH)
    try:
        yield con
        con.commit()
    finally:
        con.close()


def init_db():
    if not USE_SQLITE:
        return
    with _conn() as con:
        cur = con.cursor()
        cur.execute(
            """
            CREATE TABLE IF NOT EXISTS imported_profiles (
                id TEXT PRIMARY KEY,
                payload TEXT NOT NULL,
                source_filename TEXT,
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL
            )
            """
        )


def upsert_imported_profile(profile: Dict):
    if not USE_SQLITE:
        return
    init_db()
    now = datetime.now(timezone.utc).isoformat()
    payload = json.dumps(profile, ensure_ascii=False)
    src = (profile.get("source") or {}).get("filename", "")
    with _conn() as con:
        cur = con.cursor()
        cur.execute(
            """
            INSERT INTO imported_profiles (id, payload, source_filename, created_at, updated_at)
            VALUES (?, ?, ?, ?, ?)
            ON CONFLICT(id) DO UPDATE SET
                payload=excluded.payload,
                source_filename=excluded.source_filename,
                updated_at=excluded.updated_at
            """,
            (profile.get("id"), payload, src, now, now),
        )


def list_imported_profiles() -> List[Dict]:
    if not USE_SQLITE:
        return []
    init_db()
    with _conn() as con:
        cur = con.cursor()
        cur.execute("SELECT payload FROM imported_profiles ORDER BY updated_at DESC")
        rows = cur.fetchall()
    out = []
    for (payload,) in rows:
        try:
            out.append(json.loads(payload))
        except Exception:
            continue
    return out


def get_imported_profile(profile_id: str) -> Optional[Dict]:
    if not USE_SQLITE:
        return None
    init_db()
    with _conn() as con:
        cur = con.cursor()
        cur.execute("SELECT payload FROM imported_profiles WHERE id=?", (profile_id,))
        row = cur.fetchone()
    if not row:
        return None
    try:
        return json.loads(row[0])
    except Exception:
        return None


def delete_imported_profile(profile_id: str) -> int:
    if not USE_SQLITE:
        return 0
    init_db()
    with _conn() as con:
        cur = con.cursor()
        cur.execute("DELETE FROM imported_profiles WHERE id=?", (profile_id,))
        return cur.rowcount

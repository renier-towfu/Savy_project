"""
PocketPilot — SQLite Connection Manager & Migration System
Handles DB lifecycle, versioning, schema init
"""

import sqlite3
import os
from pathlib import Path
from typing import Optional

DB_PATH = Path(__file__).parent / "pocketpilot.db"
SCHEMA_VERSION = 1


def get_connection(db_path: Optional[Path] = None) -> sqlite3.Connection:
    path = db_path or DB_PATH
    conn = sqlite3.connect(str(path))
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA journal_mode=WAL")
    conn.execute("PRAGMA foreign_keys=ON")
    return conn


def _get_version(conn: sqlite3.Connection) -> int:
    try:
        row = conn.execute("SELECT version FROM schema_version LIMIT 1").fetchone()
        return row["version"] if row else 0
    except sqlite3.OperationalError:
        return 0


def _set_version(conn: sqlite3.Connection, version: int):
    conn.execute("INSERT OR REPLACE INTO schema_version (id, version) VALUES (1, ?)", (version,))


def initialize_db(db_path: Optional[Path] = None) -> sqlite3.Connection:
    """Initialize DB and run migrations. Returns open connection."""
    conn = get_connection(db_path)
    _run_migrations(conn)
    return conn


def _run_migrations(conn: sqlite3.Connection):
    current = _get_version(conn)

    if current < 1:
        _migrate_v1(conn)
        conn.commit()


def _migrate_v1(conn: sqlite3.Connection):
    """Create all tables for schema v1"""
    conn.executescript("""
        CREATE TABLE IF NOT EXISTS schema_version (
            id      INTEGER PRIMARY KEY,
            version INTEGER NOT NULL
        );

        CREATE TABLE IF NOT EXISTS transactions (
            id          TEXT PRIMARY KEY,
            amount      REAL    NOT NULL,
            type        TEXT    NOT NULL CHECK(type IN ('income','expense')),
            category    TEXT    NOT NULL,
            description TEXT    DEFAULT '',
            date        TEXT    NOT NULL,
            created_at  TEXT    NOT NULL
        );

        CREATE INDEX IF NOT EXISTS idx_transactions_date     ON transactions(date);
        CREATE INDEX IF NOT EXISTS idx_transactions_type     ON transactions(type);
        CREATE INDEX IF NOT EXISTS idx_transactions_category ON transactions(category);

        CREATE TABLE IF NOT EXISTS budgets (
            id          TEXT PRIMARY KEY,
            category    TEXT NOT NULL,
            month       TEXT NOT NULL,
            limit_amt   REAL NOT NULL,
            created_at  TEXT NOT NULL,
            UNIQUE(category, month)
        );

        CREATE TABLE IF NOT EXISTS savings_goals (
            id          TEXT PRIMARY KEY,
            name        TEXT NOT NULL,
            target      REAL NOT NULL,
            current     REAL NOT NULL DEFAULT 0,
            deadline    TEXT,
            status      TEXT NOT NULL DEFAULT 'active',
            created_at  TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS ai_insights (
            id           TEXT PRIMARY KEY,
            type         TEXT NOT NULL,
            severity     TEXT NOT NULL,
            title        TEXT NOT NULL,
            message      TEXT NOT NULL,
            generated_at TEXT NOT NULL
        );
    """)
    _set_version(conn, 1)


def reset_db(db_path: Optional[Path] = None):
    """Drop and recreate database (for testing)"""
    path = db_path or DB_PATH
    if path.exists():
        path.unlink()
    return initialize_db(db_path)

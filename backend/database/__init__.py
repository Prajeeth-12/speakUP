"""
Database package for handling all database operations.
"""

# ── SQLAlchemy async engine for team-B platform endpoints ──
import os
from collections.abc import AsyncGenerator

from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine
from sqlalchemy.orm import declarative_base

from .db_manager import DatabaseManager

_db_url = os.getenv("DATABASE_URL", "sqlite+aiosqlite:///./project08.db")

_is_postgres = _db_url.startswith("postgresql")
DB_DRIVER = "postgresql" if _is_postgres else "sqlite"  # exposed for health checks
_engine = create_async_engine(
    _db_url, echo=False, future=True,
    pool_pre_ping=True,
    **({"pool_size": 10, "max_overflow": 20, "pool_recycle": 1800} if _is_postgres else {}),
)
_AsyncSessionLocal = async_sessionmaker(
    bind=_engine, class_=AsyncSession,
    expire_on_commit=False, autocommit=False, autoflush=False,
)
AsyncSessionLocal = _AsyncSessionLocal

Base = declarative_base()

async def get_db() -> AsyncGenerator[AsyncSession, None]:
    async with _AsyncSessionLocal() as session:
        try:
            yield session
            await session.commit()
        except Exception:
            await session.rollback()
            raise
        finally:
            await session.close()

async def init_db() -> None:
    global _engine, _AsyncSessionLocal, AsyncSessionLocal, _is_postgres, DB_DRIVER
    try:
        async with _engine.begin() as conn:
            await _apply_schema(conn)
    except Exception as exc:
        if _is_postgres and not os.getenv("WEBSITES_PORT"):
            import logging as _log
            _log.getLogger(__name__).warning(
                f"PostgreSQL unreachable ({type(exc).__name__}); falling back to local SQLite (project08.db)"
            )
            _engine = create_async_engine("sqlite+aiosqlite:///./project08.db", echo=False, future=True)
            _AsyncSessionLocal = async_sessionmaker(
                bind=_engine, class_=AsyncSession,
                expire_on_commit=False, autocommit=False, autoflush=False,
            )
            AsyncSessionLocal = _AsyncSessionLocal
            _is_postgres = False
            DB_DRIVER = "sqlite"
            async with _engine.begin() as conn:
                await _apply_schema(conn)
        else:
            raise


async def _apply_schema(conn) -> None:
    await conn.run_sync(Base.metadata.create_all)
    # candidate_scorecards has no ORM model — create it explicitly
    from sqlalchemy import text
    if _is_postgres:
        await conn.execute(text("""
            CREATE TABLE IF NOT EXISTS candidate_scorecards (
                id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                user_id UUID NOT NULL REFERENCES platform_users(id) ON DELETE CASCADE,
                session_id UUID NOT NULL REFERENCES interview_sessions(id) ON DELETE CASCADE,
                overall_score DOUBLE PRECISION,
                dimension_scores JSONB,
                readiness_score DOUBLE PRECISION,
                rubric_band VARCHAR(50),
                role VARCHAR(255),
                created_at TIMESTAMPTZ DEFAULT NOW(),
                updated_at TIMESTAMPTZ DEFAULT NOW(),
                UNIQUE(user_id, session_id)
            )
        """))
    else:
        await conn.execute(text("""
            CREATE TABLE IF NOT EXISTS candidate_scorecards (
                id TEXT PRIMARY KEY,
                user_id TEXT NOT NULL REFERENCES platform_users(id) ON DELETE CASCADE,
                session_id TEXT NOT NULL REFERENCES interview_sessions(id) ON DELETE CASCADE,
                overall_score REAL,
                dimension_scores TEXT,
                readiness_score REAL,
                rubric_band TEXT,
                role TEXT,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                UNIQUE(user_id, session_id)
            )
        """))
    await conn.execute(text(
        "CREATE INDEX IF NOT EXISTS ix_scorecard_user ON candidate_scorecards(user_id)"
    ))
    # Safe additive column migrations for existing databases (use savepoints so PostgreSQL never aborts the transaction)
    for ddl in (
        "ALTER TABLE placement_drives ADD COLUMN topic_focus TEXT DEFAULT ''",
        "ALTER TABLE placement_drives ADD COLUMN question_count INTEGER DEFAULT 5",
        "ALTER TABLE placement_drives ADD COLUMN rubric_template_id VARCHAR(36)",
        "ALTER TABLE platform_users ADD COLUMN org_id VARCHAR(36)",
        "ALTER TABLE platform_users ADD COLUMN preferences TEXT DEFAULT '{}'",
        "ALTER TABLE platform_users ADD COLUMN password_hash VARCHAR(255)",
        "ALTER TABLE interview_sessions ADD COLUMN org_id VARCHAR(36)",
        "ALTER TABLE interview_sessions ADD COLUMN allocation_id VARCHAR(36)",
        "ALTER TABLE rubric_evaluations ADD COLUMN rubric_template_id VARCHAR(36)",
        "ALTER TABLE rubric_evaluations ADD COLUMN dimension_breakdown TEXT DEFAULT '[]'",
        "ALTER TABLE rubric_evaluations ADD COLUMN claim_audit TEXT DEFAULT '[]'",
    ):
        try:
            async with conn.begin_nested():
                await conn.execute(text(ddl))
        except Exception:
            pass
        except Exception:
            pass  # Column already exists


__all__ = ["AsyncSessionLocal", "Base", "DatabaseManager", "get_db", "init_db"]
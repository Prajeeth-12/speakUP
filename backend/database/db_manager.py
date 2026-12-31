"""
Database manager — all agent operations via SQLAlchemy async (RDS PostgreSQL).
Replaces the Supabase SDK client.
"""

import uuid
from datetime import datetime, timedelta
from typing import Any

from sqlalchemy import delete, select
from sqlalchemy.ext.asyncio import AsyncSession

from backend.config import get_logger

logger = get_logger(__name__)

# Legacy stub for test mocking
create_client = None


def _get_session() -> AsyncSession:
    from backend.database import _AsyncSessionLocal
    return _AsyncSessionLocal()


def _is_valid_uuid(val: str) -> bool:
    try:
        uuid.UUID(str(val))
        return True
    except (ValueError, AttributeError):
        return False


class DatabaseManager:
    """Agent DB operations backed by RDS via SQLAlchemy async."""

    # health-check sentinel so main.py can detect real vs mock
    rds = True

    # ── User ──────────────────────────────────────────────────────────────

    async def register_user(self, email: str, password: str, name: str) -> dict[str, Any]:
        import os

        import jwt as pyjwt

        from backend.models.core import PlatformUser
        user_id = str(uuid.uuid4())
        async with _get_session() as s:
            s.add(PlatformUser(id=uuid.UUID(user_id), email=email, name=name,
                               auth_provider="mock", role="user"))
            await s.commit()
        token = pyjwt.encode({"sub": user_id, "email": email,
                               "exp": datetime.utcnow() + timedelta(hours=24)},
                              os.getenv("SECRET_KEY", "dev"), algorithm="HS256")
        return {"access_token": token, "refresh_token": token,
                "user": {"id": user_id, "email": email, "name": name}}

    async def login_user(self, email: str, password: str) -> dict[str, Any]:
        import os

        import jwt as pyjwt

        from backend.models.core import PlatformUser
        async with _get_session() as s:
            row = (await s.execute(
                select(PlatformUser).where(PlatformUser.email == email)
            )).scalar_one_or_none()
        if not row:
            raise Exception("User not found")
        token = pyjwt.encode({"sub": str(row.id), "email": email,
                               "exp": datetime.utcnow() + timedelta(hours=24)},
                              os.getenv("SECRET_KEY", "dev"), algorithm="HS256")
        return {"access_token": token, "refresh_token": token,
                "user": {"id": str(row.id), "email": email, "name": row.name}}

    async def refresh_token(self, refresh_token: str) -> dict[str, Any]:
        import os

        import jwt as pyjwt
        payload = pyjwt.decode(refresh_token, os.getenv("SECRET_KEY", "dev"),
                               algorithms=["HS256"], options={"verify_exp": False})
        new_token = pyjwt.encode({**payload, "exp": datetime.utcnow() + timedelta(hours=24)},
                                 os.getenv("SECRET_KEY", "dev"), algorithm="HS256")
        return {"access_token": new_token, "refresh_token": new_token,
                "user": {"id": payload.get("sub"), "email": payload.get("email")}}

    async def get_user(self, user_id: str) -> dict[str, Any] | None:
        if not _is_valid_uuid(user_id):
            return None
        from backend.models.core import PlatformUser
        async with _get_session() as s:
            row = await s.get(PlatformUser, uuid.UUID(user_id))
        if not row:
            return None
        return {"id": str(row.id), "email": row.email, "name": row.name, "role": row.role}

    # ── Session ───────────────────────────────────────────────────────────

    async def create_session(self, user_id: str | None = None,
                             initial_config: dict | None = None) -> str:
        from backend.models.core import InterviewSession, PlatformUser
        session_id = str(uuid.uuid4())

        # Resolve or create a platform user to satisfy the FK
        resolved_uid: uuid.UUID
        if user_id and _is_valid_uuid(user_id):
            resolved_uid = uuid.UUID(user_id)
            # Upsert so mock-auth users exist in platform_users
            async with _get_session() as s:
                exists = await s.get(PlatformUser, resolved_uid)
                if not exists:
                    s.add(PlatformUser(id=resolved_uid, email=f"{user_id}@mock.internal",
                                       name="Mock User", auth_provider="mock", role="user"))
                    await s.commit()
        else:
            # Create/reuse an anonymous platform user
            anon_email = "anonymous@internal"
            async with _get_session() as s:
                row = (await s.execute(
                    select(PlatformUser).where(PlatformUser.email == anon_email)
                )).scalar_one_or_none()
                if not row:
                    row = PlatformUser(id=uuid.uuid4(), email=anon_email,
                                       name="Anonymous", auth_provider="mock", role="user")
                    s.add(row)
                    await s.commit()
                    await s.refresh(row)
                resolved_uid = row.id

        async with _get_session() as s:
            s.add(InterviewSession(
                id=uuid.UUID(session_id),
                user_id=resolved_uid,
                status="active",
                started_at=datetime.utcnow(),
                metadata_={"session_config": initial_config or {},
                           "conversation_history": [],
                           "per_turn_feedback_log": [],
                           "session_stats": {}},
            ))
            await s.commit()
        logger.info(f"Created session: {session_id}")
        return session_id

    async def load_session_state(self, session_id: str) -> dict | None:
        if not _is_valid_uuid(session_id):
            return None
        from backend.models.core import InterviewSession
        async with _get_session() as s:
            row = await s.get(InterviewSession, uuid.UUID(session_id))
        if not row:
            return None
        meta = row.metadata_ or {}
        return {
            "session_id": str(row.id),
            "user_id": str(row.user_id) if row.user_id else None,
            "status": row.status,
            "session_config": meta.get("session_config", {}),
            "conversation_history": meta.get("conversation_history", []),
            "per_turn_feedback_log": meta.get("per_turn_feedback_log", []),
            "final_summary": meta.get("final_summary"),
            "session_stats": meta.get("session_stats", {}),
            "created_at": row.created_at.isoformat() if row.created_at else None,
            "updated_at": row.updated_at.isoformat() if row.updated_at else None,
        }

    async def save_session_state(self, session_id: str, state_data: dict) -> bool:
        if not _is_valid_uuid(session_id):
            return False
        from backend.models.core import InterviewSession
        async with _get_session() as s:
            row = await s.get(InterviewSession, uuid.UUID(session_id))
            if not row:
                return False
            # Merge into existing metadata — preserve any keys not in state_data
            meta = dict(row.metadata_ or {})
            for key in ("session_config", "conversation_history", "per_turn_feedback_log",
                        "final_summary", "session_stats"):
                if key in state_data:
                    meta[key] = state_data[key]
            row.metadata_ = meta
            new_status = state_data.get("status", row.status)
            row.status = new_status
            now = datetime.utcnow()
            if row.started_at is None:
                row.started_at = now
            if new_status in ("completed", "cancelled", "failed") and row.ended_at is None:
                row.ended_at = now
            row.updated_at = now
            await s.commit()
        return True

    async def persist_turn_normalized(
        self,
        session_id: str,
        sequence_number: int,
        question_text: str,
        answer_text: str,
        feedback_text: str | None = None,
    ) -> bool:
        """Incrementally persist a Q&A turn into normalized 3NF tables (non-blocking analytics)."""
        if not _is_valid_uuid(session_id):
            return False
        try:
            from backend.models.core import (
                CandidateAnswer,
                InterviewQuestion,
                TurnFeedback,
            )
            sid = uuid.UUID(session_id)
            now = datetime.utcnow()
            async with _get_session() as s:
                q = InterviewQuestion(
                    id=uuid.uuid4(),
                    session_id=sid,
                    sequence_number=sequence_number,
                    question_text=(question_text or "")[:4000],
                    question_type="main" if sequence_number == 1 else "followup",
                    asked_at=now,
                )
                s.add(q)
                await s.flush()
                ans = CandidateAnswer(
                    id=uuid.uuid4(),
                    question_id=q.id,
                    session_id=sid,
                    answer_text=(answer_text or "")[:8000],
                    transcript_status="complete",
                    started_at=now,
                    completed_at=now,
                )
                s.add(ans)
                if feedback_text:
                    await s.flush()
                    s.add(TurnFeedback(
                        id=uuid.uuid4(),
                        session_id=sid,
                        answer_id=ans.id,
                        feedback_type="coaching",
                        feedback_text=feedback_text[:4000],
                    ))
                await s.commit()
            return True
        except Exception as exc:
            logger.debug(f"Normalized turn persist skipped: {type(exc).__name__}: {exc}")
            return False

    async def persist_report_normalized(self, session_id: str, summary: dict[str, Any]) -> bool:
        """Persist final summary into normalized interview_reports & recommended_resources tables."""
        if not _is_valid_uuid(session_id) or not isinstance(summary, dict) or "error" in summary:
            return False
        try:
            from backend.models.core import InterviewReport, RecommendedResource
            sid = uuid.UUID(session_id)
            now = datetime.utcnow()
            async with _get_session() as s:
                existing = (await s.execute(
                    select(InterviewReport).where(InterviewReport.session_id == sid)
                )).scalar_one_or_none()
                if existing:
                    existing.overall_score = float(summary.get("overall_score") or 0.0)
                    existing.performance_summary = str(summary.get("patterns_tendencies") or "")
                    existing.strengths = str(summary.get("strengths") or "")
                    existing.weaknesses = str(summary.get("weaknesses") or "")
                    existing.recommendations = str(summary.get("improvement_focus_areas") or "")
                    existing.dimension_scores = summary.get("dimension_scores") or {}
                    existing.report_status = "completed"
                    existing.generated_at = now
                else:
                    s.add(InterviewReport(
                        id=uuid.uuid4(),
                        session_id=sid,
                        overall_score=float(summary.get("overall_score") or 0.0),
                        performance_summary=str(summary.get("patterns_tendencies") or ""),
                        strengths=str(summary.get("strengths") or ""),
                        weaknesses=str(summary.get("weaknesses") or ""),
                        recommendations=str(summary.get("improvement_focus_areas") or ""),
                        dimension_scores=summary.get("dimension_scores") or {},
                        report_status="completed",
                        generated_at=now,
                    ))

                resources = summary.get("recommended_resources") or []
                if isinstance(resources, list) and resources:
                    await s.execute(delete(RecommendedResource).where(RecommendedResource.session_id == sid))
                    for idx, res in enumerate(resources[:10]):
                        if not isinstance(res, dict) or not res.get("url"):
                            continue
                        s.add(RecommendedResource(
                            id=uuid.uuid4(),
                            session_id=sid,
                            title=str(res.get("title") or "Resource")[:500],
                            description=str(res.get("description") or ""),
                            resource_url=str(res.get("url")),
                            resource_type=str(res.get("resource_type") or "article")[:50],
                            reason=str(res.get("reasoning") or ""),
                            priority=idx,
                        ))
                await s.commit()
            return True
        except Exception as exc:
            logger.debug(f"Normalized report persist skipped: {type(exc).__name__}: {exc}")
            return False

    # ── Speech tasks ──────────────────────────────────────────────────────

    async def create_speech_task(self, session_id: str, task_type: str) -> str:
        from backend.models.core import SpeechTask
        task_id = str(uuid.uuid4())
        # skip DB write for anonymous/non-UUID session (no FK to satisfy)
        if not _is_valid_uuid(session_id):
            return task_id
        async with _get_session() as s:
            s.add(SpeechTask(
                id=uuid.UUID(task_id),
                session_id=uuid.UUID(session_id),
                task_type=task_type,
                status="processing",
                metadata_={},
            ))
            await s.commit()
        return task_id

    async def update_speech_task(self, task_id: str, status: str,
                                 progress_data: dict | None = None,
                                 result_data: dict | None = None,
                                 error_message: str | None = None) -> bool:
        if not _is_valid_uuid(task_id):
            return False
        from backend.models.core import SpeechTask
        async with _get_session() as s:
            row = await s.get(SpeechTask, uuid.UUID(task_id))
            if not row:
                return False
            row.status = status
            row.error_message = error_message
            # Copy before mutating — SQLAlchemy compares identity, not value
            meta = dict(row.metadata_ or {})
            if progress_data is not None:
                meta["progress_data"] = progress_data
            if result_data is not None:
                meta["result_data"] = result_data
            row.metadata_ = meta
            if status in ("completed", "failed", "error"):
                row.completed_at = datetime.utcnow()
            await s.commit()
        return True

    async def get_speech_task(self, task_id: str) -> dict | None:
        if not _is_valid_uuid(task_id):
            return None
        from backend.models.core import SpeechTask
        async with _get_session() as s:
            row = await s.get(SpeechTask, uuid.UUID(task_id))
        if not row:
            return None
        meta = row.metadata_ or {}
        return {
            "task_id": str(row.id),
            "session_id": str(row.session_id),
            "task_type": row.task_type,
            "status": row.status,
            "progress_data": meta.get("progress_data"),
            "result_data": meta.get("result_data"),
            "error_message": row.error_message,
            "created_at": row.created_at.isoformat() if row.created_at else None,
            "updated_at": row.completed_at.isoformat() if row.completed_at else None,
        }

    async def get_user_sessions(self, user_id: str, limit: int = 50) -> list[dict]:
        if not _is_valid_uuid(user_id):
            return []
        from backend.models.core import InterviewSession
        async with _get_session() as s:
            rows = (await s.execute(
                select(InterviewSession)
                .where(InterviewSession.user_id == uuid.UUID(user_id))
                .order_by(InterviewSession.created_at.desc())
                .limit(limit)
            )).scalars().all()
        return [{"session_id": str(r.id), "status": r.status,
                 "created_at": r.created_at.isoformat() if r.created_at else None}
                for r in rows]

    async def cleanup_completed_tasks(self, older_than_hours: int = 24) -> int:
        from backend.models.core import SpeechTask
        cutoff = datetime.utcnow() - timedelta(hours=older_than_hours)
        async with _get_session() as s:
            result = await s.execute(
                delete(SpeechTask)
                .where(SpeechTask.status.in_(["completed", "failed", "error"]))
                .where(SpeechTask.completed_at < cutoff)
            )
            await s.commit()
        return result.rowcount or 0

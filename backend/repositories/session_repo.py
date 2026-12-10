"""Repository for InterviewSession and ordered InterviewTurn persistence."""

import uuid
from datetime import datetime, timezone

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from backend.models.core import InterviewSession, InterviewTurn


class SessionRepository:
    def __init__(self, db: AsyncSession) -> None:
        self.db = db

    async def get_session(self, session_id: uuid.UUID) -> InterviewSession | None:
        res = await self.db.execute(select(InterviewSession).where(InterviewSession.id == session_id))
        return res.scalar_one_or_none()

    async def create_session(
        self,
        user_id: uuid.UUID,
        org_id: uuid.UUID | None = None,
        allocation_id: uuid.UUID | None = None,
        blueprint_id: uuid.UUID | None = None,
        status: str = "created",
    ) -> InterviewSession:
        session = InterviewSession(
            user_id=user_id,
            org_id=org_id,
            allocation_id=allocation_id,
            blueprint_id=blueprint_id,
            status=status,
            started_at=datetime.now(timezone.utc),
        )
        self.db.add(session)
        await self.db.flush()
        return session

    async def append_turn(
        self,
        session_id: uuid.UUID,
        turn_index: int,
        speaker: str,
        transcript: str,
        stt_confidence: float | None = None,
        response_latency_ms: int | None = None,
    ) -> InterviewTurn:
        """Insert a turn idempotently by (session_id, turn_index)."""
        existing = await self.db.execute(
            select(InterviewTurn).where(
                InterviewTurn.session_id == session_id,
                InterviewTurn.turn_index == turn_index,
            )
        )
        found = existing.scalar_one_or_none()
        if found:
            return found

        turn = InterviewTurn(
            session_id=session_id,
            turn_index=turn_index,
            speaker=speaker,
            transcript=transcript,
            stt_confidence=stt_confidence,
            response_latency_ms=response_latency_ms,
        )
        self.db.add(turn)
        await self.db.flush()
        return turn

    async def get_turns(self, session_id: uuid.UUID, after_index: int = -1) -> list[InterviewTurn]:
        res = await self.db.execute(
            select(InterviewTurn)
            .where(InterviewTurn.session_id == session_id, InterviewTurn.turn_index > after_index)
            .order_by(InterviewTurn.turn_index.asc())
        )
        return list(res.scalars().all())

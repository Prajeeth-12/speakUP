"""Repository for normalized ResumeClaim and ResumeClaimItem records."""

import json

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from backend.models.core import ResumeClaimItem
from backend.models.resume_claim import ResumeClaim


class ResumeRepository:
    def __init__(self, db: AsyncSession) -> None:
        self.db = db

    async def save_parsed_resume(
        self,
        user_id: str,
        raw_text: str,
        skills: list[str],
        projects: list[str],
        claims: list[dict],
    ) -> ResumeClaim:
        record = ResumeClaim(
            user_id=user_id,
            raw_text=raw_text,
            extracted_skills=json.dumps(skills),
            extracted_projects=json.dumps(projects),
            verifiable_claims=json.dumps([c["claim_text"] for c in claims]),
        )
        self.db.add(record)
        await self.db.flush()

        for item in claims:
            self.db.add(
                ResumeClaimItem(
                    resume_id=record.id,
                    user_id=user_id,
                    claim_text=item["claim_text"],
                    skill_tag=item.get("skill_tag", "general"),
                    category=item.get("category", "project"),
                    verification_status=item.get("verification_status", "untested"),
                )
            )
        await self.db.flush()
        return record

    async def get_claim_items(self, user_id: str, resume_id: str | None = None) -> list[ResumeClaimItem]:
        stmt = select(ResumeClaimItem).where(ResumeClaimItem.user_id == user_id)
        if resume_id:
            stmt = stmt.where(ResumeClaimItem.resume_id == resume_id)
        res = await self.db.execute(stmt.order_by(ResumeClaimItem.created_at.desc()))
        return list(res.scalars().all())

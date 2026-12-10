"""Repository for PlacementDrives, DriveAllocations, and RubricTemplates."""

import uuid

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from backend.models.institutional import (
    CohortMember,
    DriveAllocation,
    PlacementDrive,
    RubricDimension,
    RubricTemplate,
)


class DriveRepository:
    def __init__(self, db: AsyncSession) -> None:
        self.db = db

    async def create_rubric_template(
        self,
        org_id: uuid.UUID,
        name: str,
        dimensions: list[dict],
        pass_threshold: float = 70.0,
    ) -> RubricTemplate:
        tmpl = RubricTemplate(org_id=org_id, name=name, pass_threshold=pass_threshold)
        self.db.add(tmpl)
        await self.db.flush()
        for d in dimensions:
            self.db.add(
                RubricDimension(
                    template_id=tmpl.id,
                    name=d["name"],
                    description=d.get("description", ""),
                    weight=float(d.get("weight", 0.2)),
                    max_score=int(d.get("max_score", 10)),
                )
            )
        await self.db.flush()
        return tmpl

    async def get_rubric_dimensions(self, template_id: uuid.UUID) -> list[RubricDimension]:
        res = await self.db.execute(
            select(RubricDimension).where(RubricDimension.template_id == template_id)
        )
        return list(res.scalars().all())

    async def allocate_users_idempotent(
        self, drive_id: uuid.UUID, user_ids: list[uuid.UUID]
    ) -> tuple[int, int]:
        """Allocate users to a drive without creating duplicates (respects UNIQUE(drive_id, user_id))."""
        existing_res = await self.db.execute(
            select(DriveAllocation.user_id).where(DriveAllocation.drive_id == drive_id)
        )
        existing_ids = set(existing_res.scalars().all())
        added = 0
        for uid in user_ids:
            if uid in existing_ids:
                continue
            self.db.add(DriveAllocation(drive_id=drive_id, user_id=uid, status="pending"))
            existing_ids.add(uid)
            added += 1
        await self.db.flush()
        return added, len(user_ids) - added

    async def add_cohort_member_idempotent(self, cohort_id: uuid.UUID, user_id: uuid.UUID) -> bool:
        existing = await self.db.execute(
            select(CohortMember).where(
                CohortMember.cohort_id == cohort_id,
                CohortMember.user_id == user_id,
            )
        )
        if existing.scalar_one_or_none():
            return False
        self.db.add(CohortMember(cohort_id=cohort_id, user_id=user_id))
        await self.db.flush()
        return True

    async def get_drive(self, drive_id: uuid.UUID) -> PlacementDrive | None:
        res = await self.db.execute(select(PlacementDrive).where(PlacementDrive.id == drive_id))
        return res.scalar_one_or_none()

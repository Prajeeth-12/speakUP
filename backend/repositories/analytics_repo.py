"""Repository for precomputed cohort dimension rollups and readiness shortlists."""

import uuid

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from backend.models.institutional import CohortDimensionRollup


class AnalyticsRepository:
    def __init__(self, db: AsyncSession) -> None:
        self.db = db

    async def upsert_dimension_rollup(
        self,
        org_id: uuid.UUID,
        cohort_id: uuid.UUID,
        dimension_name: str,
        new_score: float,
    ) -> CohortDimensionRollup:
        """Incrementally update running average for a cohort + dimension."""
        res = await self.db.execute(
            select(CohortDimensionRollup).where(
                CohortDimensionRollup.cohort_id == cohort_id,
                CohortDimensionRollup.dimension_name == dimension_name,
            )
        )
        row = res.scalar_one_or_none()
        if row is None:
            row = CohortDimensionRollup(
                org_id=org_id,
                cohort_id=cohort_id,
                dimension_name=dimension_name,
                avg_score=round(float(new_score), 2),
                sample_count=1,
            )
            self.db.add(row)
        else:
            total = row.avg_score * row.sample_count + float(new_score)
            row.sample_count += 1
            row.avg_score = round(total / row.sample_count, 2)
        await self.db.flush()
        return row

    async def get_cohort_heatmap(self, org_id: uuid.UUID) -> list[CohortDimensionRollup]:
        res = await self.db.execute(
            select(CohortDimensionRollup)
            .where(CohortDimensionRollup.org_id == org_id)
            .order_by(CohortDimensionRollup.avg_score.asc())
        )
        return list(res.scalars().all())

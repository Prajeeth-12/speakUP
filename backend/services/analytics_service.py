"""Institutional analytics service: cached batch weak-topic heatmaps and placement shortlists."""

import uuid
from typing import Any

from sqlalchemy import func, or_, select, text
from sqlalchemy.ext.asyncio import AsyncSession

from backend.infrastructure.cache import get_session_store
from backend.models.core import PlatformUser
from backend.models.institutional import Cohort, CohortMember
from backend.repositories import AnalyticsRepository


class AnalyticsService:
    def __init__(self, db: AsyncSession) -> None:
        self.db = db
        self.repo = AnalyticsRepository(db)
        self.cache = get_session_store()

    async def get_cohort_heatmap(self, org_id: str) -> list[dict[str, Any]]:
        cache_key = f"analytics:{org_id}:heatmap"
        cached = await self.cache.get(cache_key)
        if cached is not None:
            return cached

        try:
            org_uuid = uuid.UUID(org_id)
            rows = await self.repo.get_cohort_heatmap(org_uuid)
        except Exception:
            rows = []

        if rows:
            res = await self.db.execute(select(Cohort.id, Cohort.name).where(Cohort.org_id == uuid.UUID(org_id)))
            cohort_names = {str(cid): cname for cid, cname in res.fetchall()}
            data = [
                {
                    "cohort_id": str(r.cohort_id),
                    "cohort_name": cohort_names.get(str(r.cohort_id), "Cohort"),
                    "dimension_name": r.dimension_name,
                    "avg_score": r.avg_score,
                    "sample_count": r.sample_count,
                }
                for r in rows
            ]
        else:
            data = []

        await self.cache.set(cache_key, data, ttl_seconds=60)
        return data

    async def get_readiness_shortlist(self, org_id: str, min_score: float = 75.0) -> list[dict[str, Any]]:
        try:
            res = await self.db.execute(
                text("""
                    SELECT pu.id AS user_id, pu.name, pu.email,
                           ROUND(AVG(cs.readiness_score), 1) AS avg_readiness,
                           ROUND(AVG(cs.overall_score), 2) AS avg_score,
                           MAX(cs.rubric_band) AS best_band
                    FROM platform_users pu
                    JOIN candidate_scorecards cs ON cs.user_id = pu.id
                    LEFT JOIN cohort_members cm ON cm.user_id = pu.id
                    LEFT JOIN cohorts c ON c.id = cm.cohort_id
                    WHERE pu.role = 'candidate'
                      AND (c.org_id = :oid OR pu.org_id = :oid OR pu.org_id IS NULL)
                    GROUP BY pu.id, pu.name, pu.email
                    HAVING AVG(cs.readiness_score) >= :min_score
                    ORDER BY avg_readiness DESC
                """),
                {"oid": org_id, "min_score": float(min_score)},
            )
            return [
                {
                    "user_id": str(r["user_id"]),
                    "name": r["name"],
                    "email": r["email"],
                    "avg_readiness": r["avg_readiness"],
                    "avg_score": r["avg_score"],
                    "best_band": r["best_band"],
                }
                for r in res.mappings().fetchall()
            ]
        except Exception:
            return []

    async def record_evaluation_completed(
        self,
        user_id: str,
        dimension_breakdown: list[dict[str, Any]],
    ) -> int:
        """Update CohortDimensionRollup for the student's cohorts and clear heatmap cache."""
        if not dimension_breakdown:
            return 0

        uid = uuid.UUID(str(user_id))
        cohorts_res = await self.db.execute(
            select(Cohort.id, Cohort.org_id)
            .join(CohortMember, CohortMember.cohort_id == Cohort.id)
            .where(CohortMember.user_id == uid)
        )
        cohort_rows = cohorts_res.fetchall()
        updated = 0
        for cohort_id, org_id in cohort_rows:
            for dim in dimension_breakdown:
                name = str(dim.get("name", "")).strip()
                if not name:
                    continue
                await self.repo.upsert_dimension_rollup(
                    org_id=org_id if isinstance(org_id, uuid.UUID) else uuid.UUID(str(org_id)),
                    cohort_id=cohort_id if isinstance(cohort_id, uuid.UUID) else uuid.UUID(str(cohort_id)),
                    dimension_name=name,
                    new_score=float(dim.get("score", 0.0)),
                )
                updated += 1
            await self.cache.invalidate_prefix(f"analytics:{org_id}:")
        return updated

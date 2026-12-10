"""Phase 2 verification tests: normalized 3NF schema and repository layer."""

import uuid

import pytest
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine

import backend.models  # noqa: F401 — ensure all ORM models register on Base.metadata
from backend.database import Base
from backend.models.core import PlatformUser
from backend.models.institutional import Cohort, Organization, PlacementDrive
from backend.repositories import (
    AnalyticsRepository,
    DriveRepository,
    ResumeRepository,
    SessionRepository,
)


@pytest.mark.asyncio
async def test_normalized_repositories_end_to_end():
    engine = create_async_engine("sqlite+aiosqlite:///:memory:", future=True)
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

    SessionLocal = async_sessionmaker(bind=engine, class_=AsyncSession, expire_on_commit=False)

    async with SessionLocal() as db:
        org = Organization(name="St. Joseph's College", domain="stjosephs.ac.in")
        db.add(org)
        await db.flush()

        cohort = Cohort(org_id=org.id, name="CSE 2027", department="CSE", academic_year="2027")
        student = PlatformUser(org_id=org.id, email="student@stjosephs.ac.in", name="Arjun", role="candidate")
        db.add_all([cohort, student])
        await db.flush()

        drive_repo = DriveRepository(db)
        assert await drive_repo.add_cohort_member_idempotent(cohort.id, student.id) is True
        assert await drive_repo.add_cohort_member_idempotent(cohort.id, student.id) is False

        rubric = await drive_repo.create_rubric_template(
            org_id=org.id,
            name="SDE Intern Live Rubric",
            dimensions=[
                {"name": "Core CS Fundamentals", "weight": 0.4, "max_score": 10},
                {"name": "Project Depth", "weight": 0.35, "max_score": 10},
                {"name": "Communication", "weight": 0.25, "max_score": 10},
            ],
        )
        dims = await drive_repo.get_rubric_dimensions(rubric.id)
        assert len(dims) == 3

        drive = PlacementDrive(
            org_id=org.id,
            rubric_template_id=rubric.id,
            title="Campus Mock Drive",
            target_role="SDE Intern",
        )
        db.add(drive)
        await db.flush()

        added, skipped = await drive_repo.allocate_users_idempotent(drive.id, [student.id, student.id])
        assert (added, skipped) == (1, 1)

        sess_repo = SessionRepository(db)
        practice_sess = await sess_repo.create_session(user_id=student.id, org_id=org.id, allocation_id=None)
        assert practice_sess.allocation_id is None

        t0 = await sess_repo.append_turn(practice_sess.id, 0, "ai", "Tell me about your Redis project.")
        t0_dup = await sess_repo.append_turn(practice_sess.id, 0, "ai", "Duplicate ignored.")
        assert t0.id == t0_dup.id
        await sess_repo.append_turn(practice_sess.id, 1, "student", "I added caching with TTL invalidation.", response_latency_ms=1120)
        turns = await sess_repo.get_turns(practice_sess.id, after_index=0)
        assert len(turns) == 1
        assert turns[0].turn_index == 1

        resume_repo = ResumeRepository(db)
        await resume_repo.save_parsed_resume(
            user_id=str(student.id),
            raw_text="Built FastAPI service with Redis",
            skills=["Python", "FastAPI", "Redis"],
            projects=["API Cache"],
            claims=[{"claim_text": "Reduced read latency by 40% using Redis", "skill_tag": "Redis", "category": "metric"}],
        )
        items = await resume_repo.get_claim_items(str(student.id))
        assert len(items) == 1
        assert items[0].verification_status == "untested"

        analytics_repo = AnalyticsRepository(db)
        await analytics_repo.upsert_dimension_rollup(org.id, cohort.id, "Core CS Fundamentals", 6.0)
        rollup = await analytics_repo.upsert_dimension_rollup(org.id, cohort.id, "Core CS Fundamentals", 8.0)
        assert rollup.sample_count == 2
        assert rollup.avg_score == 7.0

    await engine.dispose()

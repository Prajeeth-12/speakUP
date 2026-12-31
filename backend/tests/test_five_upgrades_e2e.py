"""End-to-end verification tests for all 5 practical interview & scalability upgrades."""

import pytest
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine

import backend.models  # noqa: F401
from backend.agents.interviewer import InterviewerAgent
from backend.api.speech_api import get_latency_percentiles, record_turn_latency
from backend.database import Base
from backend.infrastructure.cache import get_session_store
from backend.models.core import PlatformUser
from backend.models.institutional import Cohort, Organization
from backend.repositories import DriveRepository, ResumeRepository, SessionRepository
from backend.services.analytics_service import AnalyticsService
from backend.services.evaluation import (
    audit_claims_against_turns,
    extract_structured_claims,
)
from backend.services.interview import AdaptiveDepthEngine


def test_upgrade_2_latency_percentiles_and_upgrade_4_adaptive_interviewer():
    # Upgrade 2: Latency telemetry P50/P95
    for llm_ms, ttfa_ms in [(400, 950), (450, 1100), (500, 1200), (900, 1600)]:
        record_turn_latency(llm_ms, ttfa_ms)
    stats = get_latency_percentiles()
    assert stats["sample_count"] >= 4
    assert stats["p50_ttfa_ms"] > 0
    assert stats["p95_ttfa_ms"] >= stats["p50_ttfa_ms"]

    # Upgrade 4: Adaptive depth updates InterviewerAgent.difficulty_level cleanly
    interviewer = InterviewerAgent(job_role="SDE Intern", difficulty_level="easy")
    engine = AdaptiveDepthEngine()
    strong = (
        "We placed Redis in front of PostgreSQL with a 60 second TTL to reduce p95 query latency, "
        "accepting a small stale-read trade-off under high write concurrency and added circuit breaker retries."
    )
    sig1 = engine.evaluate_answer("caching", strong)
    sig2 = engine.evaluate_answer("caching", strong)
    interviewer.apply_depth_signal(sig2)
    assert sig1.score == 2
    assert sig2.difficulty_tier == "L2"
    assert interviewer.difficulty_level == "medium"
    assert "Difficulty level: medium" in interviewer.get_system_prompt()


@pytest.mark.asyncio
async def test_upgrades_3_and_5_claim_audit_and_precomputed_heatmap():
    engine = create_async_engine("sqlite+aiosqlite:///:memory:", future=True)
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

    SessionLocal = async_sessionmaker(bind=engine, class_=AsyncSession, expire_on_commit=False)

    async with SessionLocal() as db:
        org = Organization(name="St. Joseph's", domain="stjosephs.ac.in")
        db.add(org)
        await db.flush()

        cohort = Cohort(org_id=org.id, name="CSE-A 2027", department="CSE")
        student = PlatformUser(org_id=org.id, email="c1@stjosephs.ac.in", name="Meera", role="candidate")
        db.add_all([cohort, student])
        await db.flush()

        await DriveRepository(db).add_cohort_member_idempotent(cohort.id, student.id)

        # Upgrade 3: Resume upload -> structured claims -> turn audit
        _, _, claims = extract_structured_claims(
            "Project: Voice API\n- Reduced latency by 45% using Redis caching and FastAPI."
        )
        await ResumeRepository(db).save_parsed_resume(
            user_id=str(student.id),
            raw_text="Reduced latency by 45% using Redis caching and FastAPI.",
            skills=["Redis", "FastAPI"],
            projects=["Voice API"],
            claims=claims,
        )

        sess_repo = SessionRepository(db)
        sess = await sess_repo.create_session(user_id=student.id, org_id=org.id)
        await sess_repo.append_turn(
            sess.id,
            0,
            "student",
            (
                "In our FastAPI backend we added a Redis read-through cache with 60s TTL invalidation "
                "to cut database query latency while accepting eventual consistency as a trade-off."
            ),
        )

        turns = [{"turn_index": t.turn_index, "speaker": t.speaker, "transcript": t.transcript} for t in await sess_repo.get_turns(sess.id)]
        items = await ResumeRepository(db).get_claim_items(str(student.id))
        audited = audit_claims_against_turns([{"claim_text": i.claim_text, "skill_tag": i.skill_tag} for i in items], turns)
        assert len(audited) == 1
        assert audited[0].status == "verified"
        assert audited[0].cited_turn_indices == [0]

        # Upgrade 5: Evaluation completion updates rollup and invalidates stale heatmap cache
        store = get_session_store()
        await store.set(f"analytics:{org.id}:heatmap", [{"stale": True}], ttl_seconds=60)

        analytics = AnalyticsService(db)
        updated = await analytics.record_evaluation_completed(
            user_id=str(student.id),
            dimension_breakdown=[
                {"name": "Core CS Fundamentals", "score": 8.5},
                {"name": "System Thinking", "score": 6.0},
            ],
        )
        assert updated == 2
        assert await store.get(f"analytics:{org.id}:heatmap") is None

        heatmap = await analytics.get_cohort_heatmap(str(org.id))
        assert len(heatmap) == 2
        assert heatmap[0]["dimension_name"] == "System Thinking"
        assert heatmap[0]["avg_score"] == 6.0

    await engine.dispose()

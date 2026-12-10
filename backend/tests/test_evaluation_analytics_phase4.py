"""Phase 4 verification tests: resume claim auditing, dynamic rubric scoring, eval queue, and institutional analytics."""

import pytest

from backend.infrastructure.queue import EvalJobQueue
from backend.services.evaluation import (
    audit_claims_against_turns,
    compute_weighted_score,
    extract_structured_claims,
    generate_interview_roadmap,
)


def test_structured_claim_extraction_no_fake_defaults():
    skills, projects, claims = extract_structured_claims("Short bio without project metrics.")
    assert skills == []
    assert claims == []

    resume = """
    Project: Campus Placement Voice Platform
    - Built FastAPI and PostgreSQL backend serving 500 concurrent voice interviews.
    - Reduced p95 latency by 40% using Redis session state caching.
    """
    skills, projects, claims = extract_structured_claims(resume)
    assert "FastAPI" in skills and "Redis" in skills and "PostgreSQL" in skills
    assert len(projects) == 1
    assert len(claims) == 2
    assert all(c["verification_status"] == "untested" for c in claims)


def test_claim_audit_verifies_depth_surface_and_unverified():
    claims = [
        {"claim_text": "Reduced p95 latency by 40% using Redis", "skill_tag": "Redis"},
        {"claim_text": "Deployed microservices on Kubernetes", "skill_tag": "Kubernetes"},
        {"claim_text": "Built GraphQL API gateway", "skill_tag": "GraphQL"},
    ]
    turns = [
        {
            "turn_index": 1,
            "speaker": "student",
            "transcript": (
                "We used Redis with a read-through cache and 60s TTL to lower database query latency; "
                "the trade-off was eventual consistency during cache invalidation."
            ),
        },
        {
            "turn_index": 3,
            "speaker": "student",
            "transcript": "Yes, I deployed it on Kubernetes.",
        },
    ]

    audited = audit_claims_against_turns(claims, turns)
    status_by_skill = {a.skill_tag: a for a in audited}

    assert status_by_skill["Redis"].status == "verified"
    assert status_by_skill["Redis"].cited_turn_indices == [1]

    assert status_by_skill["Kubernetes"].status == "surface_level"
    assert status_by_skill["Kubernetes"].cited_turn_indices == [3]

    assert status_by_skill["GraphQL"].status == "unverified"
    assert status_by_skill["GraphQL"].cited_turn_indices == []


def test_dynamic_rubric_scoring_and_voice_roadmap():
    score = compute_weighted_score([
        {"name": "Core CS", "score": 8, "max_score": 10, "weight": 0.5},
        {"name": "Communication", "score": 9, "max_score": 10, "weight": 0.5},
    ])
    assert score == 85.0

    roadmap = generate_interview_roadmap(
        weaknesses=["Needs deeper clarity on System Thinking"],
        unverified_claims=["Built GraphQL API gateway"],
    )
    assert len(roadmap) == 4
    joined = " ".join(str(item) for item in roadmap).lower()
    assert "seb" not in joined
    assert "graphql" in joined


@pytest.mark.asyncio
async def test_eval_job_queue_retries_and_completes():
    queue = EvalJobQueue()
    attempts = 0

    async def flaky_worker(job: dict):
        nonlocal attempts
        attempts += 1
        if attempts == 1:
            raise RuntimeError("transient LLM timeout")

    job_id = await queue.enqueue_evaluation("sess-99", {"user_id": "u-1"})
    assert job_id
    ok = await queue.process_one(flaky_worker, max_retries=2)
    assert ok is True
    assert attempts == 2
    assert queue.processed_count == 1

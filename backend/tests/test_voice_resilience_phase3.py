"""Phase 3 verification tests: session reconnect recovery, context window bounding, sentence TTS, adaptive depth."""

import pytest

from backend.agents.templates.interviewer_templates import INTERVIEWER_SYSTEM_PROMPT
from backend.infrastructure.cache.session_store import SessionStateStore
from backend.services.interview import (
    AdaptiveDepthEngine,
    build_bounded_context,
    split_sentences_for_tts,
)


@pytest.mark.asyncio
async def test_session_store_reconnect_delta_and_cache():
    store = SessionStateStore(ttl_seconds=60)
    sid = "sess-reconnect-1"

    await store.save_turn(sid, {"turn_index": 0, "speaker": "ai", "text": "Tell me about Redis."})
    await store.save_turn(sid, {"turn_index": 1, "speaker": "student", "text": "I cached user sessions."})
    await store.save_turn(sid, {"turn_index": 1, "speaker": "student", "text": "Duplicate ignored."})
    await store.save_turn(sid, {"turn_index": 2, "speaker": "ai", "text": "How did you handle TTL eviction?"})

    missed = await store.get_turns_since(sid, last_turn_index=0)
    assert [t["turn_index"] for t in missed] == [1, 2]
    assert missed[0]["text"] == "I cached user sessions."

    await store.save_state(sid, {"last_turn_index": 2, "difficulty_tier": "L2"})
    state = await store.get_state(sid)
    assert state == {"last_turn_index": 2, "difficulty_tier": "L2"}

    await store.set("analytics:org-1:summary", {"total": 10}, ttl_seconds=60)
    assert await store.get("analytics:org-1:summary") == {"total": 10}
    await store.invalidate_prefix("analytics:org-1:")
    assert await store.get("analytics:org-1:summary") is None


def test_bounded_context_and_sentence_splitter():
    history = [{"role": "user" if i % 2 else "assistant", "content": f"Message number {i} explaining architecture."} for i in range(12)]
    summary, recent = build_bounded_context(history, recent_limit=6, max_summary_chars=300)
    assert len(recent) == 6
    assert recent[0]["content"] == "Message number 6 explaining architecture."
    assert len(summary) <= 300
    assert "Message number 11" not in summary

    sentences = split_sentences_for_tts("Interesting choice on Redis. How did you handle cache invalidation? Did latency drop?")
    assert sentences == [
        "Interesting choice on Redis.",
        "How did you handle cache invalidation?",
        "Did latency drop?",
    ]


def test_adaptive_depth_engine_escalates_and_scaffolds():
    engine = AdaptiveDepthEngine()
    assert engine.difficulty_tier == "L1"

    weak = engine.evaluate_answer("caching", "I used Redis.")
    assert weak.score == 0
    assert weak.recommendation == "scaffold_hint"

    strong_text = (
        "We introduced a Redis read-through cache with a 60 second TTL to cut p95 latency, "
        "accepting a small trade-off on stale reads during high write concurrency and added circuit breaker timeouts."
    )
    s1 = engine.evaluate_answer("caching", strong_text)
    assert s1.score == 2
    assert engine.difficulty_tier == "L1"

    s2 = engine.evaluate_answer("caching", strong_text)
    assert s2.score == 2
    assert engine.difficulty_tier == "L2"


def test_interviewer_probing_prompt_untouched():
    assert "Evaluate the technical accuracy of what the candidate just said" in INTERVIEWER_SYSTEM_PROMPT
    assert "Ask ONE clear follow-up or next question" in INTERVIEWER_SYSTEM_PROMPT

"""Sliding chat summary & sentence splitter for low-latency TTS."""

import re
from typing import Any


def build_bounded_context(
    history: list[dict[str, Any]],
    recent_limit: int = 6,
    max_summary_chars: int = 800,
) -> tuple[str, list[dict[str, Any]]]:
    """
    Keep only the last `recent_limit` messages verbatim and compress earlier turns
    into a compact bullet summary so long interviews stay fast and cheap.
    """
    if len(history) <= recent_limit:
        return "", list(history)

    older = history[:-recent_limit]
    recent = list(history[-recent_limit:])

    bullets: list[str] = []
    for msg in older:
        role = "Student" if msg.get("role") == "user" else "Interviewer"
        text = str(msg.get("content", "")).strip().replace("\n", " ")
        if not text:
            continue
        snippet = text[:110] + ("..." if len(text) > 110 else "")
        bullets.append(f"- {role}: {snippet}")

    summary = "\n".join(bullets)
    if len(summary) > max_summary_chars:
        summary = summary[-max_summary_chars:]
        first_nl = summary.find("\n")
        if first_nl != -1:
            summary = summary[first_nl + 1 :]
    return summary, recent


def split_sentences_for_tts(text: str) -> list[str]:
    """
    Split an AI reply into natural spoken chunks so Deepgram TTS can synthesize
    sentence #1 immediately while remaining sentences queue cleanly.
    """
    cleaned = text.strip()
    if not cleaned:
        return []
    parts = [p.strip() for p in re.split(r"(?<=[.!?])\s+", cleaned) if p.strip()]
    return parts or [cleaned]

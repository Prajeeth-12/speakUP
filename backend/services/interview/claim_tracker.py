"""Live 6-state claim tracking and structured interview memory surviving history truncation."""

from __future__ import annotations

import re
from dataclasses import dataclass, field
from typing import Any

from backend.domain.enums import ClaimStatus

_CONTRADICTION_MARKERS = (
    "actually i didn't",
    "actually i did not",
    "i never used",
    "never actually used",
    "wasn't me",
    "someone else built",
    "teammate built",
    "didn't implement",
    "did not implement",
    "only read about",
    "haven't used it",
)


@dataclass
class TrackedClaim:
    claim_id: str
    claim_text: str
    project_id: str | None = None
    technologies: list[str] = field(default_factory=list)
    verification_questions: list[str] = field(default_factory=list)
    status: str = ClaimStatus.UNTESTED.value
    covered_turn_ids: list[int] = field(default_factory=list)
    evidence: str = ""
    confidence: float = 0.0

    def to_dict(self) -> dict[str, Any]:
        return {
            "claim_id": self.claim_id,
            "claim_text": self.claim_text,
            "project_id": self.project_id,
            "technologies": list(self.technologies),
            "status": self.status,
            "covered_turn_ids": list(self.covered_turn_ids),
            "evidence": self.evidence,
            "confidence": round(self.confidence, 2),
        }


class ClaimTracker:
    """
    Maintains the 6-state verification machine for resume claims alongside
    structured interview_memory that survives bounded-window truncation.
    """

    def __init__(
        self,
        claims: list[dict[str, Any]] | None = None,
        initial_difficulty_tier: int = 2,
    ) -> None:
        self.claims: list[TrackedClaim] = []
        for idx, c in enumerate(claims or [], start=1):
            cid = str(c.get("id") or f"claim_{idx:03d}")
            techs = list(c.get("technologies") or [])
            if not techs and c.get("skill_tag") and c["skill_tag"] != "general":
                techs = [str(c["skill_tag"])]
            self.claims.append(
                TrackedClaim(
                    claim_id=cid,
                    claim_text=str(c.get("claim_text", "")).strip(),
                    project_id=c.get("project_id"),
                    technologies=techs,
                    verification_questions=list(c.get("verification_questions") or []),
                )
            )

        self.interview_memory: dict[str, Any] = {
            "topics_discussed": [],
            "claims_verified": [],
            "claims_remaining": [c.claim_id for c in self.claims],
            "candidate_strengths": [],
            "candidate_weaknesses": [],
            "pending_followups": [],
            "current_topic": None,
            "difficulty_tier": initial_difficulty_tier,
        }

    def _matches_claim(self, claim: TrackedClaim, text_lower: str) -> bool:
        for tech in claim.technologies:
            if re.search(rf"(?<!\w){re.escape(tech.lower())}(?!\w)", text_lower):
                return True
        tokens = [
            w for w in re.findall(r"[a-z0-9+#.]{4,}", claim.claim_text.lower())
            if w not in {"built", "using", "with", "that", "from", "system", "project", "service"}
        ]
        return sum(1 for tok in tokens if tok in text_lower) >= 2

    def next_target_claim(self) -> TrackedClaim | None:
        """Pick highest-priority unfinished claim: surface_level -> introduced -> untested."""
        priority = [
            ClaimStatus.SURFACE_LEVEL.value,
            ClaimStatus.INTRODUCED.value,
            ClaimStatus.UNTESTED.value,
        ]
        for st in priority:
            for c in self.claims:
                if c.status == st:
                    return c
        return None

    def record_question_asked(self, question_text: str, turn_id: int | None = None) -> None:
        low = (question_text or "").lower()
        for c in self.claims:
            if c.status == ClaimStatus.UNTESTED.value and self._matches_claim(c, low):
                c.status = ClaimStatus.INTRODUCED.value
                c.confidence = max(c.confidence, 0.25)
                if turn_id is not None and turn_id not in c.covered_turn_ids:
                    c.covered_turn_ids.append(turn_id)
                self._set_current_topic(c.technologies[0] if c.technologies else c.claim_id)

    def mark_skipped(self, claim_id: str) -> None:
        for c in self.claims:
            if c.claim_id == claim_id and c.status in (ClaimStatus.UNTESTED.value, ClaimStatus.INTRODUCED.value):
                c.status = ClaimStatus.SKIPPED.value
                self._refresh_memory_lists()

    def update_turn(
        self,
        answer_text: str,
        *,
        turn_id: int,
        signal_score: int,
        difficulty_tier_str: str = "L1",
        topics: list[str] | None = None,
    ) -> dict[str, Any]:
        """Incrementally update claim statuses and structured interview_memory from one turn."""
        low = (answer_text or "").strip().lower()
        tier_num = {"L1": 1, "L2": 2, "L3": 3}.get(difficulty_tier_str, self.interview_memory["difficulty_tier"])
        self.interview_memory["difficulty_tier"] = tier_num

        for t in topics or []:
            if t not in self.interview_memory["topics_discussed"]:
                self.interview_memory["topics_discussed"].append(t)
            self._set_current_topic(t)

        has_contradiction = any(marker in low for marker in _CONTRADICTION_MARKERS)

        # Match claims discussed in this turn (or active surface/introduced claim if no explicit keyword match)
        matched = [c for c in self.claims if self._matches_claim(c, low)]
        if not matched:
            active = next(
                (c for c in self.claims if c.status in (ClaimStatus.INTRODUCED.value, ClaimStatus.SURFACE_LEVEL.value)),
                None,
            )
            if active and len(low.split()) >= 6:
                matched = [active]

        for c in matched:
            if turn_id not in c.covered_turn_ids:
                c.covered_turn_ids.append(turn_id)
            snippet = (answer_text or "").strip()[:180]
            if snippet:
                c.evidence = snippet

            if has_contradiction:
                c.status = ClaimStatus.CHALLENGED.value
                c.confidence = 0.80
                note = f"Contradicted or disclaimed {c.claim_id} ({c.technologies[0] if c.technologies else 'claim'})"
                if note not in self.interview_memory["candidate_weaknesses"]:
                    self.interview_memory["candidate_weaknesses"].append(note)
            elif signal_score >= 2:
                c.status = ClaimStatus.VERIFIED.value
                c.confidence = 0.88
                strength = f"Verified {c.technologies[0] if c.technologies else c.claim_id} with concrete depth"
                if strength not in self.interview_memory["candidate_strengths"]:
                    self.interview_memory["candidate_strengths"].append(strength)
            elif signal_score == 1:
                if c.status != ClaimStatus.VERIFIED.value:
                    c.status = ClaimStatus.SURFACE_LEVEL.value
                    c.confidence = max(c.confidence, 0.58)
                    fq = c.verification_questions[0] if c.verification_questions else f"Probe failure modes on {c.claim_text[:70]}"
                    if fq not in self.interview_memory["pending_followups"]:
                        self.interview_memory["pending_followups"].append(fq)
            else:
                if c.status == ClaimStatus.UNTESTED.value:
                    c.status = ClaimStatus.INTRODUCED.value
                    c.confidence = max(c.confidence, 0.35)
                elif c.status == ClaimStatus.INTRODUCED.value:
                    c.status = ClaimStatus.SURFACE_LEVEL.value
                    c.confidence = max(c.confidence, 0.45)
                weak = f"Shallow answer on {c.technologies[0] if c.technologies else c.claim_id}"
                if weak not in self.interview_memory["candidate_weaknesses"]:
                    self.interview_memory["candidate_weaknesses"].append(weak)

        if matched:
            first_c = matched[0]
            self._set_current_topic(first_c.technologies[0] if first_c.technologies else first_c.claim_id)

        self._refresh_memory_lists()
        return self.interview_memory

    def _set_current_topic(self, topic: str | None) -> None:
        if topic:
            self.interview_memory["current_topic"] = topic
            if topic not in self.interview_memory["topics_discussed"]:
                self.interview_memory["topics_discussed"].append(topic)

    def _refresh_memory_lists(self) -> None:
        verified = [c.claim_id for c in self.claims if c.status == ClaimStatus.VERIFIED.value]
        remaining = [
            c.claim_id
            for c in self.claims
            if c.status in (ClaimStatus.UNTESTED.value, ClaimStatus.INTRODUCED.value, ClaimStatus.SURFACE_LEVEL.value)
        ]
        self.interview_memory["claims_verified"] = verified
        self.interview_memory["claims_remaining"] = remaining
        # Prune pending follow-ups for claims already verified or challenged
        done_ids = {
            c.claim_id
            for c in self.claims
            if c.status in (ClaimStatus.VERIFIED.value, ClaimStatus.CHALLENGED.value, ClaimStatus.SKIPPED.value)
        }
        if done_ids and len(self.interview_memory["pending_followups"]) > 4:
            self.interview_memory["pending_followups"] = self.interview_memory["pending_followups"][-4:]

    def format_prompt_state(self) -> str:
        mem = self.interview_memory
        lines = [
            f"- Structured memory current topic: {mem.get('current_topic') or 'general'} (tier {mem.get('difficulty_tier')})",
            f"- Topics discussed: {', '.join(mem['topics_discussed'][-6:]) or 'none yet'}",
            f"- Claims verified: {', '.join(mem['claims_verified']) or 'none yet'}",
            f"- Claims remaining to verify: {', '.join(mem['claims_remaining'][:5]) or 'none'}",
        ]
        if mem["pending_followups"]:
            lines.append(f"- Pending follow-up target: {mem['pending_followups'][-1][:140]}")
        if mem["candidate_weaknesses"]:
            lines.append(f"- Noted gaps: {'; '.join(mem['candidate_weaknesses'][-2:])[:160]}")
        return "\n".join(lines)

    def to_dict(self) -> dict[str, Any]:
        return {
            "interview_memory": dict(self.interview_memory),
            "claims": [c.to_dict() for c in self.claims],
        }

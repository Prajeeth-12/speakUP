"""Adaptive follow-up depth tracker built cleanly around FollowUpLadder."""

from dataclasses import dataclass
from typing import Any

from backend.agents.follow_up import FollowUpLadder

_STRONG_SIGNALS = (
    "trade-off", "tradeoff", "latency", "throughput", "index", "cache",
    "lock", "concurrency", "retry", "idempotent", "timeout", "replica",
    "o(n", "o(log", "memory", "bottleneck", "consistency", "partition",
)


@dataclass
class TurnDepthSignal:
    score: int              # 0 = vague, 1 = moderate, 2 = solid trade-offs
    ladder_level: str       # surface | push | floor
    difficulty_tier: str    # L1 | L2 | L3
    recommendation: str     # probe_deeper | scaffold_hint | move_next
    action: str = "move_next"
    tier_number: int = 1
    reason: str = ""
    focus: str = "general"

    def to_directive_dict(self) -> dict[str, Any]:
        return {
            "action": self.action,
            "difficulty_tier": self.tier_number,
            "reason": self.reason,
            "focus": self.focus,
        }


class AdaptiveDepthEngine:
    """
    Deterministic interview strategy engine: decides difficulty tier and next action
    without handing strategy control over to the LLM.
    - Two solid answers (score == 2) in a row escalate from L1 -> L2 -> L3.
    - Weak answers (score == 0) scaffold with a hint before moving on at floor.
    """

    def __init__(self) -> None:
        self.ladder = FollowUpLadder()
        self.difficulty_tier = "L1"
        self._solid_streak = 0

    def evaluate_answer(
        self,
        competency: str,
        answer_text: str,
        *,
        focus_claim: str | None = None,
    ) -> TurnDepthSignal:
        text = (answer_text or "").strip().lower()
        word_count = len(text.split())
        has_concrete_terms = any(k in text for k in _STRONG_SIGNALS)

        if word_count < 12:
            score = 0
            self._solid_streak = 0
        elif word_count >= 25 and has_concrete_terms:
            score = 2
            self._solid_streak += 1
        else:
            score = 1
            self._solid_streak = 0

        if self._solid_streak >= 2:
            if self.difficulty_tier == "L1":
                self.difficulty_tier = "L2"
            elif self.difficulty_tier == "L2":
                self.difficulty_tier = "L3"
            self._solid_streak = 0

        focus_target = focus_claim or competency or "architecture"
        level = self.ladder.get_level(competency)
        if score == 2 and not self.ladder.is_at_floor(competency):
            self.ladder.advance(competency)
            recommendation = "probe_deeper"
            reason = f"Candidate provided concrete metrics/trade-offs; escalate probing on {focus_target}."
        elif score == 0 and not self.ladder.is_at_floor(competency):
            self.ladder.advance(competency)
            recommendation = "scaffold_hint"
            reason = f"Candidate answer on {focus_target} was brief or surface-level; offer one concrete angle and probe."
        elif score == 1:
            recommendation = "probe_deeper" if not self.ladder.is_at_floor(competency) else "move_next"
            reason = (
                f"Candidate explained the basics of {focus_target} but omitted edge cases, concurrency, or trade-offs."
                if recommendation == "probe_deeper"
                else f"Floor depth reached for {focus_target}; transition cleanly to the next priority claim."
            )
        else:
            recommendation = "move_next"
            reason = f"Floor depth reached for {focus_target}; transition cleanly to the next uncovered area."

        tier_num = {"L1": 1, "L2": 2, "L3": 3}.get(self.difficulty_tier, 1)

        return TurnDepthSignal(
            score=score,
            ladder_level=level,
            difficulty_tier=self.difficulty_tier,
            recommendation=recommendation,
            action=recommendation,
            tier_number=tier_num,
            reason=reason,
            focus=focus_target,
        )

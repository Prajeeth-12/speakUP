"""Adaptive follow-up depth tracker built cleanly around FollowUpLadder."""

from dataclasses import dataclass

from backend.agents.follow_up import FollowUpLadder

_STRONG_SIGNALS = (
    "trade-off", "tradeoff", "latency", "throughput", "index", "cache",
    "lock", "concurrency", "retry", "idempotent", "timeout", "replica",
    "o(n", "o(log", "memory", "bottleneck",
)


@dataclass
class TurnDepthSignal:
    score: int              # 0 = vague, 1 = moderate, 2 = solid trade-offs
    ladder_level: str       # surface | push | floor
    difficulty_tier: str    # L1 | L2 | L3
    recommendation: str     # probe_deeper | scaffold_hint | move_next


class AdaptiveDepthEngine:
    """
    Adjusts follow-up difficulty step-by-step based on recent student answer depth:
    - Two solid answers (score == 2) in a row escalate from L1 -> L2 -> L3.
    - Weak answers (score == 0) scaffold with a hint before moving on at floor.
    """

    def __init__(self) -> None:
        self.ladder = FollowUpLadder()
        self.difficulty_tier = "L1"
        self._solid_streak = 0

    def evaluate_answer(self, competency: str, answer_text: str) -> TurnDepthSignal:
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

        level = self.ladder.get_level(competency)
        if score == 2 and not self.ladder.is_at_floor(competency):
            self.ladder.advance(competency)
            recommendation = "probe_deeper"
        elif score == 0 and not self.ladder.is_at_floor(competency):
            self.ladder.advance(competency)
            recommendation = "scaffold_hint"
        else:
            recommendation = "move_next"

        return TurnDepthSignal(
            score=score,
            ladder_level=level,
            difficulty_tier=self.difficulty_tier,
            recommendation=recommendation,
        )

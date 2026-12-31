"""
InterviewerAgent — Application-level interview controller.

Zero LLM calls. Responsible for:
- Building the system prompt / interview context for Nova Sonic
- Maintaining InterviewState (phases, covered topics, question count)
- Time management and interview pacing
- Determining when the interview should end
- Recording completed turns from Nova Sonic
"""

import logging
from typing import Any

from backend.agents.config_models import InterviewStyle
from backend.agents.constants import (
    DEFAULT_COMPANY_NAME,
    DEFAULT_JOB_ROLE,
    DEFAULT_VALUE_NOT_PROVIDED,
    ESTIMATED_TIME_PER_QUESTION,
    MINIMUM_QUESTION_COUNT,
)
from backend.agents.interview_state import InterviewPhase, InterviewState
from backend.agents.templates.interviewer_templates import (
    INTERVIEWER_SYSTEM_PROMPT,
    INTRODUCTION_TEMPLATES,
)
from backend.utils.common import safe_get_or_default
from backend.utils.event_bus import Event, EventBus, EventType
from backend.utils.time_manager import InterviewTimeManager, TimeContext, TimePhase
from backend.services.interview.claim_tracker import ClaimTracker
from backend.services.resume_intelligence import (
    build_candidate_jd_brief,
    extract_candidate_intelligence,
    wrap_untrusted_text,
)


class InterviewerAgent:
    """
    Application-level interview controller. Does NOT call any LLM.

    Nova Sonic is the conversational model. This agent provides:
    - System prompt with full interview context for Nova Sonic
    - Interview state tracking (phase, topics, turn count, time)
    - Rules for when the interview should end
    """

    def __init__(
        self,
        event_bus: EventBus | None = None,
        logger: logging.Logger | None = None,
        interview_style: InterviewStyle = InterviewStyle.CASUAL,
        job_role: str = "",
        job_description: str = "",
        resume_content: str = "",
        difficulty_level: str = "medium",
        question_count: int | None = None,
        company_name: str | None = None,
        interview_duration_minutes: int | None = None,
        use_time_based_interview: bool = False
    ):
        self.event_bus = event_bus or EventBus()
        self.logger = logger or logging.getLogger(self.__class__.__name__)

        self.interview_style = interview_style
        self.job_role = job_role
        self.job_description = job_description
        self.resume_content = resume_content
        self.difficulty_level = difficulty_level
        self.question_count = question_count or 15
        self.company_name = company_name

        self.interview_duration_minutes = interview_duration_minutes
        self.use_time_based_interview = use_time_based_interview
        self.time_manager: InterviewTimeManager | None = None

        if self.use_time_based_interview and self.interview_duration_minutes:
            self.time_manager = InterviewTimeManager(self.interview_duration_minutes)
            self._setup_time_callbacks()

        self.state = InterviewState()
        self.current_depth_hint: str = "probe_deeper"
        self.latest_directive: dict[str, Any] | None = None
        self.candidate_profile = None
        self.candidate_brief: str = ""
        self.claim_tracker = ClaimTracker(claims=[], initial_difficulty_tier=2)
        self._recent_question_tokens: list[set[str]] = []
        self.consecutive_repeat_count: int = 0
        self.skipped_question_topics: list[str] = []
        self._pillar_counts: dict[str, int] = {
            "Resume Deep-Dive": 0,
            "DSA & Problem Solving": 0,
            "LLD & Systems": 0,
            "Behavioral & LP": 0,
        }
        self._init_candidate_intelligence()

        self.event_bus.subscribe(EventType.SESSION_START, self._handle_session_start)
        self.event_bus.subscribe(EventType.SESSION_END, self._handle_session_end)
        self.event_bus.subscribe(EventType.SESSION_RESET, self._handle_session_reset)

    def _init_candidate_intelligence(self) -> None:
        """Build structured resume intelligence, compact JD brief, and live claim tracker."""
        tier_num = {"easy": 1, "medium": 2, "hard": 3}.get(str(self.difficulty_level).lower(), 2)
        if self.resume_content and self.resume_content.strip():
            self.candidate_profile = extract_candidate_intelligence(self.resume_content)
            self.candidate_brief = build_candidate_jd_brief(
                self.candidate_profile,
                job_role=self.job_role,
                job_description=self.job_description or "",
            )
            self.claim_tracker = ClaimTracker(
                claims=self.candidate_profile.legacy_claim_dicts(),
                initial_difficulty_tier=tier_num,
            )
        else:
            self.candidate_profile = None
            self.candidate_brief = (
                build_candidate_jd_brief(None, job_role=self.job_role, job_description=self.job_description or "")
                if (self.job_description and self.job_description.strip())
                else ""
            )
            self.claim_tracker = ClaimTracker(claims=[], initial_difficulty_tier=tier_num)

    def sync_prior_claim_statuses(self, status_by_text: dict[str, str]) -> None:
        """Apply persisted claim verification statuses from previous sessions so untested/surface-level claims go first."""
        if not status_by_text:
            return
        for c in self.claim_tracker.claims:
            prior = status_by_text.get(c.claim_text.strip())
            if prior in ("verified", "surface_level", "challenged", "untested", "skipped"):
                c.status = prior
        self.claim_tracker._refresh_memory()

    @staticmethod
    def _question_tokens(text: str) -> set[str]:
        import re
        stop = {
            "the", "and", "for", "with", "that", "this", "from", "your", "you", "how",
            "what", "could", "would", "can", "about", "into", "when", "where", "which",
            "mentioned", "noted", "said", "explained", "described", "walk", "through",
            "state", "give", "using", "used", "find", "given",
        }
        # Focus on the actual question sentence(s) rather than the acknowledgment prefix
        parts = [p.strip() for p in re.split(r"(?<=[.!?])\s+", (text or "").strip()) if p.strip()]
        q_part = " ".join(p for p in parts if "?" in p) or (parts[-1] if parts else "")
        return {w for w in re.findall(r"[a-z0-9]{3,}", q_part.lower()) if w not in stop}

    def is_repeated_question(self, text: str) -> bool:
        """Return True if text asks substantially the same question as one of the last 2 AI turns."""
        tokens = self._question_tokens(text)
        if len(tokens) < 3 or not self._recent_question_tokens:
            return False
        for prev in self._recent_question_tokens[-2:]:
            if not prev:
                continue
            overlap = len(tokens & prev) / max(1, min(len(tokens), len(prev)))
            if overlap >= 0.55:
                return True
        return False

    def _classify_pillar(self, text: str) -> str:
        low = (text or "").lower()
        if any(k in low for k in ("algorithm", "subarray", "hash map", "hash-map", "tree", "graph", "array", "complexity", "big o", "o(n)", "dynamic programming", "heap", "sliding window")):
            return "DSA & Problem Solving"
        if any(k in low for k in ("leadership", "conflict", "teammate", "deadline", "ownership", "mistake", "star", "tell me about a time", "disagree")):
            return "Behavioral & LP"
        if any(k in low for k in ("solid", "low-level", "lld", "schema", "scalab", "architecture", "system design", "concurrency", "race condition", "pool", "queue", "cache", "index", "websocket")):
            return "LLD & Systems"
        return "Resume Deep-Dive"

    def next_recommended_pillar(self) -> str:
        """Pick the next rubric pillar based on elapsed interview progress (35/30/20/15 budget)."""
        progress = 0.0
        if self.time_manager and self.time_manager.is_active:
            progress = self.time_manager.get_time_context().progress_percentage
        else:
            progress = min(100.0, (self.state.asked_question_count / max(1, self.question_count)) * 100.0)

        if progress < 35:
            ordered = ["Resume Deep-Dive", "LLD & Systems", "DSA & Problem Solving", "Behavioral & LP"]
        elif progress < 65:
            ordered = ["DSA & Problem Solving", "LLD & Systems", "Resume Deep-Dive", "Behavioral & LP"]
        elif progress < 85:
            ordered = ["LLD & Systems", "Behavioral & LP", "DSA & Problem Solving", "Resume Deep-Dive"]
        else:
            ordered = ["Behavioral & LP", "LLD & Systems", "Resume Deep-Dive", "DSA & Problem Solving"]

        # Prefer the first pillar with the fewest turns so coverage stays balanced
        return min(ordered, key=lambda p: (self._pillar_counts.get(p, 0), ordered.index(p)))

    def apply_depth_signal(
        self,
        signal,
        *,
        transcript_text: str = "",
        turn_id: int | None = None,
    ) -> None:
        """Update deterministic difficulty, directive, and live claim memory from AdaptiveDepthEngine."""
        tier_map = {"L1": "easy", "L2": "medium", "L3": "hard"}
        tier = getattr(signal, "difficulty_tier", None)
        if tier in tier_map:
            self.difficulty_level = tier_map[tier]
        hint = getattr(signal, "recommendation", None)
        if hint:
            self.current_depth_hint = hint
        if hasattr(signal, "to_directive_dict"):
            self.latest_directive = signal.to_directive_dict()
        if transcript_text and turn_id is not None:
            topics = self._extract_topics_from_text(transcript_text)
            self.claim_tracker.update_turn(
                transcript_text,
                turn_id=turn_id,
                signal_score=int(getattr(signal, "score", 1)),
                difficulty_tier_str=str(tier or "L1"),
                topics=topics,
            )

    # ------------------------------------------------------------------
    # System prompt — this is what Nova Sonic receives as its instructions
    # ------------------------------------------------------------------

    def get_system_prompt(self) -> str:
        """Build the full system prompt for Nova Sonic."""
        time_context = ""
        if self.use_time_based_interview and self.time_manager:
            time_info = self.time_manager.get_time_based_prompt_context()
            time_context = f"""
TIME AWARENESS:
- Interview Duration: {self.interview_duration_minutes} minutes
- Current Phase: {time_info['current_time_phase']}
- Progress: {time_info['time_progress_percentage']}%
- Time Pressure: {time_info['time_pressure']}
"""

        safe_jd = (
            wrap_untrusted_text("job_description", self.job_description)
            if self.job_description and str(self.job_description).strip()
            else DEFAULT_VALUE_NOT_PROVIDED
        )
        safe_resume = self.candidate_brief or safe_get_or_default(self.resume_content, DEFAULT_VALUE_NOT_PROVIDED)

        base_prompt = INTERVIEWER_SYSTEM_PROMPT.format(
            job_role=safe_get_or_default(self.job_role, DEFAULT_JOB_ROLE),
            interview_style=self.interview_style.value,
            resume_content=safe_resume,
            job_description=safe_jd,
            target_question_count=self.question_count
        )

        covered = self.state.get_covered_topics_str()
        directive_line = ""
        if self.latest_directive:
            d = self.latest_directive
            directive_line = (
                f"\n- Adaptive directive (MUST follow): action={d.get('action')} | "
                f"tier={d.get('difficulty_tier')} | focus={d.get('focus')} | reason={d.get('reason')}"
            )
        memory_block = self.claim_tracker.format_prompt_state()
        next_pillar = self.next_recommended_pillar()
        pillar_summary = ", ".join(f"{k}: {v}" for k, v in self._pillar_counts.items())
        retry_guard = ""
        if self.consecutive_repeat_count >= 2:
            retry_guard = (
                f"\n- CRITICAL ANTI-REPETITION RULE: You have already asked the previous question twice and the candidate did not answer it directly. "
                f"DO NOT ask or rephrase that question again. Briefly acknowledge and IMMEDIATELY pivot to a fresh question in the '{next_pillar}' pillar."
            )
        elif self.consecutive_repeat_count == 1:
            retry_guard = (
                "\n- Retry budget: You have 1 retry remaining on the current question. If the candidate still sidesteps, move on next turn."
            )
        closing_guard = (
            "\n- CLOSING RULE: The interview is NOT over yet. Do NOT say 'Thank you for your time', "
            "'That covers what I wanted to discuss', or conclude the interview. Ask the next substantive question."
            if not self.should_end_interview()
            else "\n- CLOSING RULE: Time/question budget is complete. Deliver a brief, natural closing statement."
        )
        state_context = f"""
CURRENT INTERVIEW STATE:
- Questions asked so far: {self.state.asked_question_count}
- Topics/skills already covered: {covered}
- Rubric pillar coverage (target 35% Resume / 30% DSA / 20% LLD / 15% Behavioral): {pillar_summary}
- Recommended next pillar: {next_pillar}
- Interview phase: {self.state.phase.value}
- Difficulty level: {self.difficulty_level}{directive_line}{retry_guard}{closing_guard}
{memory_block}
"""

        return base_prompt + time_context + state_context

    # ------------------------------------------------------------------
    # Introduction — template-based, no LLM
    # ------------------------------------------------------------------

    def create_introduction(self) -> str:
        """Create the introduction text for the interview."""
        style_key = self.interview_style.value.lower()
        template = INTRODUCTION_TEMPLATES.get(style_key, INTRODUCTION_TEMPLATES["formal"])

        if self.use_time_based_interview and self.interview_duration_minutes:
            duration = f"around {self.interview_duration_minutes} minutes"
            if self.time_manager and not self.time_manager.is_active:
                self.time_manager.start_interview()
                self.logger.info("Started interview timer")
        else:
            duration = f"around {self.question_count * ESTIMATED_TIME_PER_QUESTION} minutes"

        return template.format(
            job_role=safe_get_or_default(self.job_role, DEFAULT_JOB_ROLE),
            interview_duration=duration,
            company_name=safe_get_or_default(self.company_name, DEFAULT_COMPANY_NAME)
        )

    # ------------------------------------------------------------------
    # Turn recording — called when Nova Sonic emits a final transcript
    # ------------------------------------------------------------------

    def record_turn(self, role: str, text: str) -> None:
        """
        Record a completed turn from Nova Sonic.

        Args:
            role: "user" (candidate) or "assistant" (interviewer/Nova)
            text: the final transcript text
        """
        if self.state.phase == InterviewPhase.COMPLETED:
            return

        if self.state.phase == InterviewPhase.INITIALIZING:
            self.state.phase = InterviewPhase.INTRODUCING

        if self.state.phase == InterviewPhase.INTRODUCING:
            if role == "assistant":
                self.state.phase = InterviewPhase.QUESTIONING

        if role == "assistant":
            if self.is_repeated_question(text):
                self.consecutive_repeat_count += 1
            else:
                self.consecutive_repeat_count = 0
                pillar = self._classify_pillar(text)
                self._pillar_counts[pillar] = self._pillar_counts.get(pillar, 0) + 1
            q_toks = self._question_tokens(text)
            if q_toks:
                self._recent_question_tokens.append(q_toks)
                if len(self._recent_question_tokens) > 6:
                    self._recent_question_tokens = self._recent_question_tokens[-6:]
            self.state.ask_question(text)
            self.claim_tracker.record_question_asked(text, turn_id=self.state.asked_question_count)
        elif role == "user":
            topics = self._extract_topics_from_text(text)
            if topics:
                self.state.add_covered_topics(topics)

    def _extract_topics_from_text(self, text: str) -> list[str]:
        """
        Simple keyword extraction from candidate answer for topic tracking.
        No LLM — uses basic heuristic matching against known domain terms.
        """
        if not text or len(text) < 20:
            return []

        known_domains = [
            "python", "java", "javascript", "react", "angular", "vue",
            "node", "fastapi", "django", "flask", "spring",
            "aws", "azure", "gcp", "docker", "kubernetes",
            "sql", "postgresql", "mongodb", "redis",
            "machine learning", "deep learning", "data science",
            "microservices", "rest api", "graphql", "websocket",
            "agile", "scrum", "ci/cd", "devops", "git",
            "system design", "algorithms", "data structures",
            "testing", "tdd", "performance", "security",
            "leadership", "teamwork", "communication", "project management",
        ]
        text_lower = text.lower()
        return [topic for topic in known_domains if topic in text_lower]

    # ------------------------------------------------------------------
    # Interview lifecycle queries
    # ------------------------------------------------------------------

    def should_end_interview(self) -> bool:
        """Determine whether the interview should end based on time or question limits."""
        if self.state.phase == InterviewPhase.COMPLETED:
            return True

        if self.use_time_based_interview and self.time_manager:
            time_context = self.time_manager.get_time_context()
            if time_context.remaining_minutes <= 0:
                return True
            if (time_context.current_phase == TimePhase.CLOSING
                    and self.state.asked_question_count >= MINIMUM_QUESTION_COUNT):
                return True
        else:
            if self.state.asked_question_count >= self.question_count:
                return True

        return False

    def mark_completed(self) -> None:
        """Mark the interview as completed."""
        self.state.phase = InterviewPhase.COMPLETED
        if self.time_manager and self.time_manager.is_active:
            self.time_manager.stop_interview()
            self.logger.info("Interview timer stopped")

    def get_state_summary(self) -> dict[str, Any]:
        """Return a summary of current interview state for diagnostics."""
        result = {
            "phase": self.state.phase.value,
            "asked_question_count": self.state.asked_question_count,
            "covered_topics": self.state.areas_covered,
            "should_end": self.should_end_interview(),
            "interview_memory": dict(self.claim_tracker.interview_memory),
        }
        if self.time_manager and self.time_manager.is_active:
            tc = self.time_manager.get_time_context()
            result["remaining_minutes"] = round(tc.remaining_minutes, 1)
            result["progress_pct"] = round(tc.progress_percentage, 1)
        return result

    # ------------------------------------------------------------------
    # Configuration update from session events
    # ------------------------------------------------------------------

    def update_config(self, config: dict[str, Any]) -> None:
        """Update agent configuration from a config dict."""
        if not isinstance(config, dict):
            return

        self.job_role = config.get("job_role", self.job_role)
        self.job_description = config.get("job_description", self.job_description)
        self.resume_content = config.get("resume_content", self.resume_content)
        self.difficulty_level = config.get("difficulty", self.difficulty_level)
        self.company_name = config.get("company_name", self.company_name)
        self.use_time_based_interview = config.get("use_time_based_interview", self.use_time_based_interview)
        self.interview_duration_minutes = config.get("interview_duration_minutes", self.interview_duration_minutes)

        if not self.use_time_based_interview:
            self.question_count = config.get("target_question_count", self.question_count)

        if self.use_time_based_interview and self.interview_duration_minutes and not self.time_manager:
            self.time_manager = InterviewTimeManager(self.interview_duration_minutes)
            self._setup_time_callbacks()
            self.logger.info(f"Initialized time manager for {self.interview_duration_minutes} minutes")

        style_value = config.get("style")
        if style_value:
            if isinstance(style_value, str):
                try:
                    self.interview_style = InterviewStyle(style_value)
                except ValueError:
                    self.logger.warning(f"Invalid interview style: {style_value}")
            elif hasattr(style_value, 'value'):
                self.interview_style = style_value

        self.logger.info(
            f"Config updated: job_role={self.job_role}, style={self.interview_style.value}, "
            f"time_based={self.use_time_based_interview}"
        )
        self._init_candidate_intelligence()

    # ------------------------------------------------------------------
    # Event handlers
    # ------------------------------------------------------------------

    def _handle_session_start(self, event: Event) -> None:
        self.state.reset()
        config = event.data.get("config", {})
        self.update_config(config)

    def _handle_session_end(self, event: Event) -> None:
        self.mark_completed()

    def _handle_session_reset(self, event: Event) -> None:
        self.state.reset()
        config = event.data.get("config", {})
        self.update_config(config)

    # ------------------------------------------------------------------
    # Time callbacks
    # ------------------------------------------------------------------

    def _setup_time_callbacks(self) -> None:
        if not self.time_manager:
            return

        def on_phase_change(tc: TimeContext):
            self.logger.info(f"Interview phase changed to: {tc.current_phase.value}")

        def on_time_warning(tc: TimeContext):
            self.logger.warning(f"Time warning: {tc.remaining_minutes:.1f} minutes remaining")

        def on_halfway_point(tc: TimeContext):
            self.logger.info("Interview halfway point reached")

        def on_final_warning(tc: TimeContext):
            self.logger.warning("Final time warning: interview should be concluding soon")

        self.time_manager.register_callback("phase_change", on_phase_change)
        self.time_manager.register_callback("time_warning", on_time_warning)
        self.time_manager.register_callback("halfway_point", on_halfway_point)
        self.time_manager.register_callback("final_warning", on_final_warning)

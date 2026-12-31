"""
Session Manager for coordinating agents.
"""

import asyncio
import logging
import uuid
from datetime import datetime
from typing import Any

from backend.agents.agentic_coach import AgenticCoachAgent
from backend.agents.interviewer import InterviewerAgent

# V3: session guard (hard time + turn limits)
try:
    from backend.agents.session_guard import SessionGuard as _SessionGuard
    _GUARD_AVAILABLE = True
except ImportError:
    _GUARD_AVAILABLE = False
from backend.agents.config_models import SessionConfig
from backend.services import get_search_service
from backend.services.llm_service import LLMService
from backend.utils.event_bus import Event, EventBus, EventType


class AgentSessionManager:
    """
    Manages the flow of an interview preparation session.
    Routes messages between user and agents, maintains conversation history.

    The InterviewerAgent is a zero-LLM controller that provides system prompt,
    tracks interview state, and determines when the interview should end.
    Nova Sonic is the conversational model — this orchestrator does NOT call
    any LLM for interviewer responses.
    """

    def __init__(self, llm_service: LLMService, event_bus: EventBus, logger: logging.Logger,
                 session_config: SessionConfig, session_id: str | None = None):
        self.llm_service = llm_service
        self.event_bus = event_bus
        self.logger = logger
        self.session_config = session_config
        self.session_id = session_id or str(uuid.uuid4())

        self.session_status = "active"
        self.final_summary_generating: bool = False
        self.needs_database_save: bool = False

        self.conversation_history: list[dict[str, Any]] = []
        self.per_turn_coaching_feedback_log: list[dict[str, str]] = []

        self.final_summary: dict[str, Any] | None = None
        self.resource_generation_completed_at: datetime | None = None

        self._interviewer: InterviewerAgent | None = None
        self._coach: AgenticCoachAgent | None = None
        self._depth_engine = None

        self.response_times: list[float] = []
        self.total_response_time = 0.0
        self.total_tokens_used = 0
        self.api_call_count = 0

        config_dict = self.session_config.model_dump() if hasattr(self.session_config, 'model_dump') else vars(self.session_config)
        if config_dict:
            for key, value in config_dict.items():
                if hasattr(value, 'value'):
                    config_dict[key] = value.value
            self.event_bus.publish(Event(
                event_type=EventType.SESSION_START,
                source='AgentSessionManager',
                data={"config": config_dict, "session_id": self.session_id}
            ))

    # ------------------------------------------------------------------
    # Agent access
    # ------------------------------------------------------------------

    def _get_interviewer(self) -> InterviewerAgent:
        """Get or create the InterviewerAgent (zero-LLM controller)."""
        if self._interviewer is None:
            config = self.session_config
            self._interviewer = InterviewerAgent(
                event_bus=self.event_bus,
                logger=self.logger.getChild("InterviewerAgent"),
                interview_style=config.style,
                job_role=config.job_role,
                job_description=config.job_description,
                resume_content=config.resume_content,
                difficulty_level=config.difficulty,
                question_count=config.target_question_count,
                company_name=config.company_name,
                interview_duration_minutes=config.interview_duration_minutes,
                use_time_based_interview=config.use_time_based_interview
            )
            self.event_bus.publish(Event(
                event_type=EventType.AGENT_LOAD,
                source='AgentSessionManager',
                data={"agent_type": "interviewer"}
            ))
        return self._interviewer

    def _get_coach(self) -> AgenticCoachAgent | None:
        """Get or create the AgenticCoachAgent (uses Gemini for evaluation)."""
        if self._coach is None:
            try:
                self._coach = AgenticCoachAgent(
                    llm_service=self.llm_service,
                    search_service=get_search_service(),
                    event_bus=self.event_bus,
                    logger=self.logger.getChild("AgenticCoachAgent"),
                    resume_content=self.session_config.resume_content,
                    job_description=self.session_config.job_description
                )
                self.event_bus.publish(Event(
                    event_type=EventType.AGENT_LOAD,
                    source='AgentSessionManager',
                    data={"agent_type": "coach"}
                ))
            except Exception as e:
                self.logger.exception(f"Failed to initialize coach agent: {e}")
        return self._coach

    # Backward-compatible accessor used by speech_api.py
    def _get_agent(self, agent_type: str):
        if agent_type == "interviewer":
            return self._get_interviewer()
        elif agent_type == "coach":
            return self._get_coach()
        return None

    # ------------------------------------------------------------------
    # Nova Sonic integration — primary interview path
    # ------------------------------------------------------------------

    def get_interviewer_system_prompt(self) -> str:
        """Get the system prompt for Nova Sonic from the InterviewerAgent."""
        return self._get_interviewer().get_system_prompt()

    def get_interviewer_introduction(self) -> str:
        """Get the interview introduction text."""
        return self._get_interviewer().create_introduction()

    def record_voice_turn(self, role: str, text: str) -> dict[str, Any]:
        """
        Record a completed voice turn from Nova Sonic.
        Updates InterviewerAgent state and conversation history.
        Triggers coach evaluation for candidate turns.

        Args:
            role: "user" (candidate) or "assistant" (interviewer/Nova)
            text: the final transcript text

        Returns:
            Dict with state info including whether the interview should end.
        """
        now = datetime.utcnow()

        if role == "user":
            msg = {"role": "user", "content": text, "timestamp": now.isoformat()}
            self.conversation_history.append(msg)
            self.event_bus.publish(Event(
                event_type=EventType.USER_MESSAGE,
                source='AgentSessionManager',
                data={"message": msg}
            ))
            import threading
            threading.Thread(target=self._generate_coaching_feedback, args=(msg,), daemon=True).start()
        elif role == "assistant":
            msg = {
                "role": "assistant",
                "agent": "interviewer",
                "content": text,
                "timestamp": now.isoformat(),
                "response_type": "question"
            }
            self.conversation_history.append(msg)
            self.event_bus.publish(Event(
                event_type=EventType.ASSISTANT_RESPONSE,
                source='AgentSessionManager',
                data={"response": msg}
            ))

        interviewer = self._get_interviewer()
        interviewer.record_turn(role, text)

        return {
            "should_end": interviewer.should_end_interview(),
            "state": interviewer.get_state_summary()
        }

    def should_end_interview(self) -> bool:
        """Check whether the interview should end (agent decision OR session guard limits)."""
        if self._get_interviewer().should_end_interview():
            return True
        # V3: hard turn/time limits
        # V3 hard turn limit (30 user turns before guard, 60 absolute cap)
        try:
            turn_count = len([m for m in self.conversation_history if m.get("role") == "user"])
            if turn_count >= 60:
                return True
        except Exception:
            pass
        return False

    # ------------------------------------------------------------------
    # Text path — records turn for non-voice usage (same controller)
    # ------------------------------------------------------------------

    def process_message(self, message: str, *, evaluate_depth: bool = True) -> dict[str, Any]:
        """
        Process a user message from the text/REST path.
        Records the turn through the same InterviewerAgent controller.
        """
        start_time = datetime.utcnow()

        if not message or not message.strip():
            intro_text = self.get_interviewer_introduction()
            intro_msg = {
                "role": "assistant",
                "agent": "interviewer",
                "content": intro_text,
                "response_type": "introduction",
                "timestamp": start_time.isoformat(),
                "metadata": {}
            }
            self.conversation_history.append(intro_msg)
            self._get_interviewer().record_turn("assistant", intro_text)
            return intro_msg

        user_msg = {"role": "user", "content": message, "timestamp": start_time.isoformat()}
        self.conversation_history.append(user_msg)
        self.event_bus.publish(Event(
            event_type=EventType.USER_MESSAGE,
            source='AgentSessionManager',
            data={"message": user_msg}
        ))

        interviewer = self._get_interviewer()
        if evaluate_depth:
            from backend.services.interview import AdaptiveDepthEngine
            if self._depth_engine is None:
                self._depth_engine = AdaptiveDepthEngine()
            next_claim = interviewer.claim_tracker.next_target_claim()
            focus_claim = next_claim.technologies[0] if next_claim and next_claim.technologies else None
            depth_sig = self._depth_engine.evaluate_answer("technical", message, focus_claim=focus_claim)
            interviewer.apply_depth_signal(
                depth_sig,
                transcript_text=message,
                turn_id=len(self.conversation_history) - 1,
            )

        interviewer.record_turn("user", message)
        import threading
        threading.Thread(target=self._generate_coaching_feedback, args=(user_msg,), daemon=True).start()

        # Generate real interviewer response via LLM (text-path fallback)
        try:
            from langchain_core.messages import AIMessage, HumanMessage, SystemMessage

            from backend.services.interview import build_bounded_context

            llm = self.llm_service.get_interviewer_llm()
            system_prompt = self._get_interviewer().get_system_prompt()
            summary, recent_history = build_bounded_context(self.conversation_history, recent_limit=6)
            if summary:
                system_prompt += f"\n\nEARLIER CONVERSATION SUMMARY:\n{summary}"

            lc_messages = [SystemMessage(content=system_prompt)]
            for msg in recent_history:
                role = msg.get("role", "user")
                text = msg.get("content", "")
                if isinstance(text, dict):
                    text = str(text)
                if role == "user":
                    lc_messages.append(HumanMessage(content=text))
                elif role == "assistant" and msg.get("agent") == "interviewer":
                    lc_messages.append(AIMessage(content=text))
            ai_response = llm.invoke(lc_messages)
            ai_text = ai_response.content if hasattr(ai_response, "content") else str(ai_response)

            # V3: quality gate — reject vague/leading/repeated questions
            if _GUARD_AVAILABLE:
                try:
                    from backend.agents.question_quality import passes_quality_gate
                    if not passes_quality_gate(ai_text):
                        # Regenerate once with explicit instruction
                        retry_msgs = lc_messages + [AIMessage(content=ai_text),
                            HumanMessage(content="That question was too vague. Ask a more specific, concrete follow-up.")]
                        retry_resp = llm.invoke(retry_msgs)
                        ai_text = retry_resp.content if hasattr(retry_resp, "content") else ai_text
                except Exception:
                    pass

            # Hard anti-repetition safety net: never repeat the same question more than twice
            if interviewer.consecutive_repeat_count >= 2 and interviewer.is_repeated_question(ai_text):
                next_pillar = interviewer.next_recommended_pillar()
                pivot_msgs = lc_messages + [
                    AIMessage(content=ai_text),
                    HumanMessage(
                        content=(
                            f"You already asked that same question twice. Do NOT ask it again. "
                            f"Briefly acknowledge and ask a completely different question in the '{next_pillar}' area."
                        )
                    ),
                ]
                pivot_resp = llm.invoke(pivot_msgs)
                ai_text = pivot_resp.content if hasattr(pivot_resp, "content") else ai_text
        except Exception as e:
            self.logger.error(f"Text-path LLM call failed: {e}")
            ai_text = "I appreciate your response. Could you tell me more about your experience?"

        # Programmatic premature wrap-up guard: never conclude before should_end_interview()
        import re as _re
        ai_low = ai_text.lower()
        has_closing_phrase = (
            "that covers what i wanted to discuss" in ai_low
            or "thank you for your time" in ai_low
            or "this concludes the interview" in ai_low
        )
        if has_closing_phrase and not interviewer.should_end_interview():
            cleaned = _re.sub(
                r"(that covers what i wanted to discuss[^.!?]*[.!?]?|thank you for your time[^.!?]*[.!?]?|this concludes the interview[^.!?]*[.!?]?)",
                "",
                ai_text,
                flags=_re.IGNORECASE,
            ).strip()
            next_pillar = interviewer.next_recommended_pillar()
            follow_up_map = {
                "dsa": "Let's move to algorithms and data structures: how would you design an efficient rate limiter or LRU cache under high concurrency, and what are its time and space complexities?",
                "lld": "Let's switch to low-level system design: how would you structure the core classes, interfaces, and concurrency controls for a fault-tolerant job scheduler?",
                "behavioral": "Let's shift to a behavioral scenario: tell me about a high-stakes production incident you owned end-to-end, what trade-offs you made under pressure, and what changed afterward.",
                "resume": "Let's dig deeper into your architecture: what was the hardest scaling bottleneck or failure mode you hit in production, and how did you diagnose and fix it?",
            }
            continuation = follow_up_map.get(next_pillar, follow_up_map["resume"])
            ai_text = f"{cleaned} {continuation}".strip() if cleaned else continuation
            ai_low = ai_text.lower()

        interviewer.record_turn("assistant", ai_text)
        is_closing = (
            interviewer.should_end_interview()
            or "that covers what i wanted to discuss" in ai_low
            or "thank you for your time today" in ai_low
            or ("thank you for your time" in ai_low and "?" not in ai_text[-80:])
        )
        response_data = {
            "role": "assistant",
            "agent": "interviewer",
            "content": ai_text,
            "response_type": "closing" if is_closing else "question",
            "timestamp": datetime.utcnow().isoformat(),
            "metadata": interviewer.get_state_summary()
        }
        self.conversation_history.append(response_data)
        return response_data

    def stream_voice_reply(self, message: str, *, evaluate_depth: bool = False):
        """
        Upgrade #2: Stream interviewer LLM tokens and yield complete sentences as soon as they finish
        so Deepgram TTS can synthesize sentence #1 while sentence #2 is still generating (~1.1-1.4s TTFA).
        Runs per-turn coaching feedback on a background thread so it never delays voice audio.
        """
        import re
        import threading

        from langchain_core.messages import AIMessage, HumanMessage, SystemMessage

        from backend.services.interview import build_bounded_context

        start_time = datetime.utcnow()
        user_msg = {"role": "user", "content": message, "timestamp": start_time.isoformat()}
        self.conversation_history.append(user_msg)
        self.event_bus.publish(Event(
            event_type=EventType.USER_MESSAGE,
            source='AgentSessionManager',
            data={"message": user_msg}
        ))

        interviewer = self._get_interviewer()
        if evaluate_depth:
            from backend.services.interview import AdaptiveDepthEngine
            if self._depth_engine is None:
                self._depth_engine = AdaptiveDepthEngine()
            next_claim = interviewer.claim_tracker.next_target_claim()
            focus_claim = next_claim.technologies[0] if next_claim and next_claim.technologies else None
            depth_sig = self._depth_engine.evaluate_answer("technical", message, focus_claim=focus_claim)
            interviewer.apply_depth_signal(
                depth_sig,
                transcript_text=message,
                turn_id=len(self.conversation_history) - 1,
            )

        interviewer.record_turn("user", message)
        # Offload per-turn coach evaluation so it never adds 1.5-2s to live voice latency
        threading.Thread(target=self._generate_coaching_feedback, args=(user_msg,), daemon=True).start()

        llm = self.llm_service.get_interviewer_llm()
        system_prompt = interviewer.get_system_prompt()
        summary, recent_history = build_bounded_context(self.conversation_history, recent_limit=6)
        if summary:
            system_prompt += f"\n\nEARLIER CONVERSATION SUMMARY:\n{summary}"

        lc_messages = [SystemMessage(content=system_prompt)]
        for msg in recent_history:
            role = msg.get("role", "user")
            text = msg.get("content", "")
            if isinstance(text, dict):
                text = str(text)
            if role == "user":
                lc_messages.append(HumanMessage(content=text))
            elif role == "assistant" and msg.get("agent") == "interviewer":
                lc_messages.append(AIMessage(content=text))

        full_parts: list[str] = []
        buf = ""
        sentence_end_re = re.compile(r"([.!?])\s+")

        for chunk in llm.stream(lc_messages):
            token = chunk.content if hasattr(chunk, "content") else str(chunk)
            if not token:
                continue
            full_parts.append(token)
            buf += token
            while True:
                m = sentence_end_re.search(buf)
                if not m:
                    break
                end_idx = m.end()
                sentence = buf[:end_idx].strip()
                buf = buf[end_idx:]
                if sentence:
                    yield sentence

        tail = buf.strip()
        if tail:
            yield tail

        ai_text = "".join(full_parts).strip()
        if ai_text:
            interviewer.record_turn("assistant", ai_text)
            ai_low = ai_text.lower()
            is_closing = (
                interviewer.should_end_interview()
                or "that covers what i wanted to discuss" in ai_low
                or ("thank you for your time" in ai_low and "?" not in ai_text[-80:])
            )
            self.conversation_history.append({
                "role": "assistant",
                "agent": "interviewer",
                "content": ai_text,
                "response_type": "closing" if is_closing else "question",
                "timestamp": datetime.utcnow().isoformat(),
                "metadata": interviewer.get_state_summary(),
            })

    # ------------------------------------------------------------------
    # Coaching feedback (unchanged — CoachAgent uses Gemini)
    # ------------------------------------------------------------------

    def _generate_coaching_feedback(self, user_message_data: dict[str, Any]) -> None:
        """Collect live feedback from the agentic coach agent if available."""
        try:
            question = self._find_last_interviewer_question()
            answer = user_message_data.get("content", "")

            if question and answer:
                coach_agent = self._get_coach()
                if coach_agent:
                    feedback = self._get_coach_feedback(coach_agent, question, answer)
                    self._log_coach_feedback(question, answer, feedback)
                else:
                    self.logger.warning("Coach agent not available, skipping per-turn feedback")
        except Exception as e:
            self.logger.exception(f"Error generating coaching feedback: {e}")

    def _find_last_interviewer_question(self) -> str | None:
        for message in reversed(self.conversation_history):
            if (message.get("role") == "assistant" and
                    message.get("agent") == "interviewer"):
                return message.get("content", "")
        return None

    def _get_coach_feedback(self, coach_agent: AgenticCoachAgent, question: str, answer: str) -> str:
        filtered_history = self._create_filtered_history_for_coach()
        return coach_agent.evaluate_answer(
            question=question,
            answer=answer,
            justification=None,
            conversation_history=filtered_history
        )

    def _create_filtered_history_for_coach(self) -> list[dict[str, Any]]:
        filtered_history = []
        for message in self.conversation_history:
            if message.get("role") in ["user", "assistant"]:
                filtered_message = {
                    "role": message["role"],
                    "content": message.get("content", ""),
                    "timestamp": message.get("timestamp", "")
                }
                if message.get("role") == "assistant":
                    filtered_message["agent"] = message.get("agent", "unknown")
                filtered_history.append(filtered_message)
        return filtered_history

    @staticmethod
    def _truncate_word_boundary(text: str, limit: int = 400) -> str:
        s = (text or "").strip()
        if len(s) <= limit:
            return s
        cut = s[:limit]
        last_space = cut.rfind(" ")
        if last_space > int(limit * 0.6):
            cut = cut[:last_space]
        return cut.rstrip(" ,;:-") + "…"

    def _log_coach_feedback(self, question: str, answer: str, feedback: str) -> None:
        self.per_turn_coaching_feedback_log.append({
            "question": self._truncate_word_boundary(question, 400),
            "answer": self._truncate_word_boundary(answer, 400),
            "feedback": feedback
        })


    # ------------------------------------------------------------------
    # End interview + final summary (background, uses CoachAgent/Gemini)
    # ------------------------------------------------------------------

    def end_interview(self) -> dict[str, Any]:
        """End the interview session and start background final summary generation."""
        self.event_bus.publish(Event(
            event_type=EventType.SESSION_END,
            source='AgentSessionManager',
            data={}
        ))

        self._get_interviewer().mark_completed()

        final_results = {
            "status": "Interview Ended",
            "coaching_summary": None,
            "per_turn_feedback": self.per_turn_coaching_feedback_log
        }

        if not self.final_summary_generating:
            self.final_summary_generating = True
            asyncio.create_task(self._generate_final_summary_background())
            self.logger.info(f"Started background final summary generation for session {self.session_id}")

        return final_results

    async def _generate_final_summary_background(self) -> None:
        """Generate final coaching summary in background async task."""
        start_time = datetime.utcnow()
        try:
            self.logger.info(f"Background final summary generation STARTED for session {self.session_id}")

            if not self.conversation_history:
                raise ValueError("No conversation history available for final summary generation")

            coaching_summary = await asyncio.to_thread(self._generate_final_coaching_summary)
            generation_time = (datetime.utcnow() - start_time).total_seconds()

            if coaching_summary:
                self.final_summary = coaching_summary
                self.session_status = "completed"
                if isinstance(coaching_summary, dict) and coaching_summary.get('recommended_resources'):
                    self.resource_generation_completed_at = datetime.utcnow()
                self.logger.info(
                    f"Background final summary COMPLETED for session {self.session_id}: "
                    f"{len(str(coaching_summary))} chars in {generation_time:.2f}s"
                )
            else:
                self.final_summary = {"error": "Final coaching summary generation returned None"}
                self.session_status = "completed"

        except Exception as e:
            self.final_summary = {"error": f"Final coaching summary generation failed: {e!s}"}
            self.session_status = "completed"
            self.logger.exception(f"Background final summary EXCEPTION for session {self.session_id}")
        finally:
            self.final_summary_generating = False
            self.needs_database_save = True

    def _generate_final_coaching_summary(self) -> dict[str, Any] | None:
        """Generate final coaching summary using agentic coach agent."""
        try:
            coach_agent = self._get_coach()
            if not coach_agent:
                self.logger.error("Coach agent not available for final summary generation")
                return None
            summary_result = coach_agent.generate_final_summary_with_resources(self.conversation_history)
            if isinstance(summary_result, dict) and self.session_config.resume_content:
                try:
                    from backend.services.evaluation import audit_claims_against_turns
                    from backend.services.resume_intelligence import (
                        extract_candidate_intelligence,
                    )
                    interviewer = self._get_interviewer()
                    if interviewer.claim_tracker.claims:
                        claims = [
                            {
                                "id": c.claim_id,
                                "claim_text": c.claim_text,
                                "skill_tag": c.technologies[0] if c.technologies else "general",
                            }
                            for c in interviewer.claim_tracker.claims
                        ]
                    else:
                        claims = extract_candidate_intelligence(self.session_config.resume_content).legacy_claim_dicts()

                    turns = [
                        {"turn_index": i, "speaker": m.get("role", ""), "text": m.get("content", "")}
                        for i, m in enumerate(self.conversation_history)
                    ]
                    audited = audit_claims_against_turns(claims, turns, mark_untested=True)
                    summary_result["claim_audit"] = [
                        {
                            "claim_id": a.claim_id,
                            "claim_text": a.claim_text,
                            "skill_tag": a.skill_tag,
                            "status": a.status,
                            "cited_turn_indices": a.cited_turn_indices,
                            "evidence": a.evidence,
                            "confidence": a.confidence,
                            "rationale": a.rationale,
                        }
                        for a in audited
                    ]
                except Exception as audit_err:
                    self.logger.debug(f"Post-interview claim audit skipped: {audit_err}")
            return summary_result
        except Exception as e:
            self.logger.exception(f"Exception in _generate_final_coaching_summary: {e}")
            return None

    # ------------------------------------------------------------------
    # Session state queries
    # ------------------------------------------------------------------

    def get_conversation_history(self) -> list[dict[str, Any]]:
        return self.conversation_history

    def get_session_stats(self) -> dict[str, Any]:
        avg_response_time = (self.total_response_time / len(self.response_times)) if self.response_times else 0
        return {
            "total_messages": len(self.conversation_history),
            "user_messages": sum(1 for msg in self.conversation_history if msg.get("role") == "user"),
            "assistant_messages": sum(1 for msg in self.conversation_history if msg.get("role") == "assistant"),
            "system_messages": sum(1 for msg in self.conversation_history if msg.get("role") == "system"),
            "total_response_time_seconds": round(self.total_response_time, 2),
            "average_response_time_seconds": round(avg_response_time, 2),
            "total_api_calls": self.api_call_count,
            "total_tokens_used": self.total_tokens_used,
        }

    def reset_session(self):
        """Reset the session state."""
        self.conversation_history = []
        self.per_turn_coaching_feedback_log = []
        self.final_summary = None
        self.final_summary_generating = False
        self.needs_database_save = False
        self.resource_generation_completed_at = None
        self._interviewer = None
        self._coach = None
        self.response_times = []
        self.total_response_time = 0.0
        self.total_tokens_used = 0
        self.api_call_count = 0
        self.session_status = "active"
        self.event_bus.publish(Event(event_type=EventType.SESSION_RESET, source='AgentSessionManager', data={}))

    # ------------------------------------------------------------------
    # Serialization (database persistence)
    # ------------------------------------------------------------------

    @classmethod
    def from_session_data(cls, session_data: dict, llm_service: LLMService,
                         event_bus: EventBus, logger: logging.Logger) -> 'AgentSessionManager':
        config_data = session_data.get("session_config", {})
        session_config = SessionConfig(**config_data) if config_data else SessionConfig()

        manager = cls(
            llm_service=llm_service,
            event_bus=event_bus,
            logger=logger,
            session_config=session_config,
            session_id=session_data["session_id"]
        )

        manager.conversation_history = session_data.get("conversation_history", [])
        manager.per_turn_coaching_feedback_log = session_data.get("per_turn_feedback_log", [])
        manager.final_summary = session_data.get("final_summary")
        manager.final_summary_generating = session_data.get("final_summary_generating", False)
        manager.needs_database_save = session_data.get("needs_database_save", False)
        resource_timestamp_str = session_data.get("resource_generation_completed_at")
        if resource_timestamp_str:
            try:
                manager.resource_generation_completed_at = datetime.fromisoformat(resource_timestamp_str.replace('Z', '+00:00'))
            except (ValueError, AttributeError):
                manager.resource_generation_completed_at = None
        manager.total_response_time = session_data.get("session_stats", {}).get("total_response_time_seconds", 0.0)
        manager.total_tokens_used = session_data.get("session_stats", {}).get("total_tokens_used", 0)
        manager.api_call_count = session_data.get("session_stats", {}).get("total_api_calls", 0)
        manager.session_status = session_data.get("status", "active")

        logger.info(f"Restored session manager from database: {manager.session_id}")
        return manager

    def to_dict(self) -> dict:
        session_config_dict = self.session_config.model_dump() if hasattr(self.session_config, 'model_dump') else vars(self.session_config)
        for key, value in session_config_dict.items():
            if hasattr(value, 'value'):
                session_config_dict[key] = value.value

        return {
            "session_id": self.session_id,
            "session_config": session_config_dict,
            "conversation_history": self.conversation_history,
            "per_turn_feedback_log": self.per_turn_coaching_feedback_log,
            "final_summary": self.final_summary,
            "final_summary_generating": self.final_summary_generating,
            "needs_database_save": self.needs_database_save,
            "resource_generation_completed_at": self.resource_generation_completed_at.isoformat() if self.resource_generation_completed_at else None,
            "session_stats": self.get_session_stats(),
            "status": self.session_status
        }

    def get_langchain_config(self) -> dict:
        return {"configurable": {"thread_id": self.session_id}}

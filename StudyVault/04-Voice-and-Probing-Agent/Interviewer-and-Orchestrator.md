---
module: interviewer
path: backend/agents/interviewer.py
keywords: interviewer, orchestrator, probing, topic-budget, anti-repetition, streaming
---

# Interviewer & Orchestrator (★★★)

#module-interviewer #api-rest #pattern-strategy

## Plain-Then-Tech Explanation

1. **Stopping the AI from getting stuck repeating the same question**
   * *Plain English*: In our 7-minute live test, when a candidate dodged an algorithm question, the AI got stubborn and repeated the exact same question six times in a row. We fixed that by giving the interviewer a strict two-try rule and a balanced time budget across resume, algorithms, system design, and behavioral topics — just like a real senior engineer.
   * *Technical*: `InterviewerAgent` (`backend/agents/interviewer.py`) tracks normalized question keyword sets in `_recent_question_tokens`, computes overlap in `is_repeated_question()` (threshold `>= 0.55`), increments `consecutive_repeat_count`, and tracks `_pillar_counts` (`35% Resume / 30% DSA / 20% LLD / 15% Behavioral`). At `consecutive_repeat_count >= 2`, both `get_system_prompt()` and a post-generation safety net in `orchestrator.py` force a pivot to `next_recommended_pillar()`.

2. **Challenging wrong answers honestly instead of being a polite cheerleader**
   * *Plain English*: A mock interviewer that smiles and says "Great answer!" when you say something wrong will hurt you in a real interview. We tuned the interviewer's instructions so it calmly calls out wrong time complexities or missing edge cases in one short sentence, while saving numeric scores for the final report.
   * *Technical*: `INTERVIEWER_SYSTEM_PROMPT` (`backend/agents/templates/interviewer_templates.py`) explicitly evaluates technical accuracy before replying: factually wrong answers get a concise 1-sentence correction/challenge, vague answers get gap-targeted probing, and accurate answers advance immediately — with strict spoken-voice guardrails (2–3 sentences, no markdown/lists, no mid-call scores).

3. **Zero coaching delay & decoupled dual-LLM streaming router**
   * *Plain English*: Earlier, both the live interviewer and the background coach shared the same single AI provider queue, causing 20–54 second stalls during long interviews. Splitting them onto separate providers with instant failover dropped average turn latency by **15×–20×** down to ~1 second.
   * *Technical*: `LLMService` (`backend/services/llm_service.py`) routes `get_interviewer_llm()` to **native Gemini SSE streaming** (`gemini-3.1-flash-lite` primary → `gemini-flash-lite-latest` fallback → Groq `openai/gpt-oss-120b` fallback), implementing true token-level `_stream()` with pre-first-token failover. `get_evaluator_llm()` routes async Coach & final scorecard work to Groq `openai/gpt-oss-120b` (`GROQ_API_KEY` → `GROQ_API_KEY_2` → Gemini fallback). `AgentSessionManager` also enforces a **programmatic premature wrap-up guard** stripping early closing phrases whenever `not interviewer.should_end_interview()`, and scales `target_question_count` dynamically with `interview_duration_minutes`. `ThreadSafeSessionRegistry` keeps idle sessions alive for `45` minutes for 30-min interviews.

## Purpose
Drives the live interview conversation loop, deterministic difficulty adaptation, topic pacing, claim tracking, and streaming token generation for voice playback.

## Key Files

| File | Role |
|---|---|
| `backend/agents/interviewer.py` | `InterviewerAgent`: system prompt builder, `ClaimTracker`, Topic Budget, `is_repeated_question()`, `InterviewTimeManager` |
| `backend/agents/orchestrator.py` | `AgentSessionManager`: `process_message()`, `stream_voice_reply()`, `end_interview()`, background summary |
| `backend/agents/templates/interviewer_templates.py` | `INTERVIEWER_SYSTEM_PROMPT` (honest technical pushback) & `INTRODUCTION_TEMPLATES` |
| `backend/api/agent_api.py` | `/interview/session`, `/start`, `/message`, `/end`, `/session/time-remaining`, `/scorecard/history` |

## Public Interface

| Export / Endpoint | Type | Description |
|---|---|---|
| `POST /interview/session` | REST | Creates isolated session in `ThreadSafeSessionRegistry` |
| `POST /interview/start` | REST | Resets session, hydrates prior claim statuses, warms up Coach, returns intro |
| `POST /interview/message` | REST | Text/fallback turn handler with quality gate + anti-repetition safety net + `closing` detection |
| `GET /interview/session/time-remaining` | REST | Returns `interview_remaining_seconds`, `interview_duration_minutes`, `interview_phase`, and idle timeout |
| `stream_voice_reply(message)` | Generator | Streams Groq LLM tokens and yields complete sentences for immediate TTS synthesis |

## Internal Flow

```text
Candidate Turn (text)
  |
  +--> Daemon Thread: _generate_coaching_feedback() [0ms live delay]
  |
  v
AdaptiveDepthEngine + ClaimTracker -> update difficulty_tier & interview_memory
  |
  v
InterviewerAgent.get_system_prompt()
  |-- INTERVIEWER_SYSTEM_PROMPT (wrong-answer challenge rules)
  |-- TIME AWARENESS (phase + progress %)
  |-- TOPIC BUDGET (35/30/20/15 + next_recommended_pillar)
  |-- ANTI-REPETITION GUARD (if consecutive_repeat_count >= 2 -> HARD PIVOT)
  |-- Bounded context (last 6 turns + earlier summary)
  v
Groq LLM (openai/gpt-oss-120b) -> stream_voice_reply() / invoke()
  |
  v
record_turn("assistant", ai_text) -> detect response_type ("question" | "closing")
```

## Dependencies
| Direction | Module / Service | Via |
|---|---|---|
| **Uses** | `LLMService` (Groq), `AdaptiveDepthEngine`, `InterviewTimeManager`, `ResumeRepository` | Direct service injection |
| **Used by** | `backend/api/agent_api.py`, `backend/api/speech_api.py` | `ThreadSafeSessionRegistry` |

## Configuration
| Env Var | Purpose | Default |
|---|---|---|
| `INTERVIEWER_LLM_PROVIDER` | Primary real-time interviewer provider | `gemini` |
| `GOOGLE_MODEL_NAME` | Primary low-latency Gemini SSE model | `gemini-3.1-flash-lite` |
| `GOOGLE_FALLBACK_MODEL` | Secondary Gemini fallback model | `gemini-flash-lite-latest` |
| `COACH_LLM_PROVIDER` | Background evaluator / scorecard provider | `groq` |
| `GROQ_BASE_URL` | OpenAI-compatible Groq endpoint | `https://api.groq.com/openai/v1` |
| `GROQ_MODEL` | Primary evaluator & fallback model | `openai/gpt-oss-120b` |

## Testing
- Run: Live multi-turn probe verifying Turn 1 warmup, `interview_remaining_seconds` countdown, anti-repetition pivot on dodged answers, and `response_type: "closing"` on wrap-up.

## Related Notes
- [[00-SpeakUP-MOC]]
- [[Request-and-Voice-Flow]]
- [[Voice-Streaming-API]]
- [[Resume-and-Claim-Engine]]
- [[Coach-and-QA-Accuracy]]

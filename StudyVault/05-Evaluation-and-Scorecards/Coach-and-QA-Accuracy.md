---
module: evaluation
path: backend/agents/agentic_coach.py
keywords: evaluation, coach, scorecard, qa-accuracy, rubric, async
---

# Evaluation, Q&A Accuracy & Scorecards (★★★)

#module-evaluation #api-rest #pattern-repository

## Plain-Then-Tech Explanation

1. **Grading every single answer right or wrong — not just resume claims**
   * *Plain English*: Resume checks only tell you whether you defended your past projects, not whether you got a coding or system-design question right. Once your interview ends, our evaluator reviews every single question asked during the session, marks each answer as Correct, Partially Correct, Incorrect, or Skipped, and explains the exact right answer if you made a mistake.
   * *Technical*: `FINAL_SUMMARY_TEMPLATE` (`backend/agents/templates/coach_templates.py`) instructs the evaluator LLM to return `overall_score` (`0–100`), 5 `dimension_scores` (`correctness`, `complexity`, `systemDesign`, `communication`, `veracity`), and `qa_evaluations` (`question`, `user_answer`, `category`, `verdict`, `score`, `explanation`). `AgenticCoachAgent` (`backend/agents/agentic_coach.py`) normalizes scores and maps rubric bands (`Strong Ready >= 85`, `Ready >= 75`, `Developing >= 60`, `Needs Improvement < 60`).

2. **Instant "End Interview" click with background grading**
   * *Plain English*: Generating a detailed report, fact-checking every answer, auditing resume claims, and searching for study links takes about 10–15 seconds. Instead of freezing your screen when you click End Interview, the server replies instantly and builds the report in the background while your screen polls cleanly until it's ready.
   * *Technical*: `POST /interview/end` returns HTTP 200 non-blockingly (`final_summary_status: "generating"`). `AgentSessionManager._generate_final_summary_background()` runs `await asyncio.to_thread(self._generate_final_coaching_summary)`. To guarantee **100% scorecard reliability** (preventing JSON truncation on 5–30 min interviews), `FINAL_SUMMARY_TEMPLATE` bounds `qa_evaluations` to concise fields (`<= 8` items, 3 bullets/section), `AgenticCoachAgent` runs a **compact JSON retry** followed by a **deterministic fallback scorecard**, and **0-answer sessions are capped at `10 / 100` (`Incomplete`)**. When `GET /interview/final-summary-status` completes, `_update_scorecard_async()` strips markdown `**`, upserts `candidate_scorecards`, writes normalized rows to `interview_reports` & `recommended_resources`, and syncs claim statuses back to `resume_claim_items`.

## Purpose
Produces evidence-grounded post-interview evaluation reports, per-question technical accuracy verdicts, curated study resources, and persistent cross-session scorecards without adding latency to live interviews.

## Key Files

| File | Role |
|---|---|
| `backend/agents/agentic_coach.py` | `AgenticCoachAgent`: final summary generation, score/band normalization, Serper resource discovery |
| `backend/agents/templates/coach_templates.py` | `EVALUATE_ANSWER_TEMPLATE` (per-turn) and `FINAL_SUMMARY_TEMPLATE` (rubric + `qa_evaluations`) |
| `backend/database/scorecard_store.py` | Dialect-aware PostgreSQL + SQLite `upsert_scorecard()` and `get_scorecard_history()` |
| `backend/api/agent_api.py` | `/interview/end`, `/interview/final-summary-status`, `/interview/scorecard/history`, `_update_scorecard_async()` |
| `frontend/src/components/PostInterviewReport.tsx` | Immediate post-interview report UI with **Answer-by-Answer Accuracy** |
| `frontend/src/components/team_b/ScorecardView.tsx` | Historical scorecard viewer on `/scorecards` with Q&A accuracy cards + 30-day timeline |

## Public Interface

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `POST` | `/interview/end` | JWT (Owner) | Ends session non-blockingly (`~16ms`) and kicks off background evaluation |
| `GET` | `/interview/final-summary-status` | JWT (Owner) | Polls background evaluation status with exponential backoff hint |
| `GET` | `/interview/scorecard/history` | JWT (Owner) | Returns user's persisted scorecards newest-first (with `qa_evaluations` & `claim_audit`) |

## Internal Flow

```text
POST /interview/end (returns 200 in ~16ms)
  |
  v (background asyncio.to_thread)
AgenticCoachAgent.generate_final_summary_with_resources(history)
  |-- Groq LLM: overall_score, 5 dimensions, qa_evaluations[], strengths/weaknesses
  |-- Serper Search: curated study articles/videos
  |-- audit_claims_against_turns(): verbatim turn quotes + verdicts
  v
GET /interview/final-summary-status -> status: "completed"
  |
  +--> upsert_scorecard() -> candidate_scorecards (PostgreSQL / SQLite)
  +--> Sync claim_audit verdicts -> resume_claim_items (/profile updates live)
```

## Dependencies
| Direction | Module / Service | Via |
|---|---|---|
| **Uses** | `LLMService`, `SearchService` (Serper), `claim_auditor.py`, `scorecard_store.py` | Async background task |
| **Used by** | `AgentSessionManager`, `PostInterviewReport.tsx`, `ProfilePage.tsx`, `ScorecardView.tsx` | REST polling & history API |

## Configuration
| Env Var | Purpose | Default |
|---|---|---|
| `SERPER_API_KEY` | Web search API key for personalized study links | Optional |
| `DATABASE_URL` | PostgreSQL RDS URL (`speakup` DB) for scorecard persistence | SQLite fallback |

## Testing
- Run: Live E2E verification script (`verify_all_fixes.py`) confirming non-blocking `/interview/end` (`<= 50ms`), real non-zero rubric scores, zero markdown `**` leaks, and `GET /interview/scorecard/history` persistence.

## Related Notes
- [[00-SpeakUP-MOC]]
- [[Data-and-Schema-Flow]]
- [[Resume-and-Claim-Engine]]
- [[Interviewer-and-Orchestrator]]

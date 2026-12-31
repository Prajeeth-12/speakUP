# SpeakUP Post-Fix Verification Report & Next-Wave Upgrades

**Date:** December 30, 2026  
**Environment Verified:** `https://speakup.prajeeth.tech` (Frontend bundle `index-Wh2IZjqk.js`, Backend `speakup-backend` on EC2 + RDS PostgreSQL `/speakup`)  
**Author:** Lead Architect (Project 08 — SpeakUP)

---

## 1. Executive Summary

Following our initial production audit ([SPEAKUP_PRODUCTION_AUDIT_AND_UPGRADE_PLAN.md](./SPEAKUP_PRODUCTION_AUDIT_AND_UPGRADE_PLAN.md)), we implemented and deployed all **P0 backend reliability, security, database, voice-fallback, and UI layout fixes** to live AWS infrastructure, then re-ran the complete verification suite (auth security, live browser E2E, 5-minute interview, 25-minute interview, and live PostgreSQL inspection).

### Before vs. After Production Scorecard
| Area / Check | Before Fixes | After Fixes (Verified Live) | Status |
| :--- | :--- | :--- | :---: |
| **Auth Password Security** | Any password accepted (`200 OK`) | `scrypt` hashed in `platform_users.password_hash`; wrong password rejected with **`401 Invalid email or password`** | **FIXED** |
| **PostgreSQL Schema & Pool** | `0` tables; `init_db()` rolled back on Postgres `ALTER TABLE`; no `pool_recycle` | All **26 tables** live; savepoint-safe DDL in `_apply_schema()`; `pool_pre_ping=True`, `pool_recycle=1800` | **FIXED** |
| **Session Timestamps (`started_at` / `ended_at`)** | Both `NULL` on every session | Both populated cleanly in UTC on `interview_sessions` | **FIXED** |
| **5-Min Interview Final Scorecard** | Crashed (`LLM returned unparseable JSON`), **0 scorecards saved** | **`completed`** (`72.0 / 100`, `Developing`, `5` Q&A evals, saved to `candidate_scorecards`) | **FIXED** |
| **25-Min Interview Final Scorecard** | Crashed at char `6,799`, **0 scorecards saved** | **`completed`** (`68.0 / 100`, `Developing`, `8` Q&A evals, saved to `candidate_scorecards`) | **FIXED** |
| **Live Interview Turn Fallback** | Voice-only; hung 92s+ on `client_turn_complete` with empty transcript | Backend emits `empty_turn` `turn_ended` immediately; UI has **`Type` -> `Send`** fallback (`POST /interview/message` `200 OK`) | **FIXED** |
| **Session Cleanup on Unload** | `POST /interview/session/cleanup` returned **`401`** | Sends `Authorization: Bearer` + `X-Session-ID` via `keepalive` fetch -> **`200 OK`** | **FIXED** |
| **Raw SQL Error Leaks** | `POST /interview/session` leaked raw asyncpg SQL in UI toast | Sanitized user-safe 500 error responses in `agent_api.py` | **FIXED** |
| **Scorecard UI (`ScoreHero`, `CompetencyGrid`, Report)** | `Raw score: 42.0 / 10`, raw `systemDesign` keys, literal `**bold**`, invisible white resource titles | `Overall score: 68 / 100`, formatted labels (`System Design`, `Technical Correctness`), real bold bullets, high-contrast dark resource titles | **FIXED** |
| **Desktop Layout Alignment** | `/settings` & `/profile` left-aligned; `/interview` right-column gap; `/home` clipped track subtitles | Centered `mx-auto` containers; balanced `/interview` grid; `line-clamp-2` track subtitles; `/scorecards` CTA button; always-visible Save button | **FIXED** |

---

## 2. Live Database Verification (RDS PostgreSQL `/speakup`)

Inspected live after re-running the browser E2E, 5-minute, and 25-minute interviews:

- **`platform_users`:** `qa.audit.20261230@speakup.test` has `password_hash` populated (`has_pw_hash: True`).
- **`candidate_scorecards`:** Now contains **4 persisted scorecards** (up from 1 before fixes):
  - `26b77a79...` (25-min / 10-turn Senior Backend Engineer): `68.0` (`Developing`)
  - `1086f6b4...` (5-min live browser text-fallback Backend Engineer): `68.0` (`Developing`)
  - `ff0938e5...` (5-min / 5-turn Senior Backend Engineer): `72.0` (`Developing`)
  - `66356734...` (earlier 0-turn pre-fix baseline): `42.0` (`Needs Improvement`)
- **`interview_sessions`:** All post-fix sessions have valid UTC `started_at` and `ended_at` timestamps:
  - 5-min / 5-turn (`ff0938e5`): `meta_bytes = 8,323 B` (including full summary)
  - 25-min / 10-turn (`26b77a79`): `meta_bytes = 13,809 B` (including full summary)

---

## 3. New & Remaining Issues Discovered During Re-Verification

Re-testing live uncovered **3 minor UI defects** and **3 architectural/performance upgrades** to address in our next sprint:

### Minor UI Defects Found Live
| Priority | Location | Exact Issue Observed | Recommended Fix |
| :--- | :--- | :--- | :--- |
| **P2** | `InterviewInstructionsModal.tsx` (`Next` button) | Even with `bg-[#6D28D9] text-white`, the `<span>Next</span>` text visually rendered dark/black on purple in the modal while the arrow SVG rendered white. | Inspect inherited global CSS or explicitly set `className="!text-white"` on the `<span>` inside the `Next` button. |
| **P2** | `PostInterviewReport.tsx` (`Detailed Feedback` turn-by-turn cards) | The lower `AI Coach Analysis` cards still render raw `- **Clear tech snapshot:** ...` markdown inline, and interviewer question quotes truncate mid-word around 200 chars (`...could you brie`). | Reuse a shared `<FormattedBulletList />` component for `AI Coach Analysis` and truncate interviewer quotes cleanly at word boundaries (`slice` + `lastIndexOf(' ')`). |
| **P2** | `PostInterviewReport.tsx` (`Go Home` button) | Clicking **`Go Home`** at the bottom of the Analysis Report did not navigate away from `/interview`. | Wire `onClick={() => navigate('/home')}` (instead of relying on a state reset callback that stays on `/interview`). |

### Backend & Real-Time Performance Upgrades Needed Next
| Priority | Area | Live Observation | Concrete Upgrade |
| :--- | :--- | :--- | :--- |
| **P1** | **LLM Turn Latency Under Concurrent Load** | During the 25-minute run (overlapping with the live browser session), avg turn latency spiked to **`22.2s`** (max **`54.5s`** on Turn 6) due to Groq TPM rate-limit backoffs on `openai/gpt-oss-120b`. | Decouple the **real-time interviewer** onto a low-latency model (`llama-3.3-70b-versatile` or `gemini-2.5-flash`) with a dedicated API key, keeping the heavier reasoning model strictly for async post-interview evaluation. Stream interviewer tokens into sentence-level TTS (`<1.5s` TTFA). |
| **P1** | **Premature Wrap-Up Guard in 25-Min Sessions** | Scaling `target_question_count` reduced premature closes on 5-min sessions (`premature_close=False`), but the LLM prompt in `INTERVIEWER_SYSTEM_PROMPT` still allowed a closing phrase mid-interview during the 10-turn 25-min run (`premature_close=True`). | Enforce a programmatic guard in `InterviewerAgent`: strip closing phrases or reject wrap-up actions whenever `time_manager.progress < 0.80` (not yet in `CLOSING` phase). |
| **P2** | **Deepgram 1011 Idle Timeout in Text-Fallback / Headless Mode** | When a user stays in `Type` mode without sending mic audio, Deepgram closes the WebSocket with `1011 (internal error) Deepgram did not receive audio data or a text message within the timeout window`. | Pause/close the Deepgram STT stream cleanly when the user toggles `Type` mode (and reconnect automatically if they switch back to voice), avoiding spurious `1011` console errors and wasted Deepgram minutes. |
| **P2** | **Normalized 3NF Turn & Report Persistence** | `interview_sessions.metadata` still stores full conversation history as a single plain `JSON` column (`13.8 KB` for 10 turns; `~35–45 KB` for 30-min sessions), while `interview_turns`, `turn_feedback`, `interview_reports`, and `scores` remain unused. | Write turns incrementally to `interview_turns` / `turn_feedback` and convert `interview_sessions.metadata` to true PostgreSQL `JSONB` so 30-minute interviews avoid full-blob rewrites and unlock SQL analytics. |
| **P2** | **Bake Backend Fixes into ECR Image** | Current EC2 container has all 11 backend fixes applied live, plus `password_hash` migrated in RDS. | Rebuild and push `speakup-backend:latest` to ECR (once local Docker Desktop or GitHub Actions CI runs) so any future EC2/ECS replacement starts with the exact patched image automatically. |

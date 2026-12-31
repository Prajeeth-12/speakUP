# SpeakUP Production Audit, Storage Analysis, Interview Benchmarks & Upgrade Plan

**Date:** December 30, 2026  
**Environment Audited:** `https://speakup.prajeeth.tech` (CloudFront `E3CS50MTTACR5O` → S3 `speakup-frontend-582433957876` + ALB `speakup-alb` → EC2 `speakup-backend:8001` → RDS PostgreSQL `levelup-postgres / speakup`)  
**Author:** Lead Architect (Project 08 — SpeakUP)

---

## 1. Executive Summary

During our full end-to-end production audit of SpeakUP, we fixed two P0 production blockers on the spot and uncovered several high-impact backend, voice-streaming, database-storage, and UI/UX defects that directly affect real 5–7 minute and 20–30 minute interviews.

### Immediate Fixes Already Deployed During This Audit
1. **Frontend `http://localhost:8000` Production Leak (Fixed & Deployed):**
   - Removed localhost overrides from `frontend/.env` and `frontend/.env.local`, added `frontend/.env.production` (same-origin default), centralized all REST/WebSocket URLs into `frontend/src/config/api.ts`, fixed `api.checkHealth()` to call `/health` instead of `/`, and added a mandatory post-build guardrail (`frontend/scripts/verify-prod-bundle.mjs`) that fails `npm run build` if any `localhost:<port>` or `127.0.0.1` URL leaks into `dist/`.
   - Synced the clean bundle (`index-C9inCMpt.js`) to S3 and invalidated CloudFront.
2. **Empty Production PostgreSQL Database `/speakup` (Fixed Live):**
   - Discovered that RDS database `/speakup` had **0 tables**, causing `HTTP 500` errors on `/resumes/*` and `/interview/session`, and silent failures on `/auth/preferences`.
   - Initialized all **26 PostgreSQL tables** cleanly, immediately restoring Settings persistence, Resume parsing/storage, Session creation, and Scorecard history.

### Critical Production Issues Remaining (Must Fix Before Launch)
| Priority | Area | Defect Observed Live |
| :--- | :--- | :--- |
| **P0** | **Final Scorecard Crash (5–30 min)** | Both the 5-turn and 10-turn interviews failed final summary generation (`LLM returned unparseable JSON` — truncated at char `6,799`), resulting in **0 scorecards saved** to `candidate_scorecards`. |
| **P0** | **Live Voice Turn Hang (`AI Thinking`)** | Submitting a voice turn (`client_turn_complete`) over `/api/speech-to-text/stream` hung indefinitely for **92s+** with no timeout or fallback (`/health` reports `voice_engine.configured: false` for `gemini-3.8-live`). |
| **P0** | **Authentication Security** | `/auth/login` and `/auth/register` never hash, store, or verify passwords — any email + any password logs into that account via deterministic UUIDv5. |
| **P1** | **Turn Latency Spikes (25-min)** | Average turn latency jumped from **4.9s** (5-min) to **16.5s** (25-min) with spikes up to **39.0s** — unusable for real-time voice interviews. |
| **P1** | **Premature Wrap-Up in Long Interviews** | On Turn 8 of the 25-minute interview (with `22m 54s` remaining in `opening` phase), the interviewer said *"Thank you for your time"*, then kept asking questions on Turn 9. |
| **P1** | **Scorecard Scale & Empty-Interview Scoring** | A 0-answer interview scored **42 / 100**, and the UI displayed **`Raw score: 42.0 / 10`** (scale mismatch). |
| **P1** | **Session Cleanup `401` + Raw SQL Error Leaks** | `POST /interview/session/cleanup` fails with `401` (missing Bearer header), and `/interview/session` exposes raw SQLAlchemy/asyncpg stack traces to the user toast. |

---

## 2. Live Feature & End-to-End Verification Matrix

Tested against `https://speakup.prajeeth.tech` with dedicated QA account `qa.audit.20261230@speakup.test` (`3c5b0502-84e0-5a3d-837d-51fa09c1d787`):

| Feature | Endpoint(s) | Live Result | Notes |
| :--- | :--- | :--- | :--- |
| **Registration & Login** | `POST /auth/register`, `POST /auth/login` | **PASS** (`200 OK`) | Works functionally, but **no password verification** (P0 security gap). |
| **Settings / Voice Prefs** | `PUT/GET /auth/preferences` | **PASS** (`200 OK`) | Voice `Orion` persisted across full page reload after DB init. However, `/interview` setup fields do not save back to `/auth/preferences`. |
| **Resume Paste & Parsing** | `POST /resumes/parse`, `GET /resumes/{id}` | **PASS** (`200 OK`, `997ms`) | Extracted 6 skills + 1 claim; persisted across reload and auto-loaded into `/interview`. |
| **Session Start & Timer** | `POST /interview/session`, `/interview/start`, `/time-remaining` | **PASS** (`200 OK`, `~100ms`) | Opening prompt anchored to role/company/duration; timer counts down accurately. |
| **Live Voice WebSocket Turn** | `WSS /api/speech-to-text/stream` | **FAIL (Hung 92s+)** | Stuck in `AI Thinking` after `client_turn_complete`; no text/chat input fallback in UI. |
| **5-Min Multi-Turn API Flow** | `POST /interview/message` (5 turns) | **PARTIAL** | Probing & off-topic redirect worked well; avg latency `4.9s` (max `17.2s`); **final summary crashed** (truncated JSON). |
| **25-Min Multi-Turn API Flow** | `POST /interview/message` (10 turns) | **PARTIAL** | Deep technical probing worked well; avg latency `16.5s` (max `39.0s`); premature wrap-up on Turn 8; **final summary crashed** (truncated JSON). |
| **Scorecard & History DB** | `GET /interview/scorecard/history` | **PASS** (`200 OK`) | Works when summary succeeds (0-turn test persisted to `/scorecards` & `/home`), but loses scorecards whenever LLM JSON truncates. |
| **Session Cleanup on Unload** | `POST /interview/session/cleanup` | **FAIL (`401`)** | `useInterviewSession.ts` omits `Authorization: Bearer` header in `keepalive` fetch. |

---

## 3. Interview Flow Benchmarks: 5-Minute vs 25-Minute Sessions

### Measured Performance Comparison
| Metric | 0-Turn Browser Session (`66356734`) | 5-Min / 5-Turn Session (`09a8ad4b`) | 25-Min / 10-Turn Session (`7c7ce31a`) |
| :--- | :---: | :---: | :---: |
| **Configured Duration** | 5 min | 5 min | 25 min |
| **Candidate Turns** | 0 | 5 | 10 |
| **Avg Turn Latency** | N/A (WS hung 92s+) | **4,877 ms** | **16,520 ms** |
| **Min / Max Turn Latency** | N/A | 562 ms / **17,174 ms** | 743 ms / **38,982 ms** |
| **Final Summary Status** | `completed` (`42.0`) | **ERROR** (JSON truncated) | **ERROR** (JSON truncated) |
| **Scorecard Saved to DB** | Yes (1 row) | **No (0 rows)** | **No (0 rows)** |
| **DB `metadata` Size** | 4,986 B (`hist_len=2`) | 5,319 B (`hist_len=11`, no summary) | 9,310 B (`hist_len=21`, no summary) |
| **`started_at` / `ended_at`** | `NULL` / `NULL` | `NULL` / `NULL` | `NULL` / `NULL` |

### What Worked Well in the Interview Engine
- **Resume-Anchored Probing:** The interviewer immediately referenced the candidate's `10k RPS`, `FastAPI`, `Redis`, `batched CTE`, `idempotency`, and `transactional outbox` claims.
- **Vague-Answer Pushback:** When given an intentionally vague answer (*"We just added Redis caching and it got much faster"*), the agent immediately pressed for concrete architecture details.
- **Off-Topic Redirection:** When the answer drifted off-topic, the agent caught it (*"Hold on — I asked about..."*), redirected once, and smoothly moved to a new topic after two misses.

### What Broke in 5–7 Min and 20–30 Min Flows
1. **Final Summary JSON Truncation (`agentic_coach.py:176`):**
   - Production log: `JSON parsing failed: Unterminated string starting at: line 87 column 32 (char 6799)`.
   - Asking a single LLM call to emit `overall_score`, `dimension_scores`, full per-turn `qa_evaluations`, `patterns_tendencies`, `strengths`, `weaknesses`, `improvement_focus_areas`, `resource_search_topics`, and `roadmap` exceeds the output token cap once a session has 5+ turns.
   - Because there is no JSON repair, no split-call synthesis, and no fallback deterministic scorecard, **100% of real 5–30 minute interviews lose their scorecard**.
2. **Severe Turn Latency Degradation (16.5s avg, 39.0s max):**
   - Latency spikes align with synchronous LLM contention (interviewer LLM + background/competing coach LLM hitting the same Groq key/TPM budget) and retry backoffs.
3. **Phase & Question-Count Desync:**
   - During the 25-minute interview, `time-remaining` stayed in `opening` (`rem=1374s`), yet the interviewer's internal question-count cap triggered a closing line on Turn 8 (*"Thank you for your time."*), followed by resuming technical questions on Turn 9.
4. **Live Voice Turn Hang (`AI Thinking` 92s+):**
   - `/health` reports `voice_engine.configured: false` for `gemini-3.8-live`. After `client_turn_complete`, no reply arrives over the WebSocket, and the frontend has no timeout, retry, or text-input fallback.
5. **In-Memory Session Eviction Risk for 20–30 Min Interviews:**
   - `ThreadSafeSessionRegistry.start_cleanup_task(max_idle_minutes=15)` evicts sessions after 15 minutes of REST inactivity — risky for long voice-only WebSocket sessions that don't regularly touch REST endpoints.

---

## 4. Database Storage Audit: What & How Data Is Stored

### Current Production Reality (RDS PostgreSQL `/speakup`)
Out of **26 created tables**, **only 5 tables** receive writes during live usage:

| Table | Live Rows | What Is Actually Stored | Issues Found |
| :--- | :---: | :--- | :--- |
| `platform_users` | 1 | `id`, `email`, `name`, `role`, `preferences` | Missing `password_hash`; raw SQL in `auth_api.py` skips explicit UUID/JSONB casts. |
| `resume_claims` | 1 | Legacy `String(36)` ID, `raw_text`, JSON text arrays | Duplicates `candidate_profiles` (which is unused); uses `String(36)` instead of `UUID`. |
| `resume_claim_items` | 1 | Structured claims & verification status | Properly populated, but `claim_audit` marked claims `untested` on empty sessions. |
| `interview_sessions` | 1 -> 3 | `status`, monolithic `metadata` blob (`4.9 KB`–`9.3 KB`) | **`started_at` and `ended_at` are always `NULL`**; `metadata` column was created as plain PostgreSQL `JSON` (not `JSONB`) due to `from sqlalchemy import JSON as JSONB` in `backend/models/core.py:14`. |
| `candidate_scorecards` | 1 | `overall_score`, `readiness_score`, `rubric_band`, `role`, `dimension_scores` JSONB | `dimension_scores` mixes numeric scores with large markdown narratives/resources; never written when summary generation fails. |

### 21 Completely Unused Tables
`interview_turns`, `interview_session_questions`, `candidate_answers`, `turn_feedback`, `interview_reports`, `scores`, `score_dimensions`, `recommended_resources`, `candidate_profiles`, `interview_blueprints`, `speech_tasks`, `rubric_evaluations`, `rubric_dimensions`, `rubric_templates`, `organizations`, `cohorts`, `cohort_members`, `cohort_dimension_rollups`, `placement_drives`, `drive_allocations`, `mentor_notes`.

### Storage & Connection-Pool Risks
1. **Missing Pool Health Checks (`backend/database.py:9`):** Primary `engine = create_async_engine(...)` lacks `pool_pre_ping=True` and `pool_recycle=1800`. Stale RDS connections can drop mid-interview during 20–30 minute sessions.
2. **Unbounded RAM Leak (`backend/infrastructure/cache/session_store.py:21`):** Without `REDIS_URL`, `_mem_turns` stores every session's turns in an in-memory dict with **no TTL eviction**.
3. **Read-Modify-Write Amplification:** Every interview turn rewrites the entire `interview_sessions.metadata` JSON blob (`10 KB`–`40 KB` for 30-min sessions) instead of appending normalized `interview_turns` rows.
4. **No Startup Migration Enforcement:** Deploying against a fresh DB left 0 tables until manually initialized; `Dockerfile.backend` / startup should run `alembic upgrade head` automatically.

---

## 5. Prioritized Engineering Upgrades

### P0 — Fix Immediately (Production Blockers)
1. **Bulletproof Final Scorecard Generation (`backend/agents/agentic_coach.py`):**
   - Increase `max_tokens` to at least `4096–8192` and enforce structured JSON mode (`response_format={"type": "json_object"}`).
   - **Decouple per-turn evaluation from final synthesis:** Reuse already-computed `per_turn_feedback_log` instead of asking one giant LLM call to regenerate `qa_evaluations` for 10–30 turns.
   - Add JSON repair + 1 automatic retry + a **deterministic fallback scorecard** computed from per-turn scores so a candidate **never** loses their scorecard.
   - Cap empty/0-turn interviews at `0–10 / 100` (`Incomplete`) instead of `42 / 100`.
2. **Fix Live Voice Turn Hang & Add Text Fallback:**
   - Verify and configure the active voice provider env vars on EC2 (`DEEPGRAM_API_KEY` / Gemini Live credentials — currently `voice_engine.configured: false`).
   - Add a **15-second client-side timeout** on `AI Thinking` that automatically falls back to `POST /interview/message` or lets the user retry.
   - Add a **collapsible text/chat input bar** in the live interview footer so candidates on muted/broken mics can still complete interviews seamlessly.
3. **Implement Real Password Auth (`backend/api/auth_api.py` + Alembic migration):**
   - Add `password_hash` (`VARCHAR(255)`) to `platform_users`, hash passwords with `argon2` or `bcrypt` on `/auth/register`, and strictly verify on `/auth/login` (returning `401 Invalid credentials` on mismatch).
4. **Sanitize 500 Errors & Fix Cleanup Auth:**
   - Never return raw `str(e)` SQLAlchemy/asyncpg errors in `agent_api.py` HTTP 500 responses; log with a `request_id` and return a safe user message.
   - Pass `Authorization: Bearer <token>` in `useInterviewSession.ts` `beforeunload` `fetch(cleanupUrl, { keepalive: true })`.

### P1 — High-Impact Performance & Long-Interview Reliability (20–30 Min)
5. **Cut Turn Latency from 16.5s to <2.5s:**
   - Use a dedicated fast model / separate API key for the **real-time interviewer** vs **async background coach** so per-turn coaching never competes with the interviewer's rate limit.
   - Stream interviewer tokens (`SSE` or WebSocket text chunks) into sentence-level TTS (`split_sentences_for_tts`) so the candidate hears the first sentence in `<1.5s`.
6. **Synchronize Time Manager & Question Budget:**
   - Scale target question count dynamically with `interview_duration_minutes` (e.g. `5m -> 4–5 Qs`, `15m -> 8–10 Qs`, `25–30m -> 14–18 Qs`), and block wrap-up lines until `progress >= 0.80` (`CLOSING` phase) or explicit user end.
   - Extend `ThreadSafeSessionRegistry` `max_idle_minutes` to `45` minutes and refresh `_session_access_times` on every WebSocket audio/turn event.
7. **Fix PostgreSQL Connection Pool & Schema Hygiene:**
   - Add `pool_pre_ping=True, pool_recycle=1800, pool_size=10, max_overflow=20` to `engine` in `backend/database.py`.
   - Use PostgreSQL dialect `JSONB` (with SQLite `JSON` variant via `JSON().with_variant(PG_JSONB, "postgresql")`) so `interview_sessions.metadata` and `platform_users.preferences` are true `JSONB`.
   - Populate `interview_sessions.started_at` on `/interview/start` and `ended_at` on `/interview/end`.
   - Add TTL eviction to `_mem_turns` in `session_store.py` (or enable ElastiCache Redis for multi-task scaling).
   - Run `alembic upgrade head` in container entrypoint / deploy workflow.

### P2 — Normalized Storage & Analytics Architecture
8. **Write to Normalized 3NF Tables During Interviews:**
   - Persist each turn incrementally into `interview_turns` and `turn_feedback` (instead of rewriting a growing `metadata` blob every turn).
   - Store final reports in `interview_reports`, normalized competency scores in `scores`, and resources in `recommended_resources` so longitudinal skill trends, company-specific benchmarks, and cohort analytics can be queried directly via SQL.
   - Consolidate `resume_claims` into `candidate_profiles` (UUID-keyed) to eliminate dual-table drift.

---

## 6. Concrete UI & Layout Fixes

### High-Priority UI Fixes (Observed Live Across `1280x800`, `1057x938`, and `390x844`)
1. **Scorecard Report (`PostInterviewReport.tsx` / `ScorecardView.tsx`):**
   - **Fix scale label bug:** Change `Raw score: 42.0 / 10` → `Overall score: 42 / 100` (or normalize raw score to `/10` consistently).
   - **Format competency labels:** Map raw keys (`systemDesign`, `correctness`, `complexity`, `communication`, `veracity`) to clean display labels (`System Design`, `Technical Correctness`, `Complexity Analysis`, `Communication`, `Resume Veracity`).
   - **Render Markdown properly:** Parse `**bold**` and bullet lists in Observed Patterns, Key Strengths, Development Areas, and Focus Areas instead of displaying literal `**...**` asterisks.
2. **Toast Notification Viewport Clipping:**
   - Constrain toast `max-w-md` and `max-h-40 overflow-y-auto` with `bottom-6 right-6` safe inset so error toasts never clip off the bottom-right edge of `1280x800` screens.
3. **Center `/settings` and `/profile` Containers:**
   - Add `mx-auto` to `<div className="max-w-3xl mx-auto">` in `SettingsPage.tsx` and `ProfilePage.tsx` to eliminate the awkward right-side blank space on desktop (`1057px+`).
4. **Settings UX Clarity (`SettingsPage.tsx` + `/interview`):**
   - Keep the **Save changes** button visible (disabled when clean, active when dirty) instead of hiding it until changed, or auto-save with an inline `"Saved ✓"` indicator.
   - Optionally sync `/interview` defaults (Target Role, Company, Style, Difficulty, Duration) to `/auth/preferences` when starting an interview or via a *"Save as default"* toggle.
5. **Interview Setup Grid Alignment (`Index.tsx`):**
   - Balance the 2-column setup grid (`Target Role` on left vs `Target Company` + `Interview Duration` on right) by placing `Target Company` and `Interview Duration` in a stacked right-column flex container (`flex flex-col gap-5`) so there is no dead vertical gap between them.
6. **Voice Briefing Modal Button Contrast:**
   - Fix the `Next` button in the Voice Briefing modal (currently dark text on a black background → change to `text-white bg-[#6D28D9] hover:bg-[#5B21B6]`).
7. **Home Page Track Cards (`CandidateHomePage.tsx`):**
   - Allow 2-line wrapping (`line-clamp-2`) on Quick-start track subtitles so AWS, ServiceNow, and PayPal descriptions don't truncate mid-phrase.
   - Increase contrast/opacity on the Zoho logo badge (or wrap logos in a subtle `bg-[#FAFAFA] border border-[#EBEBEB]` container).
8. **Scorecards Empty State & Navigation Accessibility:**
   - Add a primary **`Start an Interview`** CTA button to the `/scorecards` empty state.
   - Add `aria-label="Open navigation menu"` to the mobile (`390x844`) hamburger button (`≡`).
   - Align top-nav naming and route (`/profile` is labeled **`Resume`** — either rename route to `/resume` or label to **`Profile & Resume`**).
   - Eliminate the brief blank flash on `/settings` route transition by showing a lightweight skeleton loader while `/auth/preferences` loads.

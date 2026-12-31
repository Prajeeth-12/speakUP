# SpeakUP Master Upgrade Plan & Dual-LLM Performance Architecture

**Date:** December 30, 2026  
**Production URL:** `https://speakup.prajeeth.tech`  
**Author:** Lead Architect (Project 08 — SpeakUP)

---

## 1. Executive Summary & Live Latency Breakthrough

To eliminate the 16–54 second turn-latency spikes observed during our 25-minute interview stress tests, we audited our Google AI Studio workspace (`prajeeth12121@gmail.com`), selected the best available API key and model tier for real-time voice workloads, refactored `backend/services/llm_service.py` into a **decoupled dual-LLM resilient router**, deployed it live to `speakup-backend` on EC2, and re-benchmarked production.

### Live Production Latency Comparison (Before vs. After)
| Metric | Before (Shared Groq `gpt-oss-120b`) | After (Gemini Flash-Lite Primary + Multi-Route Failover) | Improvement |
| :--- | :---: | :---: | :---: |
| **Average Turn Latency** | `16,520 ms` – `22,180 ms` | **`918 ms`** | **18× – 24× faster** |
| **Fastest Turn (Min)** | `562 ms` – `743 ms` | **`410 ms`** | **~1.8× faster** |
| **Worst Spike (Max)** | `38,982 ms` – `54,544 ms` | **`1,853 ms`** | **21× – 29× lower tail latency** |
| **5-Turn Total + Full Scorecard** | `~90s` (often crashed on JSON) | **`14s` total (`completed`)** | **100% scorecard reliability** |

---

## 2. Google AI Studio API Key & Workload Architecture

### Current Google AI Studio Account State
- **Active Key Configured in Production:** `levelup-embeddings` (`...3Zbg`, Project `LevelUP` / `levelup-d7753`) — stored securely in container runtime env (`GOOGLE_API_KEY`), never committed to git.
- **Current Billing Tier:** **Free tier** (Cloud Billing Account `019051-1B2A99-7CFCFE` is currently inactive/unsupported; `0` projects linked to paid billing).
- **Verified Free-Tier Quotas & Live Latencies:**
  - `gemini-flash-lite-latest`: **`1,316 ms`** single-shot / **`918 ms`** avg in live interview
  - `gemini-3.1-flash-lite`: **`1,796 ms`** (`15 RPM`, `250K TPM`, `500 RPD`)
  - `Gemini 2.5 Flash Native Audio Dialog` (Live API): `Unlimited RPM`, `1M TPM`, `Unlimited RPD`

### Deployed Dual-LLM Resilient Routing (`backend/services/llm_service.py`)
We decoupled the real-time conversational path from the background evaluation path so they never compete for the same provider's TPM/RPM quota:

1. **Real-Time Interviewer (`get_interviewer_llm`):**
   - **Route 1 (Primary):** Google AI Studio `gemini-flash-lite-latest` (OpenAI-compatible endpoint, `timeout=25s`, `max_retries=0` for instant failover)
   - **Route 2 (Fallback 1):** Google AI Studio `gemini-3.1-flash-lite`
   - **Route 3 (Fallback 2):** Groq `llama-3.3-70b-versatile` (`GROQ_API_KEY`) — separate TPM bucket from `gpt-oss-120b`
   - **Route 4 (Fallback 3):** Groq `llama-3.3-70b-versatile` (`GROQ_API_KEY_2`)
2. **Background Coach & Final Scorecard (`get_evaluator_llm`):**
   - **Route 1 (Primary):** Groq `openai/gpt-oss-120b` (`GROQ_API_KEY` → `GROQ_API_KEY_2`) for deep rubric reasoning
   - **Route 2 (Fallback):** Google AI Studio `gemini-flash-lite-latest` → `gemini-3.1-flash-lite`

### Recommended Google Cloud / AI Studio Billing Upgrade (When Scaling Beyond 500 RPD)
- Attach an active Paid-tier billing account in Google Cloud Console and create a dedicated **`speakup-prod`** project + API key (isolating SpeakUP quota and cost tracking from `LevelUP`).
- With Tier 1 Paid billing enabled, `gemini-flash-lite-latest` / `gemini-3.1-flash-lite` scale to thousands of RPM and millions of TPM, supporting 50+ concurrent 30-minute interviews with zero throttling.

---

## 3. Complete Status of Production Fixes Deployed

All P0 and key P1/UI issues from our live audits are now **fixed and verified live**:

- **Frontend Same-Origin & Build Guardrail:** Removed `localhost:8000` leaks from `.env`/`.env.local`, added `.env.production`, centralized URLs in `frontend/src/config/api.ts`, and wired `scripts/verify-prod-bundle.mjs` into `npm run build`.
- **PostgreSQL Schema & Connection Resilience:** Initialized all **26 tables** in `/speakup`, wrapped additive `ALTER TABLE` DDL in PostgreSQL savepoints in `backend/database/__init__.py`, added `pool_pre_ping=True` + `pool_recycle=1800`, and populated UTC `started_at` / `ended_at` on `interview_sessions`.
- **Real Password Authentication:** Added `platform_users.password_hash`, implemented `scrypt` hashing + constant-time verification in `backend/api/auth_api.py` (verified `401 Invalid email or password` on wrong password).
- **100% Scorecard Reliability:** Bounded `FINAL_SUMMARY_TEMPLATE`, added compact retry + deterministic fallback in `backend/agents/agentic_coach.py`, and capped 0-answer sessions at `10 / 100` (`Incomplete`).
- **Voice Turn Recovery & Text Fallback:** Fixed `client_turn_complete` empty-transcript hang in `backend/api/speech_api.py`, added **`Type` → `Send`** fallback in `InterviewSession.tsx`, and fixed `POST /interview/session/cleanup` `401` by sending `Authorization: Bearer` in `keepalive` fetch.
- **UI & Report Polish:** Fixed `ScoreHero` (`Overall score: X / 100`), formatted `CompetencyGrid` labels (`System Design`, `Technical Correctness`, etc.), rendered bold bullets in `PostInterviewReport` (both summary cards and lower `AI Coach Analysis` cards), fixed white resource titles, forced `!text-white` on the Voice Briefing `Next` button, wired `Go Home` to `/home`, centered `/settings` and `/profile`, balanced `/interview` grid spacing, unwrapped `/home` track subtitles, and added a `/scorecards` empty-state CTA.

---

## 4. Phased Roadmap for Remaining Upgrades

### Phase 1 — Real-Time Voice & Interview Engine Hardening (P1, Next Sprint)
1. **Programmatic Premature Wrap-Up Guard (`backend/agents/interviewer.py`):**
   - Block or strip closing phrases (*"Thank you for your time"*, *"That covers what I wanted to discuss"*) whenever `time_manager.progress < 0.80` (outside the `CLOSING` phase), ensuring 20–30 minute interviews never wrap up on Turn 8.
2. **Token-Level Streaming to Deepgram TTS (`backend/api/speech_api.py`):**
   - Stream interviewer LLM chunks directly into `split_sentences_for_tts` so sentence #1 plays over WebSocket audio in `<1.2s` TTFA instead of waiting for the full reply.
3. **Pause Deepgram STT in `Type` Mode (`frontend/src/components/InterviewSession.tsx`):**
   - Cleanly pause/close the Deepgram STT WebSocket when a candidate toggles **`Type`** mode (and auto-reconnect when returning to voice), eliminating `1011 (internal error) Deepgram did not receive audio data` console errors and reducing Deepgram costs.
4. **Word-Boundary Truncation in `Detailed Feedback`:**
   - Truncate long interviewer quotes in `PostInterviewReport.tsx` at clean word boundaries instead of mid-word (`...could you brie`).

### Phase 2 — Normalized 3NF Storage & Multi-Instance Scalability (P2)
5. **Incremental Turn Persistence (Eliminate Blob Rewrites):**
   - Write each turn directly to `interview_turns` and `turn_feedback` instead of rewriting the full `interview_sessions.metadata` blob (`13.8 KB` at 10 turns; `~40 KB` at 30 turns) on every turn.
   - Convert `interview_sessions.metadata` and `platform_users.preferences` from plain PostgreSQL `JSON` to native `JSONB` (with GIN indexing).
   - Write final summaries into `interview_reports`, `scores`, and `recommended_resources` to power longitudinal SQL skill-trend analytics.
6. **Consolidate Resume Tables:**
   - Migrate `resume_claims` (`String(36)`) into UUID-keyed `candidate_profiles` to eliminate dual-table drift.
7. **Redis Session State Store (`REDIS_URL`):**
   - Provision ElastiCache Redis (or Redis sidecar) so `SessionStateStore` supports multi-container ECS scaling and instant WebSocket reconnect delta sync across restarts.

### Phase 3 — Production CI/CD, Billing & Observability (P2–P3)
8. **Bake All Backend Fixes into ECR Image & Automated Migrations:**
   - Build and push a fresh `speakup-backend:latest` image to ECR via Docker/GitHub Actions containing all patched backend modules, and run `alembic upgrade head` in the container entrypoint.
   - Move `GOOGLE_API_KEY`, `INTERVIEWER_LLM_PROVIDER`, and `GOOGLE_MODEL_NAME` into AWS Secrets Manager (`speakup/prod`) and ECS/EC2 task env definitions.
9. **Paid-Tier Google AI Studio Project (`speakup-prod`):**
   - Resolve Cloud Billing Account `019051-1B2A99-7CFCFE` and create a dedicated `speakup-prod` API key with billing alerts + latency/token telemetry (`/health` p50/p95 `llm_ms` and `ttfa_ms` dashboards).
10. **Native Audio Live API Track — Benchmarked Live (Completed):**
    - Verified `models/gemini-2.5-flash-native-audio-preview-12-2025` via `backend/services/gemini_live_service.py` (`ok: true`, `setup_ms=229ms`, `ttfa_ms=3,411ms`, `total_turn_ms=8,183ms`, `97` audio chunks / `4.8s` PCM).
    - **Decision:** Keep **Deepgram STT + streaming `gemini-3.1-flash-lite` + Deepgram TTS** as the default production path because it achieves **`392–1,019 ms` TTFT** and **`566–1,152 ms` first-sentence** latency (**~6× faster TTFA** than Native Audio Dialog). Keep `gemini_live_service.py` as an opt-in diagnostic/experimental module.

---

## 5. Token-Level Streaming & Live Audio Benchmarks (Dec 31, 2026)

| Pipeline / Model | TTFT / First Audio | First Sentence | Total Turn | Chunks | Production Role |
| :--- | :---: | :---: | :---: | :---: | :--- |
| **`gemini-3.1-flash-lite` (`_stream()` SSE)** | **`392 ms`** (warm) / `1,019 ms` (cold) | **`566 ms`** (warm) / **`1,152 ms`** (cold) | **`566 ms` – `1,156 ms`** | 3–4 | **Primary Real-Time Interviewer** |
| `gemini-flash-lite-latest` (`_stream()` SSE) | `849 ms` – `1,781 ms` | — | `1,018 ms` – `2,482 ms` | 3–4 | Fallback 1 |
| `groq openai/gpt-oss-120b` (`stream=True`) | **`382 ms`** – `788 ms` | — | `461 ms` – `855 ms` | 35–44 | Fallback 2 & Coach Primary |
| `gemini-2.5-flash-native-audio-preview-12-2025` (WS) | `3,411 ms` (`setup=229ms`) | — | `8,183 ms` (`4.8s` audio) | 97 PCM | Opt-in Experimental (`gemini_live_service.py`) |

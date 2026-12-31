---
module: dashboard
path: 00-Dashboard
keywords: MOC, onboarding, architecture, speakup, voice-interview
---

# SpeakUP — Onboarding & Study Map

#dashboard #onboarding

> **Live Production URL:** `https://speakup.prajeeth.tech` (AWS Free Tier — `ap-south-1`)  
> **GitHub Repo & CI/CD:** `https://github.com/Prajeeth-12/speakUP` (GitHub Actions green — S3 + CloudFront + ECR + EC2 SSM)  
> Every module note below pairs **Plain English first** with **Technical mechanics directly below** so I can explain both the high-level intuition and the exact implementation in interviews.

## Architecture Overview
- **Pattern:** Modular Layered Monolith (FastAPI REST + WebSocket Streaming) + React SPA + Async Post-Interview Evaluation
- **Tech Stack:** Python 3.12, FastAPI, SQLAlchemy (Async), PostgreSQL 16 (RDS `JSONB` + GIN + 3NF tables) / SQLite (local fallback), Deepgram Nova-3 (STT) + Aura-2 (TTS), **Decoupled Dual-LLM Streaming Router** (Google AI Studio `gemini-3.1-flash-lite` SSE primary for real-time turns → `gemini-flash-lite-latest` → Groq `openai/gpt-oss-120b` failover; Groq `openai/gpt-oss-120b` primary for async Coach & scorecards), React 18, Vite, Tailwind CSS, WebGL (`ParticleAgent`)
- **Production Infra:** CloudFront (HTTPS/WSS + OAC) → S3 (`frontend/dist`) + ALB (`3600s` WS idle timeout) → EC2 `t3.micro` (`speakup-backend:8001`) → RDS PostgreSQL (`speakup` DB, **26 tables**, native `JSONB`)
- **Verified Live Benchmarks (Dec 31, 2026):**
  - Token-level streaming (`_stream()` SSE): **`392 ms` warm TTFT / `566 ms` first sentence** (`1,019 ms` / `1,152 ms` cold)
  - 5-min interview (5 turns): **`1,102 ms` avg** (`0` errors, `premature_close=False`, scorecard saved)
  - 30-min interview (12 turns): **`1,534 ms` avg** (`p50=842 ms`, `p95=1,620 ms`, `0` errors, `premature_close=False`, scorecard saved)
  - Gemini 2.5 Flash Native Audio Dialog (`gemini_live_service.py`): opt-in probe verified live (`setup=229 ms`, `ttfa=3,411 ms`, `4.8s` PCM) — kept experimental since Deepgram + `gemini-3.1-flash-lite` is ~6× faster on TTFA.
- → [[System-Architecture]]
- → [[Request-and-Voice-Flow]]
- → [[Data-and-Schema-Flow]]

## Module Map

| Module | Purpose | Key Entry Point | Note |
|---|---|---|---|
| **Auth & Security** | Local HS256 JWT + `scrypt` password hashing, single `user` role, strict per-owner isolation | `backend/api/auth_api.py` | [[Auth-and-Ownership]] |
| **Resume Intelligence** | PDF/DOCX/TXT extraction, skills/projects/claims parsing, `candidate_profiles` + claim sync | `backend/services/resume_intelligence.py` | [[Resume-and-Claim-Engine]] |
| **Interviewer & Orchestrator** | Probing agent loop, Topic Budget (`35/30/20/15`), Max-2-Retry + **premature wrap-up guard**, dual-LLM router | `backend/agents/orchestrator.py` | [[Interviewer-and-Orchestrator]] |
| **Voice Streaming API** | Full-duplex WS PCM stream, Deepgram STT → SSE-streamed LLM → TTS, `Type` fallback + empty-turn guard | `backend/api/speech_api.py` | [[Voice-Streaming-API]] |
| **Evaluation & Scorecards** | Async `CoachAgent` with compact JSON retry + deterministic fallback, `qa_evaluations`, rubric scoring | `backend/agents/agentic_coach.py` | [[Coach-and-QA-Accuracy]] |
| **Frontend SPA** | React/Vite UI, centralized `config/api.ts`, `verify-prod-bundle.mjs`, `ParticleAgent`, `Type` toggle | `frontend/src/App.tsx` | [[Frontend-Architecture]] |
| **DevOps & AWS** | Automated GitHub Actions CI/CD (`Prajeeth-12/speakUP`) → S3/CloudFront + ECR/EC2 SSM rollout | `.github/workflows/deploy.yml` | [[AWS-Free-Tier-Deployment]] |
| **Practice & Defense** | 20 active-recall trace, config, debugging & FAANG system design exercises | `StudyVault/08-Exercises` | [[FAANG-Defense-and-Onboarding-Exercises]] |

## API Surface

| Method | Path | Auth | Module | Note |
|---|---|---|---|---|
| `POST` | `/auth/register`, `/auth/login` | Public | Auth | [[Auth-and-Ownership]] |
| `GET` | `/auth/me`, `/auth/preferences` | JWT | Auth | [[Auth-and-Ownership]] |
| `POST` | `/resumes/parse` | JWT | Resume | [[Resume-and-Claim-Engine]] |
| `GET` / `DELETE` | `/resumes/{user_id}` | JWT (Owner) | Resume | [[Resume-and-Claim-Engine]] |
| `POST` | `/interview/session`, `/interview/start` | JWT | Interviewer | [[Interviewer-and-Orchestrator]] |
| `POST` | `/interview/message`, `/interview/end` | JWT (Owner) | Interviewer | [[Interviewer-and-Orchestrator]] |
| `GET` | `/interview/final-summary-status` | JWT (Owner) | Evaluation | [[Coach-and-QA-Accuracy]] |
| `GET` | `/interview/scorecard/history` | JWT (Owner) | Evaluation | [[Coach-and-QA-Accuracy]] |
| `GET` | `/interview/session/time-remaining` | JWT (Owner) | Interviewer | [[Interviewer-and-Orchestrator]] |
| `WS` | `/api/speech-to-text/stream` | JWT Query | Voice | [[Voice-Streaming-API]] |
| `GET` | `/api/speech/latency-stats`, `/health` | JWT / Public | Voice / Ops | [[Voice-Streaming-API]] |

## Getting Started (Local Dev)
1. **Prerequisites:** Python 3.11+, Node.js 18+, `.env` with `GROQ_API_KEY` and `DEEPGRAM_API_KEY`.
2. **Backend:**
   ```powershell
   $env:PYTHONPATH = "."
   backend\venv\Scripts\python.exe -m uvicorn backend.main:app --host 127.0.0.1 --port 8000
   ```
3. **Frontend:**
   ```powershell
   cd frontend
   npm install
   npm run dev -- --port 5173
   ```
4. **Verify:** Open `http://localhost:5173` and check `http://127.0.0.1:8000/health`.
5. **Quick Commands & Debugging:** → [[Quick-Reference]]

## Tag Index

| Tag | Category | Rule |
|---|---|---|
| `#dashboard`, `#onboarding`, `#quick-reference` | Dashboard | Attached to `00-Dashboard/` notes |
| `#arch-hld`, `#arch-voice-pipeline`, `#arch-data` | Architecture | Top-level architectural pattern tags |
| `#module-auth`, `#module-resume`, `#module-interviewer`, `#module-voice`, `#module-evaluation`, `#module-frontend`, `#module-devops` | Module | Exactly one primary module tag per module note |
| `#api-rest`, `#api-websocket` | API | Attached to modules exposing HTTP or WS endpoints |
| `#pattern-repository`, `#pattern-strategy`, `#pattern-adapter` | LLD Patterns | Attached where the pattern is implemented |
| `#practice` | Exercises | Attached to active-recall exercise notes |

## Onboarding Path
> Recommended reading order for understanding and defending SpeakUP end-to-end:

1. [[System-Architecture]] — Big-picture HLD, LLD layers, and design trade-offs
2. [[Request-and-Voice-Flow]] — How live audio travels from mic to AI voice in ~1.1–1.4s
3. [[Data-and-Schema-Flow]] — Database tables, JSONB/SQLite portability, and claim persistence
4. [[Auth-and-Ownership]] → [[Resume-and-Claim-Engine]] → [[Interviewer-and-Orchestrator]] → [[Voice-Streaming-API]] → [[Coach-and-QA-Accuracy]] → [[Frontend-Architecture]]
5. [[AWS-Free-Tier-Deployment]] — How `speakup.prajeeth.tech` runs 24/7 on AWS Free Tier
6. [[FAANG-Defense-and-Onboarding-Exercises]] — Active recall & interview defense drills

---
module: dashboard
path: 00-Dashboard
keywords: MOC, onboarding, architecture, speakup, voice-interview
---

# SpeakUP — Onboarding & Study Map

#dashboard #onboarding

> **Live Production URL:** `https://speakup.prajeeth.tech` (AWS Free Tier — `ap-south-1`)  
> Every module note below pairs **Plain English first** with **Technical mechanics directly below** so I can explain both the high-level intuition and the exact implementation in interviews.

## Architecture Overview
- **Pattern:** Modular Layered Monolith (FastAPI REST + WebSocket Streaming) + React SPA + Async Post-Interview Evaluation
- **Tech Stack:** Python 3.12, FastAPI, SQLAlchemy (Async), PostgreSQL 16 (RDS) / SQLite (local fallback), Deepgram Nova-3 (STT) + Aura-2 (TTS), Groq OpenAI-compatible LLM (`openai/gpt-oss-120b`), React 18, Vite, Tailwind CSS, WebGL (`ParticleAgent`)
- **Production Infra:** CloudFront (HTTPS/WSS + OAC) → S3 (`frontend/dist`) + ALB (`3600s` WS idle timeout) → EC2 `t3.micro` (`speakup-backend:8001`) → RDS PostgreSQL (`speakup` DB)
- → [[System-Architecture]]
- → [[Request-and-Voice-Flow]]
- → [[Data-and-Schema-Flow]]

## Module Map

| Module | Purpose | Key Entry Point | Note |
|---|---|---|---|
| **Auth & Security** | Local HS256 JWT auth, single `user` role, strict per-owner resource isolation | `backend/api/auth_api.py` | [[Auth-and-Ownership]] |
| **Resume Intelligence** | PDF/DOCX/TXT extraction, skills/projects/claims parsing, cross-session claim sync | `backend/services/resume_intelligence.py` | [[Resume-and-Claim-Engine]] |
| **Interviewer & Orchestrator** | Probing agent loop, Topic Budget (`35/30/20/15`), Max-2-Retry guard, streaming LLM | `backend/agents/orchestrator.py` | [[Interviewer-and-Orchestrator]] |
| **Voice Streaming API** | Full-duplex WebSocket PCM stream, Deepgram STT → Sentence-Pipelined TTS, TTFA telemetry | `backend/api/speech_api.py` | [[Voice-Streaming-API]] |
| **Evaluation & Scorecards** | Async post-interview `CoachAgent`, per-question right/wrong `qa_evaluations`, rubric scoring | `backend/agents/agentic_coach.py` | [[Coach-and-QA-Accuracy]] |
| **Frontend SPA** | React/Vite UI, WebGL `ParticleAgent`, `AgentChatTranscript`, Chennai company presets | `frontend/src/App.tsx` | [[Frontend-Architecture]] |
| **DevOps & AWS** | Docker containerization, AWS CodeBuild → ECR, Free Tier EC2 + shared RDS + CloudFront | `Dockerfile.backend` | [[AWS-Free-Tier-Deployment]] |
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

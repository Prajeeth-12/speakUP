---
module: dashboard
path: 00-Dashboard
keywords: quick-reference, commands, setup, debugging, aws
---

# Quick Reference

#dashboard #quick-reference

## Key Commands

| Action | Command |
|---|---|
| Run backend locally | `$env:PYTHONPATH="."; backend\venv\Scripts\python.exe -m uvicorn backend.main:app --host 127.0.0.1 --port 8000` |
| Run frontend locally | `cd frontend; npm run dev -- --port 5173` |
| Typecheck + build + leak check | `cd frontend; npx tsc --noEmit; npm run build` (runs `scripts/verify-prod-bundle.mjs`) |
| Python lint (CI parity) | `ruff check backend/` |
| Python syntax check | `backend\venv\Scripts\python.exe -m py_compile backend/main.py` |
| Check live prod health + router | `curl https://speakup.prajeeth.tech/health` |
| Check GitHub Actions CI/CD | `gh run list --repo Prajeeth-12/speakUP --limit 5` |
| Trigger full CI/CD deploy | `git push origin main` (auto-runs checks, S3/CF sync, ECR build & EC2 SSM rollout) |

## Important File Locations

| File / Directory | Purpose | Note |
|---|---|---|
| `backend/main.py` | FastAPI app wiring, CORS, `/health`, startup warmup | [[System-Architecture]] |
| `backend/api/auth_api.py` | HS256 JWT issue/verify, `/auth/*`, preferences | [[Auth-and-Ownership]] |
| `backend/api/resumes.py` | `/resumes/parse`, `GET/DELETE /resumes/{user_id}` | [[Resume-and-Claim-Engine]] |
| `backend/services/resume_intelligence.py` | Structured skill/project/claim extraction + HMAC LRU cache | [[Resume-and-Claim-Engine]] |
| `backend/agents/interviewer.py` | `InterviewerAgent`, Topic Budget, Max-2-Retry guard, `ClaimTracker` | [[Interviewer-and-Orchestrator]] |
| `backend/agents/orchestrator.py` | `AgentSessionManager`, `stream_voice_reply`, async coach & summary | [[Interviewer-and-Orchestrator]] |
| `backend/api/speech_api.py` | WebSocket `/api/speech-to-text/stream`, Deepgram STT/TTS pipeline | [[Voice-Streaming-API]] |
| `backend/agents/agentic_coach.py` | Post-interview `qa_evaluations`, rubric scores, study resources | [[Coach-and-QA-Accuracy]] |
| `backend/database/scorecard_store.py` | Cross-dialect PostgreSQL + SQLite `candidate_scorecards` store | [[Data-and-Schema-Flow]] |
| `frontend/src/components/InterviewSession.tsx` | Live mic-only cockpit, right-side `ParticleAgent`, reactive modes | [[Frontend-Architecture]] |
| `backend/services/llm_service.py` | Decoupled dual-LLM router (`gemini-3.1-flash-lite` SSE `_stream()` + Groq failover) | [[Interviewer-and-Orchestrator]] |
| `backend/services/gemini_live_service.py` | Opt-in `Gemini 2.5 Flash Native Audio Dialog` (`BidiGenerateContent`) probe helper | [[Voice-Streaming-API]] |
| `frontend/src/config/api.ts` | Single source of truth for same-origin REST/WS URLs (zero localhost fallbacks) | [[Frontend-Architecture]] |
| `frontend/scripts/verify-prod-bundle.mjs` | Build guardrail failing `npm run build` if any `localhost:<port>` leaks into `dist/` | [[Frontend-Architecture]] |
| `.github/workflows/deploy.yml` | Full CI/CD for `Prajeeth-12/speakUP` (`backend-checks`, `frontend-checks`, S3/CF, ECR/EC2 SSM) | [[AWS-Free-Tier-Deployment]] |

## Common Debugging Cheatsheet

| Symptom | Where to Look | → Note |
|---|---|---|
| Voice turns heard in audio but missing in chat | Verify `InterviewSession.tsx` passes `liveMessages` (not parent `messages`) to `CockpitChatStream` | [[Frontend-Architecture]] |
| AI repeats the same question 3+ times | Check `consecutive_repeat_count` & `is_repeated_question()` in `backend/agents/interviewer.py` | [[Interviewer-and-Orchestrator]] |
| Scorecard shows `0.0` or missing Q&A accuracy | Inspect `FINAL_SUMMARY_TEMPLATE` in `backend/agents/templates/coach_templates.py` & `_update_scorecard_async` in `backend/api/agent_api.py` | [[Coach-and-QA-Accuracy]] |
| `/profile` claims stay `Untested` after interview | Check claim sync block inside `_update_scorecard_async` in `backend/api/agent_api.py` | [[Resume-and-Claim-Engine]] |
| WebSocket drops after 60s in production | Verify `speakup-alb` `idle_timeout.timeout_seconds=3600` and CloudFront `AllViewer` origin request policy | [[AWS-Free-Tier-Deployment]] |
| Live container error on EC2 | Run `sudo docker logs --tail 50 speakup-backend` on `i-02e3f969dd266bfaa` via AWS SSM | [[AWS-Free-Tier-Deployment]] |

## Related Notes
- [[00-SpeakUP-MOC]]
- [[System-Architecture]]
- [[AWS-Free-Tier-Deployment]]

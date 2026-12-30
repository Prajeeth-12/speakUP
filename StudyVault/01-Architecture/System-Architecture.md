---
module: architecture
path: 01-Architecture
keywords: architecture, HLD, LLD, patterns, scalability, speakup
---

# System Architecture (★★★)

#arch-hld #pattern-repository #pattern-strategy #pattern-adapter

## Plain-Then-Tech Explanation

1. **Separated the live voice call from the heavy grading report**
   * *Plain English*: During a live interview, speed matters most — waiting 10 seconds for a reply ruins the conversation. So our live voice path focuses only on listening, thinking of the next question, and speaking back quickly, while all heavy grading, right-or-wrong fact checking, and study-plan generation happen quietly in the background after you hang up.
   * *Technical*: `backend/api/speech_api.py` streams audio over `/api/speech-to-text/stream` directly into `AgentSessionManager.stream_voice_reply()` (`backend/agents/orchestrator.py`), offloading per-turn coaching via `threading.Thread(..., daemon=True)` and running `CoachAgent.generate_final_summary_with_resources()` asynchronously via `asyncio.to_thread()` after `POST /interview/end` returns HTTP 200 in `~16ms`.

2. **Kept the AI interviewer's brain deterministic while letting the language model phrase the speech**
   * *Plain English*: Instead of letting the AI wander randomly or repeat the same question six times, we built a rule-based manager underneath it that tracks time, topic balance, resume claims, and retry limits. The AI model only writes the natural spoken words inside those strict boundaries.
   * *Technical*: `InterviewerAgent` (`backend/agents/interviewer.py`) combines `InterviewTimeManager`, `AdaptiveDepthEngine`, `ClaimTracker`, a 4-pillar Topic Budget (`35% Resume / 30% DSA / 20% LLD / 15% Behavioral`), and a hard `consecutive_repeat_count >= 2` anti-repetition safety net before injecting structured state into `INTERVIEWER_SYSTEM_PROMPT`.

3. **Put one single secure front door in front of both the website and the live voice server**
   * *Plain English*: Browsers block microphone access unless a website is encrypted, and they block secure pages from calling unencrypted servers. By putting one global content network in front of both our website files and our backend server, everything shares one trusted encrypted address with zero browser warnings.
   * *Technical*: CloudFront distribution `E3CS50MTTACR5O` (`https://speakup.prajeeth.tech`, ACM TLS 1.2 in `us-east-1`) routes default `/*` to private S3 (`speakup-frontend-582433957876` via OAC) and dynamic/WebSocket paths (`/auth/*`, `/interview/*`, `/resumes/*`, `/api/*`, `/health`) to `speakup-alb` (`idle_timeout=3600s`) → EC2 `i-02e3f969dd266bfaa:8001` → RDS PostgreSQL `levelup-postgres/speakup`.

## High-Level Architecture (HLD)

```text
+-----------------------------------------------------------------------+
|  Browser (React 18 SPA + WebGL ParticleAgent + Mic 16kHz PCM)         |
+-----------------------------------+-----------------------------------+
                                    | HTTPS & WSS (same-origin)
                                    v
+-----------------------------------------------------------------------+
|  Amazon CloudFront (E3CS50MTTACR5O — https://speakup.prajeeth.tech)   |
|  - /* (Static SPA) -----------------> Private S3 Bucket (OAC)         |
|  - /auth/*, /interview/*, /api/* ---> Application Load Balancer (ALB) |
+-----------------------------------+-----------------------------------+
                                    | HTTP:8001 (3600s WS idle timeout)
                                    v
+-----------------------------------------------------------------------+
|  FastAPI Container (speakup-backend on EC2 t3.micro + 2GB Swap)       |
|  +-----------------------+  +-------------------+  +----------------+ |
|  | Routers (api/)        |  | Orchestrator &    |  | Async Coach &  | |
|  | auth, resumes,        |->| InterviewerAgent  |  | Eval Worker    | |
|  | agent_api, speech_api |  | (Topic + Claims)  |  | (Background)   | |
|  +-----------------------+  +---------+---------+  +-------+--------+ |
+-------------------------+-------------+--------------------+----------+
                          |             |                    |
           PostgreSQL 5432|    WSS/HTTP |                    | HTTP
                          v             v                    v
               +----------------+  +-----------+     +---------------+
               | RDS PostgreSQL |  | Deepgram  |     | Groq LLM API  |
               | (speakup DB)   |  | Nova-3 &  |     | (gpt-oss-120b)|
               +----------------+  | Aura-2    |     +---------------+
                                   +-----------+
```

## Layered LLD & Design Patterns

| Layer | Directory | Pattern Used | Responsibility |
|---|---|---|---|
| **API / Transport** | `backend/api/` | Controller / Dependency Injection | JWT validation, owner checks, Pydantic request/response, WS framing |
| **Orchestration** | `backend/agents/` | Facade + State Machine | `AgentSessionManager` coordinates `InterviewerAgent`, `AgenticCoachAgent`, `EventBus` |
| **Domain Services** | `backend/services/` | Strategy + Adapter | `AdaptiveDepthEngine`, `CandidateIntelligenceProfile`, `LLMService`, `SessionStore` |
| **Persistence** | `backend/repositories/`, `backend/database/` | Repository Pattern | Isolates SQLAlchemy queries (`ResumeRepository`, `scorecard_store.py`) from business logic |

## Related Notes
- [[00-SpeakUP-MOC]]
- [[Request-and-Voice-Flow]]
- [[Data-and-Schema-Flow]]
- [[AWS-Free-Tier-Deployment]]

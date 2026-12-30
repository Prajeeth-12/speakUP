---
module: exercises
path: 08-Exercises
keywords: practice, onboarding, faang, system-design, debugging, trace
---

# SpeakUP — FAANG Defense & Onboarding Exercises

#practice #onboarding #arch-hld #module-interviewer #module-voice #module-resume #module-evaluation #module-devops

> Active-recall drills for both onboarding into the codebase and defending SpeakUP's architecture, LLD, DBMS, and AWS design in FAANG SDE Intern interviews. Try answering before expanding each fold!

## Related Modules
- [[System-Architecture]]
- [[Request-and-Voice-Flow]]
- [[Auth-and-Ownership]]
- [[Resume-and-Claim-Engine]]
- [[Interviewer-and-Orchestrator]]
- [[Voice-Streaming-API]]
- [[Coach-and-QA-Accuracy]]
- [[Frontend-Architecture]]
- [[AWS-Free-Tier-Deployment]]

---

## Part 1: Voice Pipeline & Streaming Latency (5 Exercises)

### Exercise 1 — Code Reading [trace]
> Trace what happens from the moment a user presses `Space` (or clicks **Finish turn**) until the AI's voice starts playing from the speaker. List the files and functions in order.

> [!answer]- View Answer
> 1. `frontend/src/components/InterviewSession.tsx` → keyboard listener / button calls `finishAnswer()`.
> 2. `frontend/src/hooks/useVoiceFirstInterview.ts` → `finishAnswer()` calls `speechRef.current.sendEndOfTurn()`, appends the user bubble to `voiceMessages`, and sets `turnState = 'ai'` immediately.
> 3. `backend/api/speech_api.py` → `audio_receiver()` receives `{"type": "client_turn_complete"}` and pushes `pending_transcript[0]` into `transcript_queue`.
> 4. `backend/api/speech_api.py` → `llm_tts_processor()` evaluates `AdaptiveDepthEngine`, saves the user turn, and starts `session_manager.stream_voice_reply()` in a worker thread.
> 5. `backend/agents/orchestrator.py` → `stream_voice_reply()` fires `_generate_coaching_feedback()` on a daemon thread, streams tokens from Groq (`llm.stream()`), and yields Sentence #1 as soon as `.`, `?`, or `!` arrives.
> 6. `backend/api/speech_api.py` → pipes Sentence #1 immediately to `deepgram_tts_stream(sent)`, base64-encodes PCM chunks into `ws_send_queue`, and logs `ttfa_ms`.
> 7. `frontend/src/utils/streamingAudioPlayer.ts` → `playChunk(b64)` decodes 16kHz PCM and triggers `audioPlaying = true`, switching `ParticleAgent` to `speaking`.

### Exercise 2 — System Design Defense [extend]
> A FAANG interviewer asks: *"Why didn't you just use the browser's Web Speech API or a direct Speech-to-Speech audio LLM?"* Give a crisp 30-second engineering defense.

> [!answer]- View Answer
> - **Why not browser Web Speech API:** Inconsistent across browsers, fails on technical terms (B-Tree, FastAPI, Kafka), and lacks deterministic VAD/turn control.
> - **Why Chained Streaming (`Deepgram Nova-3 STT → Text Groq LLM → Sentence-Pipelined Aura-2 TTS`) over Direct Audio-to-Audio LLM:** Sentence pipelining already hits `~1.1–1.4s` TTFA (natural conversational pacing), while keeping our probing rules (`Topic Budget`, `Max-2-Retry Guard`, `ClaimTracker`) 100% deterministic and guaranteeing verbatim transcript alignment for evidence-grounded grading (`claim_audit` & `qa_evaluations`).

### Exercise 3 — Debugging [debug]
> A user hears the AI interviewer talking over audio, but their live chat panel only shows the opening greeting and never displays their spoken words or AI follow-ups. Where is the bug?

> [!answer]- View Answer
> 1. Check `frontend/src/components/InterviewSession.tsx`: verify it destructures `messages: liveMessages` from `useVoiceFirstInterview(...)` and passes `messages={liveMessages}` (NOT the parent prop `messages`, which only contains the initial REST intro!) to `<CockpitChatStream>`.
> 2. Verify `useVoiceFirstInterview.ts` merges `allMessages = [...sessionData.messages, ...voiceMessages]`.

### Exercise 4 — Debugging [debug]
> Live voice interviews disconnect cleanly after exactly 60 seconds of silence in production on AWS. Where do you check first?

> [!answer]- View Answer
> 1. Check `speakup-alb` attribute `idle_timeout.timeout_seconds` — AWS ALB defaults to `60s`; we raised it to `3600s` (`1 hour`) for long voice WebSockets.
> 2. Check `Dockerfile.backend` uvicorn flags (`--ws-ping-interval 20 --ws-ping-timeout 20`) and frontend `KeepAlive` frames every 5s.
> 3. Check CloudFront behavior for `/api/*`: ensure `OriginRequestPolicyId` is `AllViewer` (`216adef6-5c7f-47e4-b989-5492eafa07d3`) so WebSocket `Upgrade` / `Connection` headers pass through.

### Exercise 5 — Configuration [config]
> How would you change the default AI interviewer voice from Asteria to Orion for new users?

> [!answer]- View Answer
> - Backend default: update `DEEPGRAM_VOICE=aura-2-orion-en` in `/etc/speakup.env` (EC2) and `infra/ecs-task-definition.json`.
> - Frontend default: update `DEFAULT_INTERVIEW_PREFERENCES.voice` in `frontend/src/types/preferences.ts`.

---

## Part 2: Interviewer Agent, Probing & Anti-Repetition (5 Exercises)

### Exercise 6 — Code Reading [trace]
> Trace how SpeakUP prevents the AI from repeating the same DSA question 6 turns in a row when a candidate dodges it.

> [!answer]- View Answer
> 1. `backend/agents/interviewer.py` → `record_turn("assistant", text)` calls `is_repeated_question(text)`, which extracts content tokens from the question sentence and compares overlap (`>= 0.55`) against `_recent_question_tokens[-2:]`.
> 2. If repeated, `consecutive_repeat_count` increments; once `>= 2`, `get_system_prompt()` injects a `CRITICAL ANTI-REPETITION RULE` instructing the LLM to pivot to `next_recommended_pillar()`.
> 3. As a hard deterministic backup, `backend/agents/orchestrator.py` checks `interviewer.consecutive_repeat_count >= 2 and interviewer.is_repeated_question(ai_text)` after `llm.invoke()` and regenerates once with an explicit hard-pivot prompt.

### Exercise 7 — Code Reading [trace]
> How does `InterviewerAgent` balance Resume, DSA, LLD, and Behavioral questions across a 7-minute vs. 15-minute interview?

> [!answer]- View Answer
> `next_recommended_pillar()` in `backend/agents/interviewer.py` reads `InterviewTimeManager.get_time_context().progress_percentage` (`0–35%` Resume, `35–65%` DSA, `65–85%` LLD, `85–100%` Behavioral) and picks the pillar with the lowest `_pillar_counts` in that time window so every session achieves balanced rubric coverage regardless of total duration.

### Exercise 8 — Debugging [debug]
> Turn 1 of every new interview takes ~7 seconds while Turns 2–10 take ~2.8 seconds. What caused this and how is it prevented?

> [!answer]- View Answer
> 1. Cause: Lazy initialization of `SearchService` and `AgenticCoachAgent` happened synchronously on Turn 1, plus `_generate_coaching_feedback()` ran synchronously before the interviewer LLM.
> 2. Fix: `POST /interview/start` (`backend/api/agent_api.py`) fires `asyncio.create_task(asyncio.to_thread(session_manager._get_coach))` to pre-warm asynchronously, and `orchestrator.py` runs `_generate_coaching_feedback()` on a background daemon thread across all paths.

### Exercise 9 — Configuration [config]
> How do you add a 7th Chennai recruiting company preset (e.g., `Freshworks · SDE`) to `/home` and `/interview`?

> [!answer]- View Answer
> 1. Add the official vector brand mark to `frontend/src/components/ui/company-logo.tsx`.
> 2. Add a new `InterviewPreset` entry (title, company, duration, style, difficulty, focusAreas, rubric jobDescription) in `frontend/src/data/interviewPresets.ts`. Both `CandidateHomePage.tsx` and `Index.tsx` render dynamically from `INTERVIEW_PRESETS`.

### Exercise 10 — Extension [extend]
> How would you make the frontend automatically display an "Interview Complete — View Scorecard" banner when the interviewer wraps up early?

> [!answer]- View Answer
> `backend/agents/orchestrator.py` already sets `response_type: "closing"` when `interviewer.should_end_interview()` or closing phrases match. Forward `response_type` on the WebSocket `transcript` event in `speech_api.py`, expose `isClosing` from `useVoiceFirstInterview.ts`, and render a non-intrusive CTA banner above the bottom mic bar in `InterviewSession.tsx`.

---

## Part 3: Resume Intelligence & Evaluation Accuracy (5 Exercises)

### Exercise 11 — Code Reading [trace]
> Trace the full end-to-end **Claim Progress Loop** across `/profile` → `/interview` → `/scorecards` → `/profile`.

> [!answer]- View Answer
> 1. `/profile`: User uploads PDF/DOCX/TXT or pastes text → `POST /resumes/parse` (`backend/api/resumes.py`) extracts skills/projects/claims via `extract_candidate_intelligence()` and saves `ResumeClaim` + `ResumeClaimItem` (`verification_status='untested'`).
> 2. `/interview`: `Index.tsx` auto-fetches `GET /resumes/{user.id}` (`raw_text`) and attaches it; `POST /interview/start` hydrates prior `resume_claim_items` statuses into `InterviewerAgent.claim_tracker` via `sync_prior_claim_statuses()`.
> 3. `/interview/end`: `_generate_final_coaching_summary()` runs `audit_claims_against_turns()` producing verbatim turn-cited verdicts (`verified`, `surface_level`, `challenged`, `untested`).
> 4. `_update_scorecard_async()` (`backend/api/agent_api.py`) saves `claim_audit` into `candidate_scorecards` AND writes each updated `verification_status` back to `resume_claim_items`, so `/profile` immediately turns verified claims green!

### Exercise 12 — Debugging [debug]
> After ending an interview, `GET /interview/scorecard/history` returns `overall_score: 0.0` or crashes on local SQLite with `unrecognized token: ":"`. What are the two root causes?

> [!answer]- View Answer
> 1. `0.0` score: `FINAL_SUMMARY_TEMPLATE` (`backend/agents/templates/coach_templates.py`) must explicitly request `overall_score` and `dimension_scores`, AND `_update_scorecard_async()` must run *after* `final_summary` finishes (in `get_final_summary_status` when `needs_database_save` is flushed), not before the background task completes.
> 2. SQLite `:` crash: PostgreSQL-only casts (`user_id::text`, `CAST(... AS uuid/jsonb)`, `NOW()`) fail on SQLite — fixed in `backend/database/scorecard_store.py` by branching on `db.bind.dialect.name == "sqlite"`.

### Exercise 13 — Code Reading [trace]
> How does SpeakUP evaluate whether a candidate's **non-resume** technical answers (like DSA complexity or SQL indexing) were right or wrong without slowing down the interview?

> [!answer]- View Answer
> During the live interview, `INTERVIEWER_SYSTEM_PROMPT` challenges obvious mistakes immediately in 1 sentence (0 extra LLM calls). After `POST /interview/end` returns in `~16ms`, `_generate_final_summary_background()` runs `FINAL_SUMMARY_TEMPLATE` in `asyncio.to_thread()` to produce `qa_evaluations[]` (`category`, `verdict`: `correct`/`partially_correct`/`incorrect`/`skipped`, `score`, `explanation`), persists it in `candidate_scorecards.dimension_scores`, and displays it in both `PostInterviewReport.tsx` and `ScorecardView.tsx`.

### Exercise 14 — Configuration [config]
> Where do you customize how resume metrics (like `42%` vs `10k`) are turned into pre-interview follow-up questions on `/profile`?

> [!answer]- View Answer
> Edit `_default_verification_questions()` in `backend/services/resume_intelligence.py` (which uses `_truncate_word_boundary()` and branches on `re.search(r"(?:k|qps|rps|\+)$", m0)` to ask load-testing questions for scale metrics vs. benchmark questions for percentage/latency improvements).

### Exercise 15 — Extension [extend]
> How would you add a **"Practice Unverified Claims"** button on `/profile` that launches a focused 10-minute session targeting only `untested` or `surface_level` claims?

> [!answer]- View Answer
> Pass `?focus=unverified&duration=10` to `/interview` from `ProfilePage.tsx`, forward `focus_mode` in `InterviewStartRequest`, and filter `ClaimTracker.next_target_claim()` to prioritize claims whose DB status is `untested` or `surface_level` while weighting the Topic Budget to `70% Resume Deep-Dive`.

---

## Part 4: Security, Auth & AWS Production DevOps (5 Exercises)

### Exercise 16 — Security Defense [debug]
> A reviewer says: *"You removed Admin and Faculty roles and only have one `user` role — doesn't that mean any user can read another user's resume or scorecard?"* How do you prove otherwise?

> [!answer]- View Answer
> Single role != single authorization boundary. Every protected FastAPI endpoint validates the HS256 JWT (`Depends(get_current_user)`) and checks resource ownership: `backend/api/resumes.py` verifies `str(user["id"]) == str(user_id)` (HTTP 403 otherwise), `backend/api/agent_api.py` calls `_assert_session_owner()` on every session operation, and `GET /interview/scorecard/history` scopes SQL strictly to `WHERE user_id = :uid` from the verified JWT `sub`.

### Exercise 17 — Architecture [trace]
> Trace the exact network hops for `wss://speakup.prajeeth.tech/api/speech-to-text/stream` in production AWS.

> [!answer]- View Answer
> 1. DNS (`OrderBox`) resolves `speakup.prajeeth.tech` (`CNAME`) → `d110efsyfw17dl.cloudfront.net`.
> 2. CloudFront (`E3CS50MTTACR5O`) terminates TLS 1.2 using the `us-east-1` ACM cert and matches path behavior `/api/*` (`CachingDisabled` + `AllViewer`).
> 3. CloudFront forwards the WebSocket upgrade to `speakup-alb` (`speakup-alb-sg`, `idle_timeout=3600s`).
> 4. `speakup-alb` forwards to `speakup-ec2-tg` → `i-02e3f969dd266bfaa:8001` (`levelup-ec2-sg` allows `:8001` only from `speakup-alb-sg`).
> 5. Docker container `speakup-backend` (`uvicorn` on `:8000`) validates `?token=<jwt>` and opens a streaming WebSocket to Deepgram `nova-3`.

### Exercise 18 — Debugging [debug]
> During our first AWS CodeBuild run, `docker build` failed with `"/backend": not found` even though `speakup-src.zip` contained all 172 backend files. Why?

> [!answer]- View Answer
> Windows PowerShell 5.1's `Compress-Archive` writes Windows backslashes (`backend\requirements.txt`) into ZIP entry names. Linux `unzip` inside CodeBuild treated backslashes as literal filename characters instead of directory separators. Zipping with Python's `zipfile` and `.replace('\\', '/')` fixed it immediately.

### Exercise 19 — Cost Optimization [config]
> How did we cut combined AWS cost for `levelup.prajeeth.tech` + `speakup.prajeeth.tech` from ~\$33/month down to ~\$0/month without downtime?

> [!answer]- View Answer
> 1. Added a `2.0 GiB` swapfile on existing Free Tier EC2 `i-02e3f969dd266bfaa` (`t3.micro`).
> 2. Created an isolated `speakup` database inside existing Free Tier RDS `levelup-postgres` (`db.t4g.micro`).
> 3. Ran `speakup-backend` Docker container on EC2 `:8001` (`levelup-backend` untouched on `:8000`), switched `speakup-alb` to `speakup-ec2-tg`, verified both apps `HTTP 200`, then deleted ECS Fargate (~\$19/mo), 2nd RDS `speakup-db` (~\$14/mo), and Secrets Manager `speakup/prod` (\$0.40/mo).

### Exercise 20 — Horizontal Scaling [extend]
> How would you scale SpeakUP from 1 EC2 (`t3.micro`) to 10,000 concurrent users when traffic grows?

> [!answer]- View Answer
> 1. Re-enable ECS Fargate (`infra/ecs-task-definition.json`) with target-tracking auto-scaling (`2+` tasks) behind `speakup-alb` with sticky sessions enabled.
> 2. Introduce **ElastiCache Redis** so `ThreadSafeSessionRegistry` and `SessionStore` live in shared memory rather than per-container RAM (enabling seamless mid-interview WS reconnects across any task).
> 3. Move post-interview `CoachAgent` (`qa_evaluations` + `claim_audit` + Serper search) onto an **Amazon SQS** worker pool so heavy evaluation bursts never compete with live voice WebSocket CPU.
> 4. Upgrade RDS PostgreSQL to Multi-AZ with read replicas and store secrets in AWS SSM Parameter Store / Secrets Manager.

---
module: resume-intelligence
path: backend/services/resume_intelligence.py
keywords: resume, claims, extraction, verification, caching, profile
---

# Resume Intelligence & Claim Engine (★★★)

#module-resume #api-rest #pattern-repository

## Plain-Then-Tech Explanation

1. **Upload your resume once, and every interview automatically knows your real projects**
   * *Plain English*: Instead of re-uploading your resume before every practice session, you save it once in your Resume hub. We pull out your skills, numbered projects, and specific bold claims — plus 1–2 likely grill questions per claim — and automatically attach that saved resume to every interview you start.
   * *Technical*: `ProfilePage.tsx` extracts text (via `api.uploadResumeFile` for PDF/DOCX or `File.text()` for TXT/paste) and posts it to `POST /resumes/parse` (`backend/api/resumes.py`). `extract_candidate_intelligence()` parses skills, projects, metrics, and word-boundary `verification_questions`, persists them via `ResumeRepository.save_parsed_resume()`, and `frontend/src/pages/Index.tsx` auto-loads `raw_text` from `GET /resumes/{user_id}` on mount.

2. **Closing the loop between interviews and your Resume hub**
   * *Plain English*: Mentioning a project name does not prove you built it — you have to defend the technical details out loud. After every interview, our auditor checks your spoken answers against each resume claim, marks them as Verified, Surface-level, or Challenged, and updates your Resume page so your next interview skips what you already proved and grills you on the remaining gaps.
   * *Technical*: `audit_claims_against_turns()` (`backend/services/evaluation/claim_auditor.py`) matches student turns against claim tokens, checks `_DEPTH_MARKERS` and `_CONTRADICTION_MARKERS`, cites word-boundary verbatim quotes, and `_update_scorecard_async()` (`backend/api/agent_api.py`) writes the statuses back to `resume_claim_items`. On the next `POST /interview/start`, `InterviewerAgent.sync_prior_claim_statuses()` hydrates those DB statuses into `ClaimTracker`.

## Purpose
Transforms unstructured PDF/DOCX/TXT resumes into a structured `CandidateIntelligenceProfile` (skills, projects, claims, metrics, and targeted follow-up questions) and maintains a live verification lifecycle (`untested → introduced → surface_level → verified / challenged`) across sessions.

## Key Files

| File | Role |
|---|---|
| `backend/api/resumes.py` | `POST /resumes/parse`, `GET /resumes/{user_id}`, `DELETE /resumes/{user_id}`, `POST /resumes/{user_id}/audit` |
| `backend/services/resume_intelligence.py` | `extract_candidate_intelligence()`, HMAC-SHA256 LRU cache, `build_candidate_jd_brief()`, smart metric questions |
| `backend/services/evaluation/claim_auditor.py` | `extract_structured_claims()`, numbered-project detection, `audit_claims_against_turns()`, word-boundary `_verbatim_quote()` |
| `backend/repositories/resume_repo.py` | `ResumeRepository` persisting `ResumeClaim` and normalized `ResumeClaimItem` rows |
| `frontend/src/pages/ProfilePage.tsx` | Resume & Claims hub (active bar, Skills/Projects cards, claim status pills + follow-up questions) |

## Public Interface

| Export / Endpoint | Type | Description |
|---|---|---|
| `POST /resumes/parse` | REST | Parses resume text, persists skills/projects/claims, returns structured intelligence |
| `GET /resumes/{user_id}` | REST | Returns `raw_text`, `skill_items`, `project_items`, and `claim_items` merged with DB `verification_status` |
| `DELETE /resumes/{user_id}` | REST | Owner-checked deletion of saved resume and claim items |
| `extract_candidate_intelligence(text)` | Function | Cached structured extraction with prompt-injection sanitization |

## Internal Flow

```text
Resume Upload (PDF/DOCX/TXT/Paste)
  |
  v
extract_candidate_intelligence() [HMAC-SHA256 LRU Cache (256 entries)]
  |-- Skills (categorized + proficiency_evidence)
  |-- Projects (numbered & keyword headers)
  |-- Claims + Metrics (42% -> benchmark Q; 10k -> load-test Q)
  v
ResumeRepository.save_parsed_resume() -> PostgreSQL (resume_claims + resume_claim_items)
  |
  +--> GET /resumes/{user_id} ---------> /profile UI & /interview auto-attach
  +--> POST /interview/start ----------> sync_prior_claim_statuses() -> ClaimTracker
  +--> POST /interview/end ------------> audit_claims_against_turns() -> DB status sync
```

## Dependencies
| Direction | Module / Service | Via |
|---|---|---|
| **Uses** | `backend/repositories/resume_repo.py`, `backend/rag/pre_validator.py` | DB persistence & injection sanitization |
| **Used by** | `InterviewerAgent`, `AgentSessionManager`, `ProfilePage.tsx`, `Index.tsx` | Auto-attach & claim-grounded probing |

## Configuration
| Env Var / Constant | Purpose | Default |
|---|---|---|
| `PARSER_VERSION` / `SCHEMA_VERSION` | Cache-key versioning in `resume_intelligence.py` | `v2.0` / `2026-12-v2` |
| `_MAX_CACHE_ENTRIES` | Bounded in-memory LRU cache size | `256` |

## Testing
- Run: Live verification via `POST /resumes/parse` + `GET /resumes/{user_id}` confirming multi-project detection, word-boundary questions, and post-interview `verified` status sync.

## Related Notes
- [[00-SpeakUP-MOC]]
- [[Data-and-Schema-Flow]]
- [[Interviewer-and-Orchestrator]]
- [[Coach-and-QA-Accuracy]]

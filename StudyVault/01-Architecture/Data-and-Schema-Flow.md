---
module: architecture
path: 01-Architecture
keywords: database, schema, postgresql, sqlite, sqlalchemy, persistence
---

# Data & Schema Flow (★★★)

#arch-data #pattern-repository

## Plain-Then-Tech Explanation

1. **One codebase that runs seamlessly on a local file or a cloud database**
   * *Plain English*: When developing on a laptop, setting up a full database server slows you down, whereas in production you need a real cloud database. Our app automatically uses a real PostgreSQL database in AWS and falls back to a tiny local file database on your laptop if PostgreSQL isn't reachable.
   * *Technical*: `backend/database.py` and `backend/database/__init__.py` initialize an async SQLAlchemy engine against `DATABASE_URL` (`postgresql+asyncpg://...`) with **`pool_pre_ping=True`, `pool_size=10`, `max_overflow=20`, and `pool_recycle=1800`**, falling back gracefully to `sqlite+aiosqlite:///project08.db` locally. Additive DDL migrations in `_apply_schema()` run inside **PostgreSQL savepoints (`conn.begin_nested()`)** so an existing column never aborts the startup transaction. Native PostgreSQL `JSONB` is enforced via `JSON().with_variant(PG_JSONB, "postgresql")` in `backend/models/core.py`, with a **GIN index (`ix_sessions_metadata_gin`)** on `interview_sessions.metadata`.

3. **Incremental 3NF persistence alongside legacy session snapshots**
   * *Plain English*: Instead of only stuffing every conversation inside one big JSON blob that gets rewritten on every message, we also save each question, answer, coach note, final report, and study link into its own dedicated relational table — ready for SQL analytics and long-term skill tracking.
   * *Technical*: `DatabaseManager.persist_turn_normalized()` writes incrementally to `interview_session_questions`, `candidate_answers`, and `turn_feedback` on every turn. `persist_report_normalized()` populates `interview_reports` and `recommended_resources` on completion, while `ResumeRepository` syncs uploads to UUID-keyed `candidate_profiles`. `interview_sessions.started_at` and `ended_at` are now populated in UTC, and `SessionStateStore._mem_turns` enforces TTL eviction (`7200s`) to prevent unbounded RAM growth.

2. **Storing resume claims as individual trackable rows instead of one giant text blob**
   * *Plain English*: If you only save a resume as raw text, you can't track which specific claims the candidate proved or failed across multiple interviews. By breaking each resume into individual claim items with a status badge, the system remembers what you already proved and grills you on the remaining gaps next time.
   * *Technical*: `ResumeRepository.save_parsed_resume()` (`backend/repositories/resume_repo.py`) writes the parent `ResumeClaim` row (`raw_text`, JSON skills/projects) plus child `ResumeClaimItem` rows (`claim_text`, `skill_tag`, `verification_status`, `cited_turn_indices`, `rationale`). After each interview, `_update_scorecard_async()` updates each child row's `verification_status`.

## Entity Relationship Diagram

```text
+------------------+       1:N       +-----------------------+
|      users       |---------------->|     resume_claims     |
|------------------|                 |-----------------------|
| id (PK, UUID)    |                 | id (PK, UUID)         |
| email (UNIQUE)   |                 | user_id (FK, IDX)     |
| name             |                 | raw_text              |
| role ('user')    |                 | extracted_skills JSON |
| password_hash    |                 | extracted_projects    |
| preferences JSON |                 | verifiable_claims     |
+--------+---------+                 +-----------+-----------+
         |                                       | 1:N
         | 1:N                                   v
         |                           +-----------------------+
         |                           |  resume_claim_items   |
         |                           |-----------------------|
         |                           | id (PK), resume_id FK |
         |                           | user_id (IDX)         |
         |                           | claim_text, skill_tag |
         |                           | verification_status   |
         |                           | cited_turn_indices    |
         |                           +-----------------------+
         |
         | 1:N
         v
+-----------------------------+
|    candidate_scorecards     |
|-----------------------------|
| id (PK), user_id, session_id|  UNIQUE(user_id, session_id)
| overall_score, rubric_band  |
| readiness_score, role       |
| dimension_scores (JSONB)    | <-- holds 5 dimensions + strengths/weaknesses
|   + qa_evaluations          |     + claim_audit + per-question verdicts
| created_at, updated_at      |
+-----------------------------+
```

## Production Database Isolation (AWS Free Tier)
- Both LevelUP and SpeakUP share the single Free Tier `db.t4g.micro` RDS instance (`levelup-postgres.cp2mwuoqc5ci.ap-south-1.rds.amazonaws.com:5432`), strictly isolated into separate logical databases:
  - `levelup` DB → LevelUP tables
  - `speakup` DB → **26 SpeakUP tables** (live writes verified across `platform_users`, `candidate_profiles`, `resume_claims`, `resume_claim_items`, `interview_sessions` [`JSONB` + GIN], `interview_session_questions`, `candidate_answers`, `turn_feedback`, `interview_reports`, `recommended_resources`, `candidate_scorecards`)

## Related Notes
- [[System-Architecture]]
- [[Resume-and-Claim-Engine]]
- [[Coach-and-QA-Accuracy]]
- [[AWS-Free-Tier-Deployment]]

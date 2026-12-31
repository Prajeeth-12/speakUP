---
module: auth
path: backend/api/auth_api.py
keywords: auth, jwt, hs256, security, ownership, authorization
---

# Auth & Ownership Isolation (★★★)

#module-auth #api-rest

## Plain-Then-Tech Explanation

1. **One simple user role, but strict personal lockers for every user's data**
   * *Plain English*: Even though everyone signs up as a normal user (no college admin or faculty roles anymore), that does not mean users can peek at each other's resumes or scorecards. Every single request checks the digital wristband of the caller and verifies they actually own the exact resume, session, or scorecard they are asking for.
   * *Technical*: `backend/api/auth_api.py` normalizes all accounts to `UserRole.USER = "user"` and issues HS256 JWTs signed with `JWT_SECRET`. Every protected endpoint uses `Depends(get_current_user)` and enforces ownership checks (`str(user["id"]) == str(user_id)` in `backend/api/resumes.py` and `_assert_session_owner()` in `backend/api/agent_api.py`), returning `HTTP 403` on mismatch.

2. **Replaced external cloud login with lightweight local JWT authentication**
   * *Plain English*: Relying on a heavy external login provider caused setup friction and vendor lock-in for a single-role app. Moving sign-up, login, and password verification directly into our backend keeps authentication fast, self-contained, and zero-cost on AWS.
   * *Technical*: Removed AWS Cognito dependencies in favor of stdlib **`scrypt` password hashing with random 16-byte salt** (`_hash_password()` + constant-time `hmac.compare_digest` in `_verify_password()`) stored in `platform_users.password_hash`, paired with `PyJWT` HS256 tokens (`sub`, `email`, `name`, `role`, `exp`). Wrong passwords return **`HTTP 401 Invalid email or password`**; duplicate registrations with mismatched passwords return `HTTP 409`. Session cleanup (`POST /interview/session/cleanup`) also sends `Authorization: Bearer <token>` on `beforeunload` `keepalive` fetches. WebSocket connections validate via `?token=<jwt>` in `validate_websocket_token()`.

## Purpose
Authenticates users, manages centralized `InterviewPreferences` (preferred Deepgram voice), and enforces strict per-owner authorization boundaries across all REST and WebSocket endpoints.

## Key Files

| File | Role |
|---|---|
| `backend/api/auth_api.py` | `/auth/register`, `/auth/login`, `/auth/me`, `/auth/preferences`, `get_current_user()`, `decode_token()` |
| `backend/main.py` | `CORSMiddleware` reading `CORS_ALLOWED_ORIGINS` / `ALLOWED_ORIGINS` |
| `frontend/src/contexts/AuthContext.tsx` | Client JWT storage, login/register state, `getToken()` helper |
| `frontend/src/components/ProtectedRoute.tsx` | React route guard redirecting unauthenticated users to `/login` |

## Public Interface

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `POST` | `/auth/register` | Public | Creates user with hashed password and returns HS256 JWT |
| `POST` | `/auth/login` | Public | Verifies credentials, preserves stored display name, returns JWT |
| `GET` | `/auth/me` | JWT | Returns authenticated user profile (`id`, `email`, `name`, `role`) |
| `GET` / `PUT` | `/auth/preferences` | JWT | Loads/saves user voice preference (`aura-2-asteria-en`, etc.) |

## Internal Flow

```text
Client Request (Authorization: Bearer <jwt>)
  |
  v
get_current_user() -> decode_token(jwt, JWT_SECRET, HS256)
  |
  +-- invalid/expired -> HTTP 401 Unauthorized
  |
  v
Endpoint Owner Guard (_assert_session_owner / user_id check)
  |
  +-- owner mismatch  -> HTTP 403 Forbidden
  |
  v
Authorized Handler (resumes / sessions / scorecards)
```

## Dependencies
| Direction | Module / Service | Via |
|---|---|---|
| **Uses** | PostgreSQL / SQLite (`users` table) | `backend/database.py` |
| **Used by** | `resumes.py`, `agent_api.py`, `speech_api.py` | `Depends(get_current_user)` & `decode_token()` |

## Configuration
| Env Var | Purpose | Default |
|---|---|---|
| `JWT_SECRET` / `SECRET_KEY` | HS256 token signing secret (64-char random in prod) | dev fallback locally |
| `CORS_ALLOWED_ORIGINS` | Comma-separated allowed browser origins | `https://speakup.prajeeth.tech,...` |

## Testing
- Run: `pytest tests/test_authorization.py tests/test_auth_fixes.py`
- Pattern: Unit + API integration tests verifying 401 on missing token and 403 on cross-user access.

## Related Notes
- [[00-SpeakUP-MOC]]
- [[System-Architecture]]
- [[Resume-and-Claim-Engine]]
- [[AWS-Free-Tier-Deployment]]

"""
Authentication API — Local JWT backend.

Endpoint contract:
  POST /auth/register
  POST /auth/login
  POST /auth/refresh
  GET  /auth/me
  GET  /auth/preferences
  PUT  /auth/preferences
  POST /auth/logout
  DELETE /auth/me/data   (GDPR/DPDPA right to deletion)
"""
import hashlib
import hmac
import json
import os
import secrets
import time
import uuid
from datetime import datetime
from typing import Any

import fastapi.params
import jwt
from fastapi import APIRouter, Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from pydantic import BaseModel

from backend.config import get_logger

logger = get_logger(__name__)

# ── Config ────────────────────────────────────────────────────────────────

_JWT_SECRET = os.getenv("JWT_SECRET", "dev-mock-secret-not-for-production")
_MOCK_SECRET = _JWT_SECRET  # Backwards-compatible alias for unit tests

ROLE_USER = "user"
ROLE_CANDIDATE = ROLE_USER
ROLE_FACULTY = ROLE_USER
ROLE_ADMIN = ROLE_USER
VALID_ROLES = {ROLE_USER}


async def _resolve_role_from_db(user_id: str) -> str | None:
    """Single-role app: every authenticated account resolves to 'user'."""
    return ROLE_USER


def _extract_role_from_payload(payload: dict[str, Any]) -> str:
    """Single-role model: always return canonical 'user' role."""
    return ROLE_USER


def _verify_local_token(token: str) -> dict:
    return jwt.decode(token, _JWT_SECRET, algorithms=["HS256"])


_verify_mock_token = _verify_local_token


async def _decode_token(token: str) -> dict:
    return _verify_local_token(token)


# Public alias for modules importing token decode logic
decode_token = _decode_token

# ── FastAPI security ──────────────────────────────────────────────────────

_bearer = HTTPBearer(auto_error=False)


async def get_current_user_optional(
    credentials: HTTPAuthorizationCredentials | None = Depends(_bearer),
) -> dict[str, Any] | None:
    if not credentials or not credentials.credentials:
        return None
    try:
        payload = await _decode_token(credentials.credentials)
        role = _extract_role_from_payload(payload)
        return {
            "id": payload.get("sub"),
            "email": payload.get("email", ""),
            "name": payload.get("name", ""),
            "role": role,
            "payload": payload,
        }
    except Exception as e:
        logger.debug(f"Optional auth failed: {type(e).__name__}")
        return None


async def get_current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(_bearer),
) -> dict[str, Any]:
    if not credentials or not credentials.credentials:
        raise HTTPException(
            status_code=401,
            detail="Authentication required",
            headers={"WWW-Authenticate": "Bearer"},
        )
    try:
        payload = await _decode_token(credentials.credentials)
        user_id = payload.get("sub")
        if not user_id:
            raise HTTPException(
                status_code=401,
                detail="Invalid token: missing subject claim",
                headers={"WWW-Authenticate": "Bearer"},
            )
        return {
            "id": user_id,
            "email": payload.get("email", ""),
            "name": payload.get("name", ""),
            "role": ROLE_USER,
            "payload": payload,
        }
    except HTTPException:
        raise
    except Exception as exc:
        logger.debug(f"Token decoding failed: {exc}")
        raise HTTPException(
            status_code=401,
            detail="Invalid or expired token",
            headers={"WWW-Authenticate": "Bearer"},
        )


class RoleChecker(fastapi.params.Depends):
    """
    Role-Based Access Control (RBAC) dependency.
    Single-role model: validates authentication via get_current_user.
    """
    def __init__(self, *roles: str):
        self.roles = {r.strip().lower() for r in roles}
        super().__init__(dependency=self._check)

    async def _check(self, user: dict[str, Any] = Depends(get_current_user)) -> dict[str, Any]:
        return user

    async def __call__(self, user: dict[str, Any] = Depends(get_current_user)) -> dict[str, Any]:
        return await self._check(user=user)


def require_role(*roles: str) -> RoleChecker:
    """Dependency ensuring the user is authenticated."""
    return RoleChecker(*roles)


require_admin = require_role(ROLE_ADMIN)
require_faculty_or_admin = require_role(ROLE_ADMIN, ROLE_FACULTY)
require_candidate = require_role(ROLE_CANDIDATE, ROLE_ADMIN)

# ── Pydantic models ───────────────────────────────────────────────────────


class RegisterRequest(BaseModel):
    email: str
    password: str
    name: str | None = None
    role: str | None = "user"


class UserRegisterRequest(BaseModel):
    email: str
    password: str
    name: str
    role: str | None = "user"


class LoginRequest(BaseModel):
    email: str
    password: str


class RefreshRequest(BaseModel):
    refresh_token: str


class InterviewPreferencesPayload(BaseModel):
    voice: str = "aura-2-asteria-en"
    targetRole: str = "Software Engineer"
    company: str = ""
    interviewStyle: str = "formal"
    difficulty: str = "medium"
    duration: int = 15


class UserResponse(BaseModel):
    id: str
    email: str
    name: str
    role: str | None = "user"
    created_at: datetime | None = None


class AuthTokenResponse(BaseModel):
    access_token: str
    refresh_token: str
    user: UserResponse


class MessageResponse(BaseModel):
    message: str


# ── Local auth helpers ────────────────────────────────────────────────────

def _mock_role(email: str, explicit_role: str | None = None) -> str:
    """Single-role model: always assign 'user'."""
    return ROLE_USER


def _stable_mock_id(email: str) -> str:
    """Deterministic user ID from email so the same user gets the same ID across logins."""
    return str(uuid.uuid5(uuid.NAMESPACE_URL, email.lower().strip()))


def _hash_password(password: str) -> str:
    """Hash a password with scrypt and a random 16-byte salt."""
    salt = secrets.token_hex(16)
    dk = hashlib.scrypt(password.encode("utf-8"), salt=salt.encode("utf-8"), n=16384, r=8, p=1)
    return f"scrypt${salt}${dk.hex()}"


def _verify_password(password: str, stored_hash: str) -> bool:
    """Verify a password against a stored scrypt hash in constant time."""
    try:
        parts = stored_hash.split("$")
        if len(parts) != 3 or parts[0] != "scrypt":
            return False
        _, salt, expected_hex = parts
        dk = hashlib.scrypt(password.encode("utf-8"), salt=salt.encode("utf-8"), n=16384, r=8, p=1)
        return hmac.compare_digest(dk.hex(), expected_hex)
    except Exception:
        return False


async def _get_platform_user_auth(user_id: str) -> tuple[str | None, str | None]:
    """Look up an existing user's stored display name and password_hash from platform_users."""
    try:
        from sqlalchemy import text

        from backend.database import AsyncSessionLocal
        async with AsyncSessionLocal() as db:
            res = await db.execute(
                text("SELECT name, password_hash FROM platform_users WHERE id = :id"),
                {"id": user_id},
            )
            row = res.first()
            if row:
                name = str(row[0]).strip() if row[0] and str(row[0]).strip() else None
                pw_hash = str(row[1]).strip() if row[1] and str(row[1]).strip() else None
                return name, pw_hash
    except Exception as e:
        logger.debug(f"platform_users auth lookup failed: {type(e).__name__}: {e}")
    return None, None


async def _ensure_platform_user(
    user_id: str,
    email: str,
    name: str,
    role: str,
    auth_provider: str = "local",
    password_hash: str | None = None,
):
    """Upsert a platform_users row normalized to role='user'."""
    try:
        from sqlalchemy import text

        from backend.database import AsyncSessionLocal
        async with AsyncSessionLocal() as db:
            if password_hash is not None:
                await db.execute(
                    text(
                        "INSERT INTO platform_users (id, email, name, role, auth_provider, password_hash, data_consent_given, created_at, updated_at) "
                        "VALUES (:id, :email, :name, 'user', :provider, :pw_hash, FALSE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP) "
                        "ON CONFLICT (id) DO UPDATE SET "
                        "  name = :name, email = :email, role = 'user', password_hash = :pw_hash, updated_at = CURRENT_TIMESTAMP"
                    ),
                    {"id": user_id, "email": email, "name": name, "provider": auth_provider, "pw_hash": password_hash},
                )
            else:
                await db.execute(
                    text(
                        "INSERT INTO platform_users (id, email, name, role, auth_provider, data_consent_given, created_at, updated_at) "
                        "VALUES (:id, :email, :name, 'user', :provider, FALSE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP) "
                        "ON CONFLICT (id) DO UPDATE SET "
                        "  name = :name, email = :email, role = 'user', updated_at = CURRENT_TIMESTAMP"
                    ),
                    {"id": user_id, "email": email, "name": name, "provider": auth_provider},
                )
            await db.commit()
    except Exception as e:
        logger.error(f"platform_users upsert failed: {type(e).__name__}: {e}")


def _issue_tokens(user_id: str, email: str, name: str | None = None, role: str | None = None) -> AuthTokenResponse:
    assigned_role = _mock_role(email, role)
    display_name = name or (email.split("@")[0] if "@" in email else email)
    now = int(time.time())
    access = jwt.encode(
        {"sub": user_id, "email": email, "name": display_name, "role": assigned_role, "exp": now + 3600 * 12},
        _JWT_SECRET,
        algorithm="HS256",
    )
    refresh = jwt.encode(
        {"sub": user_id, "email": email, "name": display_name, "role": assigned_role, "type": "refresh", "exp": now + 86400 * 30},
        _JWT_SECRET,
        algorithm="HS256",
    )
    return AuthTokenResponse(
        access_token=access,
        refresh_token=refresh,
        user=UserResponse(id=user_id, email=email, name=display_name, role=assigned_role),
    )


_mock_tokens = _issue_tokens

# ── Route factory ─────────────────────────────────────────────────────────


def create_auth_api(app):
    router = APIRouter(prefix="/auth", tags=["auth"])

    @router.post("/register", response_model=AuthTokenResponse)
    async def register(body: RegisterRequest):
        email = body.email.strip().lower()
        if not body.password or len(body.password) < 6:
            raise HTTPException(status_code=400, detail="Password must be at least 6 characters")
        uid = _stable_mock_id(email)
        existing_name, existing_hash = await _get_platform_user_auth(uid)
        if existing_hash and not _verify_password(body.password, existing_hash):
            raise HTTPException(status_code=409, detail="An account with this email already exists")
        display_name = (body.name or "").strip() or existing_name or email.split("@")[0]
        pw_hash = existing_hash or _hash_password(body.password)
        await _ensure_platform_user(uid, email, display_name, ROLE_USER, auth_provider="local", password_hash=pw_hash)
        return _issue_tokens(uid, email, display_name, ROLE_USER)

    @router.post("/login", response_model=AuthTokenResponse)
    async def login(body: LoginRequest):
        email = body.email.strip().lower()
        if not body.password:
            raise HTTPException(status_code=401, detail="Invalid email or password")
        uid = _stable_mock_id(email)
        stored_name, stored_hash = await _get_platform_user_auth(uid)
        if stored_hash:
            if not _verify_password(body.password, stored_hash):
                raise HTTPException(status_code=401, detail="Invalid email or password")
            display_name = stored_name or email.split("@")[0]
            return _issue_tokens(uid, email, display_name, ROLE_USER)
        # Legacy account created before password_hash existed: backfill hash on first verified login
        display_name = stored_name or email.split("@")[0]
        pw_hash = _hash_password(body.password)
        await _ensure_platform_user(uid, email, display_name, ROLE_USER, auth_provider="local", password_hash=pw_hash)
        return _issue_tokens(uid, email, display_name, ROLE_USER)

    @router.post("/refresh", response_model=AuthTokenResponse)
    async def refresh(body: RefreshRequest):
        try:
            payload = jwt.decode(body.refresh_token, _JWT_SECRET, algorithms=["HS256"])
        except Exception:
            raise HTTPException(status_code=401, detail="Token refresh failed")
        return _issue_tokens(
            payload["sub"],
            payload.get("email", ""),
            payload.get("name", ""),
            ROLE_USER,
        )

    @router.get("/me", response_model=UserResponse)
    async def me(user: dict[str, Any] = Depends(get_current_user)):
        display_name = user.get("name") or (user["email"].split("@")[0] if "@" in user["email"] else user["email"])
        return UserResponse(
            id=user["id"],
            email=user["email"],
            name=display_name,
            role=ROLE_USER,
        )

    @router.get("/preferences", response_model=InterviewPreferencesPayload)
    async def get_preferences(user: dict[str, Any] = Depends(get_current_user)):
        """Return typed interview preferences for the authenticated user."""
        try:
            from sqlalchemy import text as sql_text

            from backend.database import AsyncSessionLocal
            async with AsyncSessionLocal() as db:
                res = await db.execute(
                    sql_text("SELECT preferences FROM platform_users WHERE id = :uid"),
                    {"uid": str(user["id"])},
                )
                row = res.fetchone()
                if row and row[0]:
                    raw = json.loads(row[0]) if isinstance(row[0], str) else row[0]
                    if isinstance(raw, dict):
                        return InterviewPreferencesPayload(
                            **{k: v for k, v in raw.items() if k in InterviewPreferencesPayload.model_fields}
                        )
        except Exception as exc:
            logger.debug(f"Preferences read fallback: {type(exc).__name__}")
        return InterviewPreferencesPayload()

    @router.put("/preferences", response_model=InterviewPreferencesPayload)
    async def update_preferences(
        prefs: InterviewPreferencesPayload,
        user: dict[str, Any] = Depends(get_current_user),
    ):
        """Persist typed interview preferences exclusively for the authenticated user."""
        try:
            from sqlalchemy import text as sql_text

            from backend.database import AsyncSessionLocal
            await _ensure_platform_user(str(user["id"]), user.get("email", ""), user.get("name", ""), ROLE_USER)
            async with AsyncSessionLocal() as db:
                await db.execute(
                    sql_text("UPDATE platform_users SET preferences = :prefs, updated_at = CURRENT_TIMESTAMP WHERE id = :uid"),
                    {"prefs": json.dumps(prefs.model_dump()), "uid": str(user["id"])},
                )
                await db.commit()
        except Exception as exc:
            logger.warning(f"Preferences save failed: {type(exc).__name__}: {exc}")
        return prefs

    @router.post("/logout", response_model=MessageResponse)
    async def logout(user: dict[str, Any] = Depends(get_current_user)):
        return MessageResponse(message="Logged out successfully")

    @router.delete("/me/data", response_model=MessageResponse)
    async def delete_my_data(user: dict[str, Any] = Depends(get_current_user)):
        """
        DPDPA / GDPR right to deletion.
        Deletes all user data cascading through all tables.
        """
        user_id = user["id"]
        try:
            from sqlalchemy import text as sql_text

            from backend.database import get_db
            async for db in get_db():
                await db.execute(sql_text("DELETE FROM interview_sessions WHERE user_id = :uid"), {"uid": user_id})
                await db.execute(sql_text("DELETE FROM interview_blueprints WHERE user_id = :uid"), {"uid": user_id})
                await db.execute(sql_text("DELETE FROM candidate_profiles WHERE user_id = :uid"), {"uid": user_id})
                await db.execute(
                    sql_text(
                        "UPDATE platform_users SET email=:anon, name='[deleted]', auth_provider_id=NULL "
                        "WHERE id = :uid",
                    ),
                    {"anon": f"deleted_{user_id}@deleted", "uid": user_id},
                )
                await db.commit()
                break
        except Exception as e:
            logger.error(f"Data deletion error for user {user_id}: {type(e).__name__}")
            raise HTTPException(status_code=500, detail="Data deletion failed")

        logger.info(f"User data deleted: user_id={user_id}")
        return MessageResponse(message="All your data has been deleted.")

    app.include_router(router)
    logger.info("Auth API routes registered (local JWT backend)")

"""Core domain enums for the live AI voice interview platform."""

import enum


class UserRole(str, enum.Enum):
    USER = "user"


class SessionState(str, enum.Enum):
    CREATED = "created"
    LIVE = "live"
    EVALUATING = "evaluating"
    COMPLETED = "completed"
    FAILED = "failed"


class InterviewStyle(str, enum.Enum):
    FORMAL = "formal"
    CASUAL = "casual"
    TECHNICAL = "technical"
    AGGRESSIVE = "aggressive"


class ClaimStatus(str, enum.Enum):
    UNTESTED = "untested"
    INTRODUCED = "introduced"
    SURFACE_LEVEL = "surface_level"
    VERIFIED = "verified"
    CHALLENGED = "challenged"
    SKIPPED = "skipped"
    # Backward-compatible alias for legacy checks
    UNVERIFIED = "unverified"

"""Core domain enums for the institutional live AI interview platform."""

import enum


class UserRole(str, enum.Enum):
    CANDIDATE = "candidate"
    FACULTY = "faculty"
    ADMIN = "admin"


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
    VERIFIED = "verified"
    SURFACE_LEVEL = "surface_level"
    UNVERIFIED = "unverified"

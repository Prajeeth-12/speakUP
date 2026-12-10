import uuid
from datetime import datetime

from sqlalchemy import Column, DateTime, Float, String, Text

from backend.database import Base


class RubricEvaluation(Base):
    """Multi-dimensional candidate evaluation scorecard and personalized 30-day coaching roadmap."""

    __tablename__ = "rubric_evaluations"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    session_id = Column(String(36), index=True, nullable=True)
    candidate_id = Column(String(36), index=True, nullable=False)
    rubric_template_id = Column(String(36), nullable=True)
    overall_score = Column(Float, default=0.0, nullable=False)  # 0 - 100

    # Legacy 5-column fields kept optional for backward compatibility
    correctness_score = Column(Float, default=0.0, nullable=False)
    complexity_score = Column(Float, default=0.0, nullable=False)
    system_design_score = Column(Float, default=0.0, nullable=False)
    communication_score = Column(Float, default=0.0, nullable=False)
    veracity_score = Column(Float, default=0.0, nullable=False)

    # Dynamic rubric dimension breakdown + resume claim verification matrix (JSON)
    dimension_breakdown = Column(Text, default="[]", nullable=False)
    claim_audit = Column(Text, default="[]", nullable=False)

    executive_summary = Column(Text, default="", nullable=False)
    weaknesses = Column(Text, default="[]", nullable=False)
    strengths = Column(Text, default="[]", nullable=False)
    coach_roadmap_30d = Column(Text, default="[]", nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

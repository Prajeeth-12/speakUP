"""normalized 3NF upgrade: rubrics, turns, mentor notes, claim items, constraints & partial indexes

Revision ID: 005_normalized_3nf_upgrade
Revises: 004_exam_assignments
Create Date: 2026-12-10
"""

import sqlalchemy as sa
from alembic import op

revision = "005_normalized_3nf_upgrade"
down_revision = "004_exam_assignments"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "rubric_templates",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column("org_id", sa.String(36), sa.ForeignKey("organizations.id", ondelete="CASCADE"), nullable=False, index=True),
        sa.Column("name", sa.String(255), nullable=False),
        sa.Column("pass_threshold", sa.Float, server_default="70.0"),
        sa.Column("is_active", sa.Boolean, server_default=sa.true()),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now()),
    )

    op.create_table(
        "rubric_dimensions",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column("template_id", sa.String(36), sa.ForeignKey("rubric_templates.id", ondelete="CASCADE"), nullable=False, index=True),
        sa.Column("name", sa.String(120), nullable=False),
        sa.Column("description", sa.Text, nullable=True),
        sa.Column("weight", sa.Float, nullable=False, server_default="0.2"),
        sa.Column("max_score", sa.Integer, nullable=False, server_default="10"),
        sa.UniqueConstraint("template_id", "name", name="uq_template_dimension_name"),
    )

    op.create_table(
        "interview_turns",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column("session_id", sa.String(36), sa.ForeignKey("interview_sessions.id", ondelete="CASCADE"), nullable=False),
        sa.Column("turn_index", sa.Integer, nullable=False),
        sa.Column("speaker", sa.String(20), nullable=False),
        sa.Column("transcript", sa.Text, nullable=False),
        sa.Column("stt_confidence", sa.Float, nullable=True),
        sa.Column("response_latency_ms", sa.Integer, nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.UniqueConstraint("session_id", "turn_index", name="uq_turn_session_seq"),
    )
    op.create_index("ix_turns_session_seq", "interview_turns", ["session_id", "turn_index"])

    op.create_table(
        "mentor_notes",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column("session_id", sa.String(36), sa.ForeignKey("interview_sessions.id", ondelete="CASCADE"), nullable=False, index=True),
        sa.Column("faculty_id", sa.String(36), sa.ForeignKey("platform_users.id", ondelete="CASCADE"), nullable=False),
        sa.Column("override_score", sa.Float, nullable=True),
        sa.Column("verified_ready", sa.Boolean, server_default=sa.false()),
        sa.Column("notes", sa.Text, server_default=""),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now()),
    )

    op.create_table(
        "resume_claim_items",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column("resume_id", sa.String(36), sa.ForeignKey("resume_claims.id", ondelete="CASCADE"), nullable=False, index=True),
        sa.Column("user_id", sa.String(36), nullable=False, index=True),
        sa.Column("claim_text", sa.Text, nullable=False),
        sa.Column("skill_tag", sa.String(100), server_default="general"),
        sa.Column("category", sa.String(50), server_default="project"),
        sa.Column("verification_status", sa.String(30), server_default="untested"),
        sa.Column("cited_turn_indices", sa.JSON, nullable=True),
        sa.Column("rationale", sa.Text, nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now()),
    )

    op.create_table(
        "cohort_dimension_rollups",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column("org_id", sa.String(36), sa.ForeignKey("organizations.id", ondelete="CASCADE"), nullable=False, index=True),
        sa.Column("cohort_id", sa.String(36), sa.ForeignKey("cohorts.id", ondelete="CASCADE"), nullable=False, index=True),
        sa.Column("dimension_name", sa.String(120), nullable=False),
        sa.Column("avg_score", sa.Float, nullable=False, server_default="0.0"),
        sa.Column("sample_count", sa.Integer, nullable=False, server_default="0"),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.UniqueConstraint("cohort_id", "dimension_name", name="uq_cohort_dimension"),
    )


def downgrade() -> None:
    op.drop_table("cohort_dimension_rollups")
    op.drop_table("resume_claim_items")
    op.drop_table("mentor_notes")
    op.drop_index("ix_turns_session_seq", table_name="interview_turns")
    op.drop_table("interview_turns")
    op.drop_table("rubric_dimensions")
    op.drop_table("rubric_templates")

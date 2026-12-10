import json

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from backend.api.auth_api import get_current_user
from backend.database import get_db
from backend.models.rubric import RubricEvaluation
from backend.services.evaluation import compute_weighted_score, generate_interview_roadmap

router = APIRouter(prefix="/evaluations", tags=["Rubric Scorer & Study Roadmap"])


class DimensionScoreInput(BaseModel):
    name: str
    score: float
    max_score: int = 10
    weight: float = 0.25


class ScoreEvaluationRequest(BaseModel):
    candidate_id: str
    session_id: str | None = None
    rubric_template_id: str | None = None
    dimension_scores: list[DimensionScoreInput] | None = None
    # Legacy fallback fields (kept for existing callers)
    correctness_score: float = 0.0
    complexity_score: float = 0.0
    system_design_score: float = 0.0
    communication_score: float = 0.0
    veracity_score: float = 0.0
    unverified_claims: list[str] = []
    summary_notes: str | None = ""


class CoachRoadmapItem(BaseModel):
    week: int
    focus: str
    tasks: list[str]


class EvaluationResponse(BaseModel):
    id: str
    candidate_id: str
    session_id: str | None
    overall_score: float
    correctness_score: float
    complexity_score: float
    system_design_score: float
    communication_score: float
    veracity_score: float
    dimension_breakdown: list[dict] = []
    executive_summary: str
    weaknesses: list[str]
    strengths: list[str]
    coach_roadmap_30d: list[CoachRoadmapItem]


def generate_personalized_roadmap(weaknesses: list[str], unverified_claims: list[str] | None = None) -> list[dict]:
    """Assemble an actionable 4-week study plan for live voice interviews."""
    return generate_interview_roadmap(weaknesses, unverified_claims=unverified_claims)


@router.post("/score", response_model=EvaluationResponse)
async def score_evaluation(
    req: ScoreEvaluationRequest,
    db: AsyncSession = Depends(get_db),
    user: dict = Depends(get_current_user),
):
    """Compute weighted rubric score across configured dimensions and synthesize a personalized study plan."""
    strengths: list[str] = []
    weaknesses: list[str] = []

    if req.dimension_scores:
        breakdown = [d.model_dump() for d in req.dimension_scores]
        overall = compute_weighted_score(breakdown)
        for d in req.dimension_scores:
            ratio = d.score / (d.max_score or 10)
            if ratio >= 0.8:
                strengths.append(f"Strong {d.name} ({d.score}/{d.max_score}).")
            elif ratio < 0.65:
                weaknesses.append(f"Needs deeper clarity on {d.name} ({d.score}/{d.max_score}).")
    else:
        breakdown = [
            {"name": "Core CS Fundamentals", "score": req.correctness_score, "max_score": 10, "weight": 0.30},
            {"name": "Problem Reasoning", "score": req.complexity_score, "max_score": 10, "weight": 0.25},
            {"name": "System Thinking", "score": req.system_design_score, "max_score": 10, "weight": 0.20},
            {"name": "Communication Clarity", "score": req.communication_score, "max_score": 10, "weight": 0.15},
            {"name": "Resume Claim Integrity", "score": req.veracity_score, "max_score": 10, "weight": 0.10},
        ]
        overall = compute_weighted_score(breakdown)
        if req.correctness_score >= 8.0:
            strengths.append("Solid core CS reasoning and clear technical explanations.")
        else:
            weaknesses.append("Core CS concepts and edge-case explanations need sharper depth.")
        if req.system_design_score >= 8.0:
            strengths.append("Strong articulation of architecture and trade-offs.")
        else:
            weaknesses.append("System trade-offs and bottleneck reasoning need practice.")
        if req.communication_score >= 8.0:
            strengths.append("Structured and concise verbal communication.")
        else:
            weaknesses.append("Structure verbal walkthroughs before diving into details.")

    roadmap_data = generate_personalized_roadmap(weaknesses, unverified_claims=req.unverified_claims)
    summary = (
        f"Candidate achieved an overall readiness index of {overall:.1f}%. "
        f"Strength: {strengths[0] if strengths else 'steady baseline reasoning'} "
        f"Focus area: {weaknesses[0] if weaknesses else 'advanced trade-offs'}."
    )

    evaluation = RubricEvaluation(
        session_id=req.session_id,
        candidate_id=req.candidate_id,
        rubric_template_id=req.rubric_template_id,
        overall_score=round(overall, 2),
        correctness_score=req.correctness_score,
        complexity_score=req.complexity_score,
        system_design_score=req.system_design_score,
        communication_score=req.communication_score,
        veracity_score=req.veracity_score,
        dimension_breakdown=json.dumps(breakdown),
        executive_summary=summary,
        weaknesses=json.dumps(weaknesses),
        strengths=json.dumps(strengths),
        coach_roadmap_30d=json.dumps(roadmap_data),
    )
    db.add(evaluation)
    await db.flush()

    return EvaluationResponse(
        id=evaluation.id,
        candidate_id=evaluation.candidate_id,
        session_id=evaluation.session_id,
        overall_score=evaluation.overall_score,
        correctness_score=evaluation.correctness_score,
        complexity_score=evaluation.complexity_score,
        system_design_score=evaluation.system_design_score,
        communication_score=evaluation.communication_score,
        veracity_score=evaluation.veracity_score,
        dimension_breakdown=breakdown,
        executive_summary=evaluation.executive_summary,
        weaknesses=weaknesses,
        strengths=strengths,
        coach_roadmap_30d=[CoachRoadmapItem(**item) for item in roadmap_data],
    )


@router.get("/{session_id}", response_model=EvaluationResponse)
async def get_evaluation(
    session_id: str,
    db: AsyncSession = Depends(get_db),
    user: dict = Depends(get_current_user),
):
    """Retrieve multi-dimensional scorecard and coaching plan for an interview session."""
    stmt = (
        select(RubricEvaluation)
        .where(RubricEvaluation.session_id == session_id)
        .order_by(RubricEvaluation.created_at.desc())
    )
    res = await db.execute(stmt)
    evaluation = res.scalars().first()

    if not evaluation:
        raise HTTPException(status_code=404, detail="No evaluation found for this session")

    roadmap_raw = json.loads(evaluation.coach_roadmap_30d)
    breakdown_raw = json.loads(evaluation.dimension_breakdown or "[]")
    return EvaluationResponse(
        id=evaluation.id,
        candidate_id=evaluation.candidate_id,
        session_id=evaluation.session_id,
        overall_score=evaluation.overall_score,
        correctness_score=evaluation.correctness_score,
        complexity_score=evaluation.complexity_score,
        system_design_score=evaluation.system_design_score,
        communication_score=evaluation.communication_score,
        veracity_score=evaluation.veracity_score,
        dimension_breakdown=breakdown_raw,
        executive_summary=evaluation.executive_summary,
        weaknesses=json.loads(evaluation.weaknesses),
        strengths=json.loads(evaluation.strengths),
        coach_roadmap_30d=[CoachRoadmapItem(**item) for item in roadmap_raw],
    )

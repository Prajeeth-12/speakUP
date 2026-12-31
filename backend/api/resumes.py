import json

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy import delete, select
from sqlalchemy.ext.asyncio import AsyncSession

from backend.api.auth_api import get_current_user
from backend.database import get_db
from backend.models.core import ResumeClaimItem
from backend.models.resume_claim import ResumeClaim
from backend.repositories import ResumeRepository
from backend.services.evaluation import (
    audit_claims_against_turns,
    extract_structured_claims,
)
from backend.services.resume_intelligence import extract_candidate_intelligence

router = APIRouter(prefix="/resumes", tags=["Resume Parsing & Claim Verification"])


def extract_claims_from_text(text: str) -> tuple[list[str], list[str], list[str]]:
    """Backward-compatible wrapper returning skills, projects, and plain claim strings."""
    skills, projects, claims = extract_structured_claims(text)
    return skills, projects, [c["claim_text"] for c in claims]


class ParseResumeTextRequest(BaseModel):
    user_id: str
    resume_text: str


class ResumeClaimResponse(BaseModel):
    id: str
    user_id: str
    raw_text: str = ""
    skills: list[str]
    projects: list[str]
    claims: list[str]
    skill_items: list[dict] = []
    project_items: list[dict] = []
    claim_items: list[dict] = []
    cache_key: str | None = None


class ClaimAuditRequest(BaseModel):
    turns: list[dict]


@router.post("/parse", response_model=ResumeClaimResponse)
async def parse_resume(
    req: ParseResumeTextRequest,
    db: AsyncSession = Depends(get_db),
    user: dict = Depends(get_current_user),
):
    """Parse candidate resume into skills, projects, and verifiable technical claims."""
    target_user_id = str(user["id"])
    intel = extract_candidate_intelligence(req.resume_text)
    skills = intel.skill_names()
    projects = intel.project_names()
    structured_claims = intel.legacy_claim_dicts()

    repo = ResumeRepository(db)
    claim_record = await repo.save_parsed_resume(
        user_id=target_user_id,
        raw_text=req.resume_text,
        skills=skills,
        projects=projects,
        claims=structured_claims,
    )

    return ResumeClaimResponse(
        id=claim_record.id,
        user_id=claim_record.user_id,
        raw_text=req.resume_text,
        skills=skills,
        projects=projects,
        claims=[c["claim_text"] for c in structured_claims],
        skill_items=[s.model_dump() for s in intel.skills],
        project_items=[p.model_dump() for p in intel.projects],
        claim_items=[{**c.model_dump(), "verification_status": "untested"} for c in intel.claims],
        cache_key=intel.cache_key,
    )


@router.post("/{user_id}/audit")
async def audit_resume_claims(
    user_id: str,
    req: ClaimAuditRequest,
    db: AsyncSession = Depends(get_db),
    user: dict = Depends(get_current_user),
):
    """Cross-check a student's resume claims against spoken interview turns."""
    if str(user.get("id")) != str(user_id):
        raise HTTPException(status_code=403, detail="Forbidden: Cannot audit another user's claims")

    repo = ResumeRepository(db)
    items = await repo.get_claim_items(user_id)
    claims_payload = [{"claim_text": item.claim_text, "skill_tag": item.skill_tag} for item in items]
    audited = audit_claims_against_turns(claims_payload, req.turns, mark_untested=True)

    for item, res in zip(items, audited):
        item.verification_status = res.status
        item.cited_turn_indices = res.cited_turn_indices
        item.rationale = res.rationale
    await db.flush()

    return {
        "user_id": user_id,
        "claims": [
            {
                "claim_id": r.claim_id,
                "claim_text": r.claim_text,
                "skill_tag": r.skill_tag,
                "status": r.status,
                "cited_turn_indices": r.cited_turn_indices,
                "evidence": r.evidence,
                "confidence": r.confidence,
                "coverage_status": r.coverage_status,
                "rationale": r.rationale,
            }
            for r in audited
        ],
    }


@router.get("/{user_id}", response_model=ResumeClaimResponse)
async def get_user_claims(
    user_id: str,
    db: AsyncSession = Depends(get_db),
    user: dict = Depends(get_current_user),
):
    """Retrieve previously parsed resume claims for a candidate."""
    if str(user.get("id")) != str(user_id):
        raise HTTPException(status_code=403, detail="Forbidden: Cannot view another user's claims")

    stmt = select(ResumeClaim).where(ResumeClaim.user_id == user_id).order_by(ResumeClaim.created_at.desc())
    res = await db.execute(stmt)
    claim_record = res.scalars().first()

    if not claim_record:
        raise HTTPException(status_code=404, detail="No parsed resume found for this user")

    repo = ResumeRepository(db)
    db_items = await repo.get_claim_items(user_id, resume_id=claim_record.id)
    status_by_text = {item.claim_text: item.verification_status for item in db_items}

    skill_items: list[dict] = []
    project_items: list[dict] = []
    claim_items: list[dict] = []
    cache_key: str | None = None

    if claim_record.raw_text:
        intel = extract_candidate_intelligence(claim_record.raw_text)
        skill_items = [s.model_dump() for s in intel.skills]
        project_items = [p.model_dump() for p in intel.projects]
        claim_items = [
            {
                **c.model_dump(),
                "verification_status": status_by_text.get(c.claim_text, "untested"),
            }
            for c in intel.claims
        ]
        cache_key = intel.cache_key

    return ResumeClaimResponse(
        id=claim_record.id,
        user_id=claim_record.user_id,
        raw_text=claim_record.raw_text or "",
        skills=json.loads(claim_record.extracted_skills),
        projects=json.loads(claim_record.extracted_projects),
        claims=json.loads(claim_record.verifiable_claims),
        skill_items=skill_items,
        project_items=project_items,
        claim_items=claim_items,
        cache_key=cache_key,
    )


@router.delete("/{user_id}")
async def delete_user_resume(
    user_id: str,
    db: AsyncSession = Depends(get_db),
    user: dict = Depends(get_current_user),
):
    """Remove saved resume and extracted claims for the authenticated user."""
    if str(user.get("id")) != str(user_id):
        raise HTTPException(status_code=403, detail="Forbidden: Cannot delete another user's resume")

    await db.execute(delete(ResumeClaimItem).where(ResumeClaimItem.user_id == user_id))
    await db.execute(delete(ResumeClaim).where(ResumeClaim.user_id == user_id))
    await db.flush()
    return {"status": "deleted"}

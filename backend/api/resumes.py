import json

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from backend.api.auth_api import get_current_user
from backend.database import get_db
from backend.models.resume_claim import ResumeClaim
from backend.repositories import ResumeRepository
from backend.services.evaluation import audit_claims_against_turns, extract_structured_claims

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
    skills: list[str]
    projects: list[str]
    claims: list[str]


class ClaimAuditRequest(BaseModel):
    turns: list[dict]


@router.post("/parse", response_model=ResumeClaimResponse)
async def parse_resume(
    req: ParseResumeTextRequest,
    db: AsyncSession = Depends(get_db),
    user: dict = Depends(get_current_user),
):
    """Parse candidate resume into skills, projects, and verifiable technical claims."""
    target_user_id = req.user_id if req.user_id and user.get("role") in ("admin", "faculty") else user["id"]
    skills, projects, structured_claims = extract_structured_claims(req.resume_text)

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
        skills=skills,
        projects=projects,
        claims=[c["claim_text"] for c in structured_claims],
    )


@router.post("/{user_id}/audit")
async def audit_resume_claims(
    user_id: str,
    req: ClaimAuditRequest,
    db: AsyncSession = Depends(get_db),
    user: dict = Depends(get_current_user),
):
    """Cross-check a student's resume claims against spoken interview turns."""
    if user.get("role") == "candidate" and user.get("id") != user_id:
        raise HTTPException(status_code=403, detail="Forbidden: Cannot audit another candidate's claims")

    repo = ResumeRepository(db)
    items = await repo.get_claim_items(user_id)
    claims_payload = [{"claim_text": item.claim_text, "skill_tag": item.skill_tag} for item in items]
    audited = audit_claims_against_turns(claims_payload, req.turns)

    for item, res in zip(items, audited):
        item.verification_status = res.status
        item.cited_turn_indices = res.cited_turn_indices
        item.rationale = res.rationale
    await db.flush()

    return {
        "user_id": user_id,
        "claims": [
            {
                "claim_text": r.claim_text,
                "skill_tag": r.skill_tag,
                "status": r.status,
                "cited_turn_indices": r.cited_turn_indices,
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
    if user.get("role") == "candidate" and user.get("id") != user_id:
        raise HTTPException(status_code=403, detail="Forbidden: Cannot view another candidate's claims")

    stmt = select(ResumeClaim).where(ResumeClaim.user_id == user_id).order_by(ResumeClaim.created_at.desc())
    res = await db.execute(stmt)
    claim_record = res.scalars().first()

    if not claim_record:
        raise HTTPException(status_code=404, detail="No parsed resume found for this user")

    return ResumeClaimResponse(
        id=claim_record.id,
        user_id=claim_record.user_id,
        skills=json.loads(claim_record.extracted_skills),
        projects=json.loads(claim_record.extracted_projects),
        claims=json.loads(claim_record.verifiable_claims),
    )

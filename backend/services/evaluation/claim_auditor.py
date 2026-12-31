"""Structured resume claim extraction and evidence-grounded post-interview claim verification."""

from __future__ import annotations

import json
import re
from dataclasses import dataclass, field
from typing import Any

KNOWN_TECH_SKILLS = [
    "Python", "Java", "C++", "JavaScript", "TypeScript", "Go", "Rust",
    "FastAPI", "Django", "Flask", "Spring Boot", "Node.js", "Express",
    "React", "Next.js", "Tailwind CSS", "PostgreSQL", "MySQL", "MongoDB",
    "Redis", "Kafka", "RabbitMQ", "Docker", "Kubernetes", "AWS", "GCP",
    "Azure", "GraphQL", "REST API", "Microservices", "System Design",
    "SQL", "Git", "CI/CD", "WebSockets", "Deepgram", "LangChain",
]

_ACTION_WORDS = (
    "built", "designed", "architected", "implemented", "optimized", "reduced",
    "improved", "scaled", "deployed", "migrated", "automated", "engineered",
)
_DEPTH_MARKERS = (
    "because", "trade-off", "tradeoff", "latency", "throughput", "index",
    "cache", "ttl", "lock", "retry", "timeout", "partition", "queue",
    "consistency", "bottleneck", "memory", "p95", "query",
)
_CONTRADICTION_MARKERS = (
    "actually i didn't",
    "actually i did not",
    "i never used",
    "never actually used",
    "wasn't me",
    "someone else built",
    "teammate built",
    "didn't implement",
    "did not implement",
    "only read about",
    "haven't used it",
)


@dataclass
class ClaimAuditResult:
    claim_text: str
    skill_tag: str
    status: str  # verified | surface_level | unverified | contradicted | untested
    cited_turn_indices: list[int]
    rationale: str
    claim_id: str = ""
    evidence: list[dict[str, Any]] = field(default_factory=list)
    confidence: float = 0.0
    coverage_status: str = "tested"  # tested | not_covered


def extract_structured_claims(text: str) -> tuple[list[str], list[str], list[dict]]:
    """
    Extract normalized skills, project titles, and verifiable technical claims
    without injecting fake placeholder claims.
    """
    raw = text or ""
    text_lower = raw.lower()

    found_skills: list[str] = []
    for skill in KNOWN_TECH_SKILLS:
        if re.search(rf"(?<!\w){re.escape(skill.lower())}(?!\w)", text_lower):
            found_skills.append(skill)

    raw_lines = [ln.strip() for ln in raw.splitlines() if ln.strip()]
    projects: list[str] = []
    claims: list[dict] = []
    seen_claims: set[str] = set()

    for raw_line in raw_lines:
        is_bullet = raw_line.startswith(("-", "•", "*"))
        is_numbered = bool(re.match(r"^\d+[\.)]\s+", raw_line))
        line = re.sub(r"^[\s•\-*]+", "", raw_line).strip()
        if is_numbered:
            line = re.sub(r"^\d+[\.)]\s+", "", line).strip()
        if not line:
            continue
        low = line.lower()
        is_project_header = (
            low.startswith("project:")
            or (
                is_numbered
                and not is_bullet
                and 8 <= len(line) <= 120
                and not any(low.startswith(w + " ") for w in _ACTION_WORDS)
            )
            or (
                not is_bullet
                and bool(re.search(r"\b(platform|system|engine|portal|service|scheduler|pipeline|app|dashboard)\b", low))
                and not any(role_w in low for role_w in ("engineer", "intern", "developer", "technologies:"))
                and 10 < len(line) <= 100
            )
        )
        if is_project_header and line not in projects:
            projects.append(line)

        has_metric = bool(re.search(r"\b\d+\s*(%|ms|s|x|k|mb|gb|qps|rps)\b", low))
        has_action = any(w in low for w in _ACTION_WORDS)
        if (has_metric or has_action) and len(line) >= 24 and line not in seen_claims:
            seen_claims.add(line)
            matched_skill = next((s for s in found_skills if s.lower() in low), "general")
            claims.append({
                "claim_text": line,
                "skill_tag": matched_skill,
                "category": "metric" if has_metric else "project",
                "verification_status": "untested",
            })

    return found_skills, projects, claims


def _verbatim_quote(raw_text: str, max_len: int = 220) -> str:
    cleaned = " ".join((raw_text or "").split())
    if len(cleaned) <= max_len:
        return cleaned
    cut = cleaned[:max_len].rsplit(" ", 1)[0].rstrip(" ,;:-")
    return f"{cut}…"


def _llm_audit_single_claim(claim_text: str, turn_map: dict[int, str], llm: Any) -> dict[str, Any] | None:
    """Optional LLM grounding verifier; any quote not found verbatim in turn_map is rejected."""
    if not turn_map:
        return None
    formatted_turns = "\n".join(f"[turn {tid}]: {txt[:300]}" for tid, txt in sorted(turn_map.items()))
    prompt = (
        "Audit whether the candidate technically proved this resume claim using ONLY verbatim quotes from the turns below.\n"
        "Return strict JSON: {verdict ('verified'|'surface_level'|'unverified'|'contradicted'|'untested'), "
        "evidence: [{turn_id: int, quote: exact_substring}], reasoning: str, confidence: float}.\n"
        f"Claim: {claim_text}\nTurns:\n{formatted_turns}"
    )
    try:
        resp = llm.invoke(prompt)
        raw = resp.content if hasattr(resp, "content") else str(resp)
        match = re.search(r"\{[\s\S]*\}", raw)
        if not match:
            return None
        parsed = json.loads(match.group(0))
        valid_evidence: list[dict[str, Any]] = []
        for ev in parsed.get("evidence", []) or []:
            tid = int(ev.get("turn_id", -1))
            quote = str(ev.get("quote", ""))
            source_txt = turn_map.get(tid, "")
            # Reject invented or altered quotes
            if source_txt and quote and quote in source_txt:
                valid_evidence.append({"turn_id": tid, "quote": quote})
        if parsed.get("evidence") and not valid_evidence:
            return None
        parsed["evidence"] = valid_evidence
        return parsed
    except Exception:
        return None


def audit_claims_against_turns(
    claims: list[dict],
    turns: list[dict],
    *,
    llm: Any | None = None,
    mark_untested: bool = False,
) -> list[ClaimAuditResult]:
    """
    Compare each resume claim against student spoken turns and cite exact verbatim turn quotes.
    When mark_untested=True, claims never covered by either AI questions or candidate answers
    are labeled 'untested' (insufficient coverage) rather than 'unverified'.
    """
    student_turns = [t for t in turns if str(t.get("speaker", "")).lower() in ("student", "user")]
    assistant_turns = [t for t in turns if str(t.get("speaker", "")).lower() in ("assistant", "ai", "interviewer")]
    student_turn_map = {
        int(t.get("turn_index", i)): str(t.get("transcript", t.get("text", "")))
        for i, t in enumerate(student_turns)
    }

    results: list[ClaimAuditResult] = []

    for idx, c in enumerate(claims, start=1):
        claim_id = str(c.get("id") or f"claim_{idx:03d}")
        claim_text = c.get("claim_text", "")
        skill_tag = c.get("skill_tag", "general")
        tokens = {
            w for w in re.findall(r"[a-z0-9+#.]{3,}", f"{skill_tag} {claim_text}".lower())
            if w not in {"built", "using", "with", "the", "and", "for", "from", "system", "project"}
        }

        matched_turns: list[int] = []
        evidence: list[dict[str, Any]] = []
        depth_hits = 0
        contradiction_hits = 0

        for t in student_turns:
            raw_txt = str(t.get("transcript", t.get("text", "")))
            txt = raw_txt.lower()
            if not txt:
                continue
            overlap = sum(1 for tok in tokens if tok in txt)
            if (skill_tag != "general" and re.search(rf"(?<!\w){re.escape(skill_tag.lower())}(?!\w)", txt)) or overlap >= 2:
                t_idx = int(t.get("turn_index", 0))
                matched_turns.append(t_idx)
                evidence.append({"turn_id": t_idx, "quote": _verbatim_quote(raw_txt)})
                if any(marker in txt for marker in _CONTRADICTION_MARKERS):
                    contradiction_hits += 1
                else:
                    marker_count = sum(1 for marker in _DEPTH_MARKERS if marker in txt)
                    word_len = len(txt.split())
                    if (marker_count >= 1 and word_len >= 18) or (marker_count >= 2 and word_len >= 12):
                        depth_hits += 1

        asked_in_ai = any(
            (skill_tag != "general" and skill_tag.lower() in str(t.get("transcript", t.get("text", ""))).lower())
            or sum(1 for tok in tokens if tok in str(t.get("transcript", t.get("text", ""))).lower()) >= 2
            for t in assistant_turns
        )

        # Optional LLM verification constrained strictly to verbatim turn substrings
        if llm is not None and matched_turns:
            llm_verdict = _llm_audit_single_claim(claim_text, {k: student_turn_map[k] for k in matched_turns if k in student_turn_map}, llm)
            if llm_verdict and llm_verdict.get("verdict") in ("verified", "surface_level", "unverified", "contradicted"):
                results.append(
                    ClaimAuditResult(
                        claim_id=claim_id,
                        claim_text=claim_text,
                        skill_tag=skill_tag,
                        status=llm_verdict["verdict"],
                        cited_turn_indices=[e["turn_id"] for e in llm_verdict["evidence"]] or matched_turns,
                        rationale=str(llm_verdict.get("reasoning") or f"Verified against turns {matched_turns}."),
                        evidence=llm_verdict["evidence"] or evidence,
                        confidence=float(llm_verdict.get("confidence") or 0.85),
                        coverage_status="tested",
                    )
                )
                continue

        if contradiction_hits >= 1:
            results.append(ClaimAuditResult(
                claim_id=claim_id,
                claim_text=claim_text,
                skill_tag=skill_tag,
                status="contradicted",
                cited_turn_indices=matched_turns,
                rationale=f"Candidate explanation in turn(s) {matched_turns} conflicted with the resume claim.",
                evidence=evidence,
                confidence=0.84,
                coverage_status="tested",
            ))
        elif not matched_turns:
            if mark_untested and not asked_in_ai:
                results.append(ClaimAuditResult(
                    claim_id=claim_id,
                    claim_text=claim_text,
                    skill_tag=skill_tag,
                    status="untested",
                    cited_turn_indices=[],
                    rationale="Insufficient interview coverage: topic was not asked or discussed.",
                    evidence=[],
                    confidence=0.0,
                    coverage_status="not_covered",
                ))
            else:
                results.append(ClaimAuditResult(
                    claim_id=claim_id,
                    claim_text=claim_text,
                    skill_tag=skill_tag,
                    status="unverified",
                    cited_turn_indices=[],
                    rationale="Not defended in spoken interview turns.",
                    evidence=[],
                    confidence=0.25 if asked_in_ai else 0.0,
                    coverage_status="tested" if asked_in_ai else "not_covered",
                ))
        elif depth_hits >= 1:
            results.append(ClaimAuditResult(
                claim_id=claim_id,
                claim_text=claim_text,
                skill_tag=skill_tag,
                status="verified",
                cited_turn_indices=matched_turns,
                rationale=f"Defended with technical trade-offs/details in turn(s) {matched_turns}.",
                evidence=evidence,
                confidence=0.90,
                coverage_status="tested",
            ))
        else:
            results.append(ClaimAuditResult(
                claim_id=claim_id,
                claim_text=claim_text,
                skill_tag=skill_tag,
                status="surface_level",
                cited_turn_indices=matched_turns,
                rationale=f"Mentioned in turn(s) {matched_turns}, but lacked architecture or failure-mode depth.",
                evidence=evidence,
                confidence=0.58,
                coverage_status="tested",
            ))

    return results

"""Structured resume claim extraction and post-interview claim verification."""

import re
from dataclasses import dataclass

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


@dataclass
class ClaimAuditResult:
    claim_text: str
    skill_tag: str
    status: str  # verified | surface_level | unverified
    cited_turn_indices: list[int]
    rationale: str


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

    lines = [re.sub(r"^[\s•\-*]+", "", ln).strip() for ln in raw.splitlines() if ln.strip()]
    projects: list[str] = []
    claims: list[dict] = []
    seen_claims: set[str] = set()

    for line in lines:
        low = line.lower()
        if any(w in low for w in ("project:", "platform", "system", "engine", "portal", "service")) and 10 < len(line) <= 100:
            if line not in projects:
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


def audit_claims_against_turns(
    claims: list[dict],
    turns: list[dict],
) -> list[ClaimAuditResult]:
    """
    Compare each resume claim against student spoken turns and cite exact turn indices.
    """
    student_turns = [t for t in turns if str(t.get("speaker", "")).lower() in ("student", "user")]
    results: list[ClaimAuditResult] = []

    for c in claims:
        claim_text = c.get("claim_text", "")
        skill_tag = c.get("skill_tag", "general")
        tokens = {
            w for w in re.findall(r"[a-z0-9+#.]{3,}", f"{skill_tag} {claim_text}".lower())
            if w not in {"built", "using", "with", "the", "and", "for", "from", "system", "project"}
        }

        matched_turns: list[int] = []
        depth_hits = 0
        for t in student_turns:
            txt = str(t.get("transcript", t.get("text", ""))).lower()
            if not txt:
                continue
            overlap = sum(1 for tok in tokens if tok in txt)
            if (skill_tag != "general" and skill_tag.lower() in txt) or overlap >= 2:
                idx = int(t.get("turn_index", 0))
                matched_turns.append(idx)
                if any(marker in txt for marker in _DEPTH_MARKERS) and len(txt.split()) >= 18:
                    depth_hits += 1

        if not matched_turns:
            results.append(ClaimAuditResult(
                claim_text=claim_text,
                skill_tag=skill_tag,
                status="unverified",
                cited_turn_indices=[],
                rationale="Not defended in spoken interview turns.",
            ))
        elif depth_hits >= 1:
            results.append(ClaimAuditResult(
                claim_text=claim_text,
                skill_tag=skill_tag,
                status="verified",
                cited_turn_indices=matched_turns,
                rationale=f"Defended with technical trade-offs/details in turn(s) {matched_turns}.",
            ))
        else:
            results.append(ClaimAuditResult(
                claim_text=claim_text,
                skill_tag=skill_tag,
                status="surface_level",
                cited_turn_indices=matched_turns,
                rationale=f"Mentioned in turn(s) {matched_turns}, but lacked architecture or failure-mode depth.",
            ))

    return results

"""Dynamic rubric scoring and voice-interview study roadmap builder."""

from typing import Any


def compute_weighted_score(dimension_scores: list[dict[str, Any]]) -> float:
    """
    Compute 0-100 overall readiness score from dynamic RubricDimension entries.
    Each item expects: {score, max_score, weight}.
    """
    if not dimension_scores:
        return 0.0
    total_weight = sum(float(d.get("weight", 0.0)) for d in dimension_scores) or 1.0
    weighted_sum = 0.0
    for d in dimension_scores:
        score = float(d.get("score", 0.0))
        max_score = float(d.get("max_score", 10.0)) or 10.0
        weight = float(d.get("weight", 0.0))
        weighted_sum += (max(0.0, min(score, max_score)) / max_score) * (weight / total_weight)
    return round(weighted_sum * 100.0, 2)


def generate_interview_roadmap(
    weaknesses: list[str],
    unverified_claims: list[str] | None = None,
) -> list[dict[str, Any]]:
    """Build a 4-week study roadmap focused on live technical interviews and claim defense."""
    focus_topic = weaknesses[0] if weaknesses else "Core CS & Trade-Off Articulation"
    claim_task = (
        f"Prepare failure-mode & latency metrics for: {unverified_claims[0][:80]}"
        if unverified_claims
        else "Document concrete latency, throughput, and bottleneck metrics for top 2 resume projects"
    )

    return [
        {
            "week": 1,
            "focus": f"Targeted Gap Repair: {focus_topic[:60]}",
            "tasks": [
                "Practice explaining core concepts aloud in under 90 seconds without filler words",
                "Compare two real design alternatives (e.g., B-Tree index vs Hash index, SQL vs NoSQL)",
                "Record a 10-minute self-practice AI voice mock and review turn citations",
            ],
        },
        {
            "week": 2,
            "focus": "Resume Claim Defense & Architecture Depth",
            "tasks": [
                claim_task,
                "Explain caching invalidation, database indexing, and retry/timeout handling on your main project",
                "Run a Technical Deep-Dive voice mock focusing on 'Why did you choose X over Y?'",
            ],
        },
        {
            "week": 3,
            "focus": "Scalability & Failure-Mode Reasoning",
            "tasks": [
                "Walk through how your API handles sudden traffic spikes, slow dependencies, and reconnects",
                "Practice behavioral STAR stories for conflict, ownership, and debugging under pressure",
                "Complete 2 mock interviews at medium-to-hard follow-up depth",
            ],
        },
        {
            "week": 4,
            "focus": "Final Placement Drive Readiness",
            "tasks": [
                "Complete a full timed 30-minute Formal placement mock interview",
                "Verify every resume bullet hits 'Verified' status on your scorecard",
                "Review faculty mentor notes and final readiness band score",
            ],
        },
    ]

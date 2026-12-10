"""Phase 1 verification tests: domain state machine and pruned API surface."""

import pytest

from backend.domain import InvalidTransitionError, SessionState, SessionStateMachine


def _collect_paths(routes, prefix: str = "") -> set[str]:
    paths: set[str] = set()
    for route in routes:
        if hasattr(route, "original_router"):
            sub_prefix = prefix + getattr(route.include_context, "prefix", "")
            paths.update(_collect_paths(route.original_router.routes, sub_prefix))
        elif hasattr(route, "routes"):
            paths.update(_collect_paths(route.routes, prefix + getattr(route, "prefix", "")))
        elif getattr(route, "path", None):
            paths.add(prefix + route.path)
    return paths


def test_session_state_machine_happy_path():
    sm = SessionStateMachine()
    assert sm.state == SessionState.CREATED
    assert not sm.can_accept_audio()

    sm.transition(SessionState.LIVE)
    assert sm.can_accept_audio()
    assert sm.can_evaluate()

    sm.transition(SessionState.EVALUATING)
    assert not sm.can_accept_audio()
    assert sm.can_evaluate()

    sm.transition(SessionState.COMPLETED)
    assert sm.state == SessionState.COMPLETED


def test_session_state_machine_rejects_invalid_transitions():
    sm = SessionStateMachine()
    with pytest.raises(InvalidTransitionError):
        sm.transition(SessionState.COMPLETED)

    sm.transition(SessionState.LIVE)
    sm.transition(SessionState.EVALUATING)
    sm.transition(SessionState.COMPLETED)
    with pytest.raises(InvalidTransitionError):
        sm.transition(SessionState.LIVE)


def test_coding_and_exam_routes_removed():
    from backend.main import app

    paths = _collect_paths(app.routes)
    for forbidden in ("/api/code/execute", "/exams", "/execution", "/drafts", "/code-review"):
        assert not any(p.startswith(forbidden) for p in paths), f"Unexpected coding route still mounted: {forbidden}"

    assert "/health" in paths
    assert "/api/speech-to-text/stream" in paths
    assert "/ws/interview/{session_id}" in paths
    assert "/me/assignments" in paths

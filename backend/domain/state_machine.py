"""Explicit interview session lifecycle state machine (State Pattern)."""

from .enums import SessionState


class InvalidTransitionError(ValueError):
    """Raised when an invalid session lifecycle transition is attempted."""


_ALLOWED_TRANSITIONS: dict[SessionState, set[SessionState]] = {
    SessionState.CREATED: {SessionState.LIVE, SessionState.FAILED},
    SessionState.LIVE: {SessionState.EVALUATING, SessionState.FAILED},
    SessionState.EVALUATING: {SessionState.COMPLETED, SessionState.FAILED},
    SessionState.COMPLETED: set(),
    SessionState.FAILED: set(),
}


class SessionStateMachine:
    """Enforces valid lifecycle transitions for a live AI interview session."""

    def __init__(self, initial_state: SessionState = SessionState.CREATED) -> None:
        self._state = initial_state

    @property
    def state(self) -> SessionState:
        return self._state

    def transition(self, target: SessionState) -> SessionState:
        """Move to target state if allowed; otherwise raise InvalidTransitionError."""
        if target == self._state:
            return self._state
        allowed = _ALLOWED_TRANSITIONS.get(self._state, set())
        if target not in allowed:
            raise InvalidTransitionError(
                f"Cannot transition interview session from {self._state.value} to {target.value}"
            )
        self._state = target
        return self._state

    def can_accept_audio(self) -> bool:
        return self._state == SessionState.LIVE

    def can_evaluate(self) -> bool:
        return self._state in {SessionState.LIVE, SessionState.EVALUATING}

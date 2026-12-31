"""Phase A.1 verification tests: single-role auth normalization, ownership IDOR protection, and preferences."""

import pytest
from fastapi import WebSocketDisconnect
from fastapi.testclient import TestClient

from backend.api import auth_api
from backend.domain import UserRole


def test_single_role_normalization_ignores_email_escalation():
    assert UserRole.USER.value == "user"
    assert auth_api._extract_role_from_payload({"email": "admin@company.com", "role": "admin"}) == "user"
    assert auth_api._extract_role_from_payload({"email": "faculty@college.edu", "cognito:groups": ["faculty"]}) == "user"
    assert auth_api._mock_role("admin@college.edu", "admin") == "user"


@pytest.mark.asyncio
async def test_session_ownership_isolation_idor_blocked(monkeypatch):
    from backend.main import app

    monkeypatch.setattr(auth_api, "USE_MOCK_AUTH", True)

    with TestClient(app) as client:
        reg_a = client.post("/auth/register", json={"email": "usera@example.com", "password": "Password123", "name": "User A", "role": "admin"})
        assert reg_a.status_code == 200
        data_a = reg_a.json()
        assert data_a["user"]["role"] == "user"
        headers_a = {"Authorization": f"Bearer {data_a['access_token']}"}

        reg_b = client.post("/auth/register", json={"email": "userb@example.com", "password": "Password123", "name": "User B"})
        assert reg_b.status_code == 200
        data_b = reg_b.json()
        assert data_b["user"]["role"] == "user"
        headers_b = {"Authorization": f"Bearer {data_b['access_token']}"}

        # User A creates a session
        sess_res = client.post("/interview/session", json={"job_role": "Backend Engineer"}, headers=headers_a)
        assert sess_res.status_code == 200
        sid = sess_res.json()["session_id"]

        # User B tries to access User A's session endpoints -> 403
        for method, path, body in (
            ("GET", f"/interview/history?session_id={sid}", None),
            ("GET", f"/interview/session/time-remaining?session_id={sid}", None),
            ("POST", f"/interview/message?session_id={sid}", {"message": "hello"}),
            ("POST", f"/interview/end?session_id={sid}", None),
        ):
            r = client.request(method, path, json=body, headers=headers_b)
            assert r.status_code == 403, f"Expected 403 for User B on {method} {path}, got {r.status_code}"

        # User B tries to read User A's resume claims -> 403
        uid_a = data_a["user"]["id"]
        r_res = client.get(f"/resumes/{uid_a}", headers=headers_b)
        assert r_res.status_code == 403

        # User A saves and reads their own typed preferences
        prefs_payload = {
            "voice": "aura-2-orion-en",
            "targetRole": "Backend Engineer",
            "company": "Stripe",
            "interviewStyle": "technical",
            "difficulty": "hard",
            "duration": 20,
        }
        put_res = client.put("/auth/preferences", json=prefs_payload, headers=headers_a)
        assert put_res.status_code == 200
        get_res = client.get("/auth/preferences", headers=headers_a)
        assert get_res.status_code == 200
        assert get_res.json()["targetRole"] == "Backend Engineer"
        assert get_res.json()["difficulty"] == "hard"

        # User B does not inherit User A's preferences
        get_b = client.get("/auth/preferences", headers=headers_b)
        assert get_b.status_code == 200
        assert get_b.json()["targetRole"] == "Software Engineer"

        # Unauthenticated WS connection to speech stream receives error and closes (4001)
        with client.websocket_connect(f"/api/speech-to-text/stream?session_id={sid}") as ws:
            err_msg = ws.receive_json()
            assert err_msg["type"] == "error"
            assert "token" in err_msg["error"].lower()
            with pytest.raises((WebSocketDisconnect, RuntimeError)):
                ws.receive_json()

        # User B attempting WS connect to User A's session receives 403 error and closes (4003)
        with client.websocket_connect(
            f"/api/speech-to-text/stream?session_id={sid}&token={data_b['access_token']}"
        ) as ws_b:
            err_msg = ws_b.receive_json()
            assert err_msg["type"] == "error"
            assert "forbidden" in err_msg["error"].lower() or "another user" in err_msg["error"].lower()

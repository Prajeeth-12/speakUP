"""
WebSocket Interview Session — V2.
Proper interview WS separate from the voice/STT WebSocket.
Manages interview state machine, streams structured events, supports reconnect.

Events (server → client):
  INTERVIEW_STARTED  {agenda, blueprint_summary}
  SYNC_TURNS         {turns}                 ← reconnect delta replay
  QUESTION           {turn_id, content, competency, section}
  FOLLOWUP           {turn_id, content}
  STATE_CHANGED      {new_state, section, competency}
  AGENT_STATUS       {status: thinking|deciding}
  INTERVIEW_ENDED    {reason, summary}
  ERROR              {code, message}

Messages (client → server):
  CANDIDATE_RESPONSE {content, turn_id}
  PING               {}
  PAUSE_REQUEST      {}
"""

import asyncio
import json
import logging
import uuid
from datetime import datetime

from fastapi import APIRouter, Query, WebSocket, WebSocketDisconnect
from starlette.websockets import WebSocketState

from backend.api.auth_api import _decode_token

logger = logging.getLogger(__name__)

router = APIRouter(tags=["interview-ws"])


async def _get_session_manager(session_id: str):
    try:
        from backend.services import get_session_registry
        registry = get_session_registry()
        return await registry.get_session_manager(session_id)
    except Exception:
        return None


async def _safe_send(ws: WebSocket, data: dict):
    try:
        if ws.client_state == WebSocketState.CONNECTED:
            await ws.send_json(data)
    except Exception:
        pass


@router.websocket("/ws/interview/{session_id}")
async def interview_ws(
    websocket: WebSocket,
    session_id: str,
    token: str | None = Query(None),
    last_turn_index: int = Query(-1),
):
    """
    Bidirectional WebSocket for a live interview session.
    Streams interviewer questions and receives candidate answers.
    Supports reconnection — resumes from last persisted state.
    """
    await websocket.accept()

    # Strict Authentication
    if not token:
        await _safe_send(websocket, {"type": "ERROR", "code": 401, "message": "Authentication token required"})
        await websocket.close(code=4001)
        return

    try:
        payload = await _decode_token(token)
        user_id = payload.get("sub")
        if not user_id:
            raise ValueError("Token missing sub claim")
    except Exception:
        await _safe_send(websocket, {"type": "ERROR", "code": 401, "message": "Invalid or expired token"})
        await websocket.close(code=4001)
        return

    from backend.services import get_session_registry
    registry = get_session_registry()
    try:
        is_owner = await registry.verify_session_owner(session_id, user_id)
    except ValueError:
        await _safe_send(websocket, {"type": "ERROR", "code": 404, "message": "Session not found"})
        await websocket.close(code=4004)
        return
    if not is_owner:
        await _safe_send(websocket, {"type": "ERROR", "code": 403, "message": "Forbidden: session belongs to another user"})
        await websocket.close(code=4003)
        return

    session_manager = await _get_session_manager(session_id)
    if not session_manager:
        await _safe_send(websocket, {"type": "ERROR", "code": 404, "message": "Session not found"})
        await websocket.close(code=4004)
        return

    logger.info(f"WS interview connected: session={session_id}")
    from backend.infrastructure.cache import get_session_store
    session_store = get_session_store()

    # Send interview started event (or replay missed turns on reconnect)
    try:
        if last_turn_index >= 0:
            missed = await session_store.get_turns_since(session_id, last_turn_index)
            if missed:
                await _safe_send(websocket, {"type": "SYNC_TURNS", "turns": missed})
        else:
            intro = session_manager.get_interviewer_introduction()
            await _safe_send(websocket, {
                "type": "INTERVIEW_STARTED",
                "session_id": session_id,
                "agenda": intro or "Welcome to your AI interview. I'll ask you a series of questions.",
            })

            # Send first question from the agent
            await _safe_send(websocket, {"type": "AGENT_STATUS", "status": "thinking"})
            first_response = await asyncio.to_thread(session_manager.process_message, "")
            if first_response:
                content = first_response.get("content", "")
                await session_store.save_turn(session_id, {"turn_index": 0, "speaker": "ai", "text": content})
                await _safe_send(websocket, {
                    "type": "QUESTION",
                    "turn_id": str(uuid.uuid4()),
                    "content": content,
                    "question_type": first_response.get("response_type", "question"),
                })
    except Exception as e:
        logger.error(f"WS intro failed: {type(e).__name__}")

    # Main message loop
    try:
        while True:
            try:
                raw = await asyncio.wait_for(websocket.receive_text(), timeout=300.0)
            except asyncio.TimeoutError:
                await _safe_send(websocket, {"type": "PING"})
                continue

            try:
                msg = json.loads(raw)
            except json.JSONDecodeError:
                continue

            msg_type = msg.get("type", "")

            if msg_type == "CANDIDATE_RESPONSE":
                content = msg.get("content", "").strip()
                if not content:
                    continue

                await _safe_send(websocket, {"type": "AGENT_STATUS", "status": "thinking"})

                try:
                    response = await asyncio.to_thread(session_manager.process_message, content)

                    if not response:
                        continue

                    resp_type = response.get("response_type", "question")
                    if resp_type == "closing":
                        await _safe_send(websocket, {
                            "type": "INTERVIEW_ENDED",
                            "reason": "agent_decision",
                            "content": response.get("content", ""),
                        })
                        break
                    else:
                        await _safe_send(websocket, {
                            "type": "QUESTION",
                            "turn_id": str(uuid.uuid4()),
                            "content": response.get("content", ""),
                            "question_type": resp_type,
                        })

                    # Check if interview should end
                    if session_manager.should_end_interview():
                        await _safe_send(websocket, {
                            "type": "INTERVIEW_ENDED",
                            "reason": "completion",
                        })
                        break

                except Exception as e:
                    logger.error(f"WS response processing error: {type(e).__name__}")
                    await _safe_send(websocket, {
                        "type": "ERROR",
                        "code": 500,
                        "message": "Failed to process your response. Please try again.",
                    })

            elif msg_type == "PING":
                await _safe_send(websocket, {"type": "PONG", "timestamp": datetime.utcnow().isoformat()})

            elif msg_type == "PAUSE_REQUEST":
                await _safe_send(websocket, {"type": "STATE_CHANGED", "new_state": "PAUSED"})

    except WebSocketDisconnect:
        logger.info(f"WS interview disconnected: session={session_id}")
    except Exception as e:
        logger.error(f"WS interview error: {type(e).__name__}")
    finally:
        logger.info(f"WS interview session ended: session={session_id}")

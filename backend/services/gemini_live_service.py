"""Opt-in Gemini 2.5 Flash Native Audio Dialog (Live API) helper for sub-500ms voice probes."""

import asyncio
import base64
import json
import os
import time
from typing import Any


DEFAULT_LIVE_MODEL = "models/gemini-2.5-flash-native-audio-preview-12-2025"


async def probe_gemini_live_audio(
    prompt: str = "Ask one short backend interview question about Redis caching.",
    model: str | None = None,
    api_key: str | None = None,
    timeout_seconds: float = 15.0,
) -> dict[str, Any]:
    """
    Open a Gemini Live BidiGenerateContent WebSocket, send a single turn, and measure
    setup time, time-to-first-audio (TTFA), audio bytes received, and total turn duration.
    """
    import websockets

    key = (api_key or os.environ.get("GOOGLE_API_KEY") or os.environ.get("GEMINI_API_KEY") or "").strip()
    if not key:
        return {"ok": False, "error": "GOOGLE_API_KEY is not configured"}

    target_model = model or os.environ.get("GEMINI_LIVE_MODEL", DEFAULT_LIVE_MODEL)
    ws_url = (
        "wss://generativelanguage.googleapis.com/ws/"
        f"google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContent?key={key}"
    )

    t0 = time.perf_counter()
    setup_ms = None
    ttfa_ms = None
    audio_bytes = 0
    audio_chunks = 0
    text_parts: list[str] = []

    try:
        async with websockets.connect(ws_url, open_timeout=10) as ws:
            await ws.send(json.dumps({
                "setup": {
                    "model": target_model,
                    "generationConfig": {"responseModalities": ["AUDIO"]},
                }
            }))
            await asyncio.wait_for(ws.recv(), timeout=8)
            setup_ms = round((time.perf_counter() - t0) * 1000)

            t_turn = time.perf_counter()
            await ws.send(json.dumps({
                "clientContent": {
                    "turns": [{"role": "user", "parts": [{"text": prompt}]}],
                    "turnComplete": True,
                }
            }))

            deadline = time.perf_counter() + timeout_seconds
            while time.perf_counter() < deadline:
                raw = await asyncio.wait_for(ws.recv(), timeout=max(0.5, deadline - time.perf_counter()))
                msg = json.loads(raw)
                server_content = msg.get("serverContent") or {}
                model_turn = server_content.get("modelTurn") or {}
                for part in model_turn.get("parts") or []:
                    inline = part.get("inlineData") or {}
                    if inline.get("data"):
                        chunk = base64.b64decode(inline["data"])
                        audio_bytes += len(chunk)
                        audio_chunks += 1
                        if ttfa_ms is None:
                            ttfa_ms = round((time.perf_counter() - t_turn) * 1000)
                    if part.get("text") and not part.get("thought"):
                        text_parts.append(str(part["text"]))
                if server_content.get("turnComplete"):
                    break

            total_ms = round((time.perf_counter() - t_turn) * 1000)
            # Gemini Live outputs 24kHz 16-bit mono PCM (48,000 bytes/sec)
            audio_duration_s = round(audio_bytes / 48000.0, 2)
            return {
                "ok": audio_bytes > 0 or bool(text_parts),
                "model": target_model,
                "setup_ms": setup_ms,
                "ttfa_ms": ttfa_ms,
                "total_turn_ms": total_ms,
                "audio_chunks": audio_chunks,
                "audio_bytes": audio_bytes,
                "audio_duration_s": audio_duration_s,
                "transcript_preview": "".join(text_parts).strip()[:160],
            }
    except Exception as exc:
        return {
            "ok": False,
            "model": target_model,
            "setup_ms": setup_ms,
            "error": f"{type(exc).__name__}: {exc}",
        }

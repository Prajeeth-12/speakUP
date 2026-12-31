---
module: voice-streaming
path: backend/api/speech_api.py
keywords: websocket, deepgram, stt, tts, streaming, ttfa, audio
---

# Voice Streaming API (★★★)

#module-voice #api-websocket #pattern-adapter

## Plain-Then-Tech Explanation

1. **Keeping a two-way live audio channel open without dropping mid-interview**
   * *Plain English*: A normal website request asks for a page and hangs up right away, which won't work for a 15-minute phone call. Our voice endpoint keeps one persistent two-way line open so your microphone audio streams up while the AI's voice streams back down — with quiet heartbeat pings so neither the cloud load balancer nor the speech service hangs up during pauses.
   * *Technical*: `backend/api/speech_api.py` exposes `WS /api/speech-to-text/stream?token=<jwt>&session_id=<sid>&last_turn_index=<n>`. It runs three concurrent coroutines (`audio_receiver`, `llm_tts_processor`, `sender`) decoupled by `asyncio.Queue` buffers, guards Deepgram `keep_alive()` with a `dg_alive` flag on `LiveTranscriptionEvents.Close`, and supports `last_turn_index` delta replay via `SessionStore`.

2. **Measuring exact voice speed (Time-To-First-Audio)**
   * *Plain English*: To prove our voice pipeline feels natural and fast, we time every single reply from the moment you finish speaking to the exact millisecond the first chunk of AI audio reaches your speaker.
   * *Technical*: `llm_tts_processor()` records `t_start = time.perf_counter()` when `client_turn_complete` flushes `pending_transcript`, logs `ttfa_ms` when the first `deepgram_tts_stream(sentence)` chunk arrives, emits a `turn_metrics` WebSocket event, and aggregates P50/P95 percentiles at `GET /api/speech/latency-stats`.

## Purpose
Manages real-time bidirectional audio streaming between the browser and Deepgram (`nova-3` STT + `aura-2` TTS), pipelining streamed LLM sentences into low-latency PCM audio chunks.

## Key Files

| File | Role |
|---|---|
| `backend/api/speech_api.py` | WebSocket `/api/speech-to-text/stream`, Deepgram STT/TTS clients, `llm_tts_processor()`, `/api/speech/latency-stats` |
| `frontend/src/services/api.ts` | `StreamingSpeechRecognition` WebSocket client, 16kHz PCM AudioWorklet/ScriptProcessor, VAD & `KeepAlive` |
| `frontend/src/hooks/useVoiceFirstInterview.ts` | Turn state machine (`user`/`ai`/`idle`), `voiceMessages` merging, `finishAnswer()` |
| `frontend/src/utils/streamingAudioPlayer.ts` | Queued Web Audio API 16kHz PCM playback with `onPlaybackStateChange` callback |

## Public Interface

| Protocol / Path | Auth | Description |
|---|---|---|
| `WS /api/speech-to-text/stream` | JWT (`?token=`) | Primary full-duplex interview voice stream (binary PCM in, JSON transcripts + base64 PCM out) |
| `GET /api/speech/latency-stats` | JWT | Returns live P50/P95 `llm_ms` and `ttfa_ms` telemetry |

## Internal Flow

```text
Browser WS ---> audio_receiver() ---> dg_conn.send(pcm_bytes) ---> Deepgram Nova-3
                     |                                                   |
         client_turn_complete                                     on_transcript()
                     v                                                   v
             transcript_queue <--------------------------------- pending_transcript
                     |
                     v
            llm_tts_processor()
              |-- session_manager.stream_voice_reply(transcript) -> sentence_queue
              |-- for each sentence -> deepgram_tts_stream(sentence) -> ws_send_queue
              |-- emit turn_metrics (ttfa_ms) + transcript (is_final: true) + turn_ended
                     |
                     v
                  sender() ---> Browser StreamingAudioPlayer
```

## Dependencies
| Direction | Module / Service | Via |
|---|---|---|
| **Uses** | Deepgram SDK (`nova-3` / `aura-2`), `AgentSessionManager`, `AdaptiveDepthEngine`, `SessionStore` | WebSocket & async HTTP |
| **Used by** | `frontend/src/services/api.ts` (`StreamingSpeechRecognition`) | `wss://speakup.prajeeth.tech/api/speech-to-text/stream` |

## Configuration
| Env Var | Purpose | Default |
|---|---|---|
| `DEEPGRAM_API_KEY` | Deepgram Nova-3 STT + Aura-2 TTS API key | Required |
| `DEEPGRAM_VOICE` | Default neural TTS voice model | `aura-2-asteria-en` |

## Token-Level Streaming & Gemini Live Benchmarks (Dec 31, 2026)
- **Active Production Pipeline (`Deepgram Nova-3 STT → gemini-3.1-flash-lite SSE _stream() → Deepgram Aura-2 TTS`):**
  - Cold stream: `ttft = 1,019 ms`, **`first_sentence = 1,152 ms`**, `total = 1,156 ms`
  - Warm stream: **`ttft = 392 ms`**, **`first_sentence = 566 ms`**, `total = 566 ms`
  - Live `/health` telemetry (5m + 30m checkup): **`p50_llm_ms = 842 ms`**, **`p95_llm_ms = 1,620 ms`**
- **Empty-Turn Hang Protection:** When `client_turn_complete` arrives with no speech captured (and no fallback `text`), `speech_api.py` immediately sends `{"type": "turn_ended", "empty_turn": true}` instead of leaving the UI stuck in `AI Thinking`.
- **Opt-In Experimental Probe (`backend/services/gemini_live_service.py`):** Verified `models/gemini-2.5-flash-native-audio-preview-12-2025` over `BidiGenerateContent` WebSocket (`ok: true`, `setup_ms = 229 ms`, `ttfa_ms = 3,411 ms`, `total_turn_ms = 8,183 ms`, `97` audio chunks / `4.8s` PCM). Retained as opt-in because Deepgram + `gemini-3.1-flash-lite` is **~6× faster on TTFA**.

## Testing
- Run: Check `GET /health` (`voice_engine.status == "ready"`, `latency_telemetry`, `llm_router`) and `GET /api/speech/latency-stats` after completing a live voice session.

## Related Notes
- [[00-SpeakUP-MOC]]
- [[Request-and-Voice-Flow]]
- [[Interviewer-and-Orchestrator]]
- [[Frontend-Architecture]]

---
module: architecture
path: 01-Architecture
keywords: voice-pipeline, websocket, deepgram, streaming, latency, ttfa
---

# Request & Voice Pipeline Flow (★★★)

#arch-voice-pipeline #api-websocket #pattern-adapter

## Plain-Then-Tech Explanation

1. **Streaming your voice directly to the server instead of trusting the browser**
   * *Plain English*: Built-in browser speech recognition breaks across browsers and mangles technical words like "PostgreSQL" or "Kafka". Instead, our app sends raw microphone audio continuously over a live connection to a specialist speech engine on the server so technical words appear accurately in real time.
   * *Technical*: `StreamingSpeechRecognition` (`frontend/src/services/api.ts`) captures 16kHz mono `Int16` PCM via Web Audio API and streams binary frames over `wss://.../api/speech-to-text/stream?token=<jwt>&session_id=<sid>` into `backend/api/speech_api.py`, which forwards frames directly to Deepgram `nova-3` (`encoding="linear16"`, `interim_results=True`, `punctuate=True`).

2. **Speaking sentence one while the AI is still writing sentence two**
   * *Plain English*: If you wait for the AI to finish writing a whole paragraph before converting it to speech, the pause feels awkward and robotic. Instead, the moment the AI finishes its first sentence, we immediately convert that sentence into audio and play it while the AI is still writing the rest.
   * *Technical*: `AgentSessionManager.stream_voice_reply()` (`backend/agents/orchestrator.py`) streams tokens from `llm.stream(lc_messages)`, splits on `re.compile(r"([.!?])\s+")`, and pushes each sentence onto an `asyncio.Queue` in `backend/api/speech_api.py` that immediately pipes into `deepgram_tts_stream(sentence)` (`aura-2-asteria-en`, `linear16`), cutting Time-To-First-Audio (TTFA) from `~3.8s` to `~1.1–1.4s`.

3. **Why we chose Chained Streaming (STT → Text LLM → TTS) over Direct Audio-to-Audio LLMs**
   * *Plain English*: Direct audio-to-audio AI models are slightly faster, but they are harder to control and sometimes say something slightly different from what they log. Our chained pipeline keeps our probing rules 100% predictable and guarantees every spoken word matches the transcript used for grading.
   * *Technical*: Because `InterviewerAgent` operates on verbatim Deepgram text, every turn is deterministically evaluated by `AdaptiveDepthEngine`, bounded by `build_bounded_context(recent_limit=6)`, guarded against repetition, and persisted verbatim for `audit_claims_against_turns()` and `qa_evaluations`.

## End-to-End Voice Turn Sequence

```text
[Browser Mic 16kHz PCM]
        |  binary WS frames (2730 bytes)
        v
[speech_api.py: audio_receiver()] ----> [Deepgram Nova-3 Streaming STT]
        |                                       | partial + final transcripts
        |  client_turn_complete (Space / Btn)   v
        +-------------------------------> [transcript_queue]
                                                |
                                                v
                                  [AdaptiveDepthEngine + ClaimTracker]
                                                |
                          +---------------------+---------------------+
                          | (daemon thread: 0ms delay)                | (streaming tokens)
                          v                                           v
               [Per-Turn Coach Feedback]              [Groq LLM stream_voice_reply()]
                                                              | yields sentence #1 immediately
                                                              v
                                                     [Deepgram Aura-2 TTS]
                                                              | base64 PCM chunks
                                                              v
[Browser StreamingAudioPlayer + ParticleAgent 'speaking'] <--- [ws_send_queue]
```

## Reactive Avatar State Mapping (`InterviewSession.tsx`)

| Live Phase | `liveAgentMode` | Visual Shader & UI Status |
|---|---|---|
| Waiting for user to speak | `listening` | Cyan ambient glow · `Your Turn` |
| User speaking into mic | `voice` | Active cyan pulse scaled by live `voiceActivityLevel` |
| Turn submitted (0–950ms) | `analyse` | Emerald/teal scan · `Analysing Answer` |
| Waiting for AI follow-up (>950ms) | `thinking` | Indigo/violet orbit · `AI Thinking` |
| AI voice audio playing | `speaking` | Sky/violet pulse driven by animated `speakingLevel` |

## Related Notes
- [[System-Architecture]]
- [[Voice-Streaming-API]]
- [[Interviewer-and-Orchestrator]]
- [[Frontend-Architecture]]

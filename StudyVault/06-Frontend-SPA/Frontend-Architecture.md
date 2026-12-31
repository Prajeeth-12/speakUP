---
module: frontend
path: frontend/src
keywords: react, vite, tailwind, webgl, particle-agent, ui-ux, presets
---

# Frontend SPA Architecture (★★★)

#module-frontend #pattern-adapter

## Plain-Then-Tech Explanation

1. **A live particle avatar that reacts to every moment of the interview**
   * *Plain English*: Instead of a dead loading spinner, a 3D particle silhouette sits on the right side of the screen and visibly shifts colors and energy as the interview flows — glowing cyan while listening to your voice, scanning emerald while analysing your answer, orbiting violet while thinking of a follow-up, and pulsing in rhythm as it speaks.
   * *Technical*: `InterviewSession.tsx` (`frontend/src/components/InterviewSession.tsx`) derives `liveAgentMode` (`listening` → `voice` → `analyse` → `thinking` → `speaking`) and drives `<AgentStageBackground mode={liveAgentMode} level={avatarEnergyLevel} />` hosting the pure-WebGL `ParticleAgent` (`frontend/src/components/ui/particle-agent.tsx`), while `CockpitChatStream.tsx` renders `liveMessages` from `useVoiceFirstInterview` inside LiveKit-style `AgentChatTranscript`.

2. **One clean navigation bar with zero duplicate menus or clutter**
   * *Plain English*: Every top-level tab has exactly one job — Home for quick-start company tracks, Interview for live voice sessions, Resume for your saved claims, Scorecards for past reports, and Settings tucked neatly inside the top-right user menu.
   * *Technical*: `CandidateLayout.tsx` (`frontend/src/components/CandidateLayout.tsx`) renders a LevelUP-style sticky header with `public/speakup-logo.png` on the left, a 4-item pill nav (`Home`, `Interview`, `Resume`, `Scorecards`) in the center, and a user dropdown (`Settings`, `Sign out`) on the right. `frontend/src/data/interviewPresets.ts` defines 6 Chennai recruiting tracks (Amazon AWS, ServiceNow, Zoho, HCLTech, TCS Prime, PayPal) paired with official vector SVGs in `company-logo.tsx`.

3. **Same-origin API guardrail & seamless Voice ↔ `Type` fallback**
   * *Plain English*: In production builds, we automatically block accidental `localhost` addresses from ever slipping into the live site. Inside the interview room, if your microphone isn't working, you can toggle **Type** mode at any time — which cleanly pauses the speech stream (zero idle timeout errors) and lets you finish the full interview by typing.
   * *Technical*: All REST/WS callers import from **`frontend/src/config/api.ts`** (backed by blank `frontend/.env.production` defaults for same-origin CloudFront routing). **`frontend/scripts/verify-prod-bundle.mjs`** runs inside `npm run build` and fails if any `localhost:<port>` or `127.0.0.1` URL enters `dist/assets/*.js`. `InterviewSession.tsx` provides a **`Type` → `Send`** fallback that calls `stopVoiceSession()` while typing and resumes `startVoiceSession()` on toggle-off. `ScorecardView.tsx` formats bold `Heading:` lead-ins, hides empty 30-day roadmaps, and `CandidateHomePage.tsx` fetches `limit=50` so session counts match `/scorecards`.

## Purpose
Delivers a monochrome-and-lavender (`#FFFFFF`, `#FAFAFA`, `#0A0A0A`, `#6D28D9`, `#947AFC`) React 18 SPA for resume management, one-click company-calibrated voice interviews, live transcript/avatar feedback, and post-interview scorecards.

## Key Files

| File | Role |
|---|---|
| `frontend/src/App.tsx` | Route definitions (`/`, `/login`, `/register`, `/home`, `/interview`, `/profile`, `/scorecards`, `/settings`) + `<MotionConfig reducedMotion="user">` |
| `frontend/src/components/CandidateLayout.tsx` | SpeakUP top pill navigation bar + user menu dropdown |
| `frontend/src/pages/CandidateHomePage.tsx` | `/home` dashboard with 6 Chennai company quick-start tracks + recent scorecards |
| `frontend/src/pages/Index.tsx` | `/interview` focused preset briefing + custom setup + saved-resume auto-attach |
| `frontend/src/components/InterviewSession.tsx` | Mic-only split cockpit (live `AgentChatTranscript` left, `ParticleAgent` right, slim mic bar bottom) |
| `frontend/src/hooks/useVoiceFirstInterview.ts` | WebSocket voice turn manager merging REST intro + live WS turns (`allMessages`) |
| `frontend/src/pages/ProfilePage.tsx` | `/profile` Resume & Claims hub + `/scorecards` dedicated scorecard viewer |
| `frontend/src/pages/SettingsPage.tsx` | Account details, Deepgram voice selector, sign out |

## Internal Flow

```text
/home (Pick AWS SDE Intern)
  |
  v
/interview?preset=aws-sde-intern (Index.tsx)
  |-- Auto-fetches GET /resumes/{user.id} -> pre-attaches saved resume
  |-- POST /interview/session + POST /interview/start
  v
InterviewSession.tsx (mic-only cockpit)
  |-- useVoiceFirstInterview -> wss://.../api/speech-to-text/stream
  |-- Left:  CockpitChatStream (liveMessages + Analysing/Thinking loader)
  |-- Right: AgentStageBackground (ParticleAgent WebGL shader)
  v
End Interview -> POST /interview/end -> PostInterviewReport (Q&A Accuracy + ScoreHero)
```

## Dependencies
| Direction | Module / Service | Via |
|---|---|---|
| **Uses** | FastAPI REST + WS endpoints, `framer-motion`, `lucide-react`, Web Audio API, WebGL | `frontend/src/services/api.ts` |
| **Used by** | End users via `https://speakup.prajeeth.tech` | CloudFront + S3 static bundle |

## Configuration
| Env Var | Purpose | Default |
|---|---|---|
| `VITE_API_BASE_URL` | Backend base URL (`""` for same-origin CloudFront) | `""` |
| `VITE_API_WS_URL` | Optional explicit WebSocket origin (auto-derived if omitted) | Derived from `window.location` |

## Testing
- Run: `cd frontend; npx tsc --noEmit; npm run build`
- Pattern: TypeScript strict check + Vite production bundle build + live browser/HMR verification.

## Related Notes
- [[00-SpeakUP-MOC]]
- [[Request-and-Voice-Flow]]
- [[Voice-Streaming-API]]
- [[Coach-and-QA-Accuracy]]

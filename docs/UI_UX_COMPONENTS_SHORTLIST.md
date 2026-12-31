# SpeakUP — Curated UI/UX Components Shortlist

**Tailored for:** Monochrome + Lavender Palette (`#FFFFFF`, `#FAFAFA`, `#0A0A0A`, `#6D28D9`, `#947AFC`)  
**Stack Compatibility:** React 18 · Vite · Tailwind CSS · `framer-motion` (already installed) · `lucide-react`  
**How to use:** Reply with the item numbers you like (e.g. `"add B1, BG2, P1, V2"`) and I will integrate them directly into the matching SpeakUP pages.

---

## 1. Buttons & Interactive Controls

| # | Component | Source | Best SpeakUP Page | Visual Effect & Why It Fits | License / Effort |
| :-: | :--- | :--- | :--- | :--- | :--- |
| **B1** | **Moving Border Button** | [Aceternity UI](https://ui.aceternity.com/components/moving-border) | `/interview` (`Start AI Voice Interview`) | Animated `#6D28D9` → `#947AFC` glowing beam tracing around the button border — draws instant focus to the primary CTA without loud gradients. | Free · Small |
| **B2** | **Pulsating Button** | [Magic UI](https://magicui.design/docs/components/pulsating-button) | Live Room (`Finish turn`) & `/home` hero CTA | Subtle concentric lavender pulse ring while the mic is listening — communicates live readiness effortlessly. | MIT · Tiny |
| **B3** | **Ripple Button** | [Magic UI](https://magicui.design/docs/components/ripple-button) | Quick-start Track `Start` buttons (`/home`) | Crisp tactile ripple from exact click position; makes card actions feel snappy and native. | MIT · Tiny |
| **B4** | **Magnetic Hover / Dock** | [Aceternity UI](https://ui.aceternity.com/components/floating-dock) / [Motion Primitives](https://motion-primitives.com) | Live Room footer (`Type`, `Finish turn`, `End`) | Gentle cursor magnetism + spring lift on icon buttons. | Free · Medium |
| **B5** | **Animated Copy / Share Button** | [Magic UI](https://magicui.design/docs/components/script-copy-button) | `/scorecards` (share summary) | Smooth icon morph from Copy → Checkmark with subtle toast feedback. | MIT · Tiny |

---

## 2. Backgrounds & Ambient Depth

| # | Component | Source | Best SpeakUP Page | Visual Effect & Why It Fits | License / Effort |
| :-: | :--- | :--- | :--- | :--- | :--- |
| **BG1** | **Aurora Background** | [Aceternity UI](https://ui.aceternity.com/components/aurora-background) | `/` Landing Hero & `/login` split panel | Ultra-soft drifting violet/white atmospheric glow — looks like Linear / Vercel and matches `#6D28D9` beautifully. | Free · Small |
| **BG2** | **Background Beams** | [Aceternity UI](https://ui.aceternity.com/components/background-beams) | `/` Landing Page Hero (subtle 15% opacity) | Fine animated SVG rays converging cleanly behind the headline and CTA; lightweight (zero WebGL overhead). | Free · Small |
| **BG3** | **Dot Pattern / Grid Mask** | [Magic UI](https://magicui.design/docs/components/dot-pattern) | `/home`, `/interview`, `/settings`, `/profile` | Subtle radial-masked dot matrix behind white cards so `#FAFAFA` surfaces feel crisp and architectural. | MIT · Tiny |
| **BG4** | **Warp / Perspective Grid** | [Magic UI](https://magicui.design/docs/components/warp-background) | `/interview` countdown (`3... 2... 1...`) | Subtle 3D perspective lines sweeping inward during the 3-second pre-interview countdown. | MIT · Small |
| **BG5** | **Wavy Background** | [Aceternity UI](https://ui.aceternity.com/components/wavy-background) | `/register` & `/login` dark left panel | Smooth slow sine-wave ribbons in deep indigo/violet behind `"Practice the interview before it counts."`. | Free · Small |

---

## 3. Scroll & Parallax Effects

| # | Component | Source | Best SpeakUP Page | Visual Effect & Why It Fits | License / Effort |
| :-: | :--- | :--- | :--- | :--- | :--- |
| **P1** | **Tracing Beam** | [Aceternity UI](https://ui.aceternity.com/components/tracing-beam) | `/scorecards` (`View`) & `PostInterviewReport` | Vertical animated lavender progress beam along the left side as you scroll through Score → Strengths → Q&A Accuracy. | Free · Small |
| **P2** | **Container Scroll Animation** | [Aceternity UI](https://ui.aceternity.com/components/container-scroll-animation) | `/` Landing Page product showcase | Tilts the live SpeakUP cockpit mockup from angled 3D perspective into flat full-screen view on scroll. | Free · Medium |
| **P3** | **Scroll Progress Bar** | [Magic UI](https://magicui.design/docs/components/scroll-progress) | `PostInterviewReport` & `/scorecards` | Razor-thin `2px` `#6D28D9` bar pinned at the top edge showing report reading progress. | MIT · Tiny |
| **P4** | **Blur Fade** | [Magic UI](https://magicui.design/docs/components/blur-fade) | `/home` tracks, `/scorecards` list, `/profile` claims | Staggered entrance animation (subtle vertical glide + blur → sharp) as cards scroll into view. | MIT · Tiny |
| **P5** | **Sticky Scroll Reveal** | [Aceternity UI](https://ui.aceternity.com/components/sticky-scroll-reveal) | `/` Landing Page ("How SpeakUP Works") | Steps pinned right-side preview (Resume → Live Voice → Q&A Scorecard) as the user scrolls through each step on the left. | Free · Medium |

---

## 4. Voice AI Visualizers & Audio Feedback

| # | Component | Source | Best SpeakUP Page | Visual Effect & Why It Fits | License / Effort |
| :-: | :--- | :--- | :--- | :--- | :--- |
| **V1** | **LiveKit Bar / Wave Audio Visualizer** | [LiveKit Agents UI](https://docs.livekit.io/agents/ui/) (`@agents-ui`) | Live Room bottom mic bar | Clean hardware-accelerated vertical frequency bars reacting directly to the user's mic / AI audio energy. | Open Source · Small |
| **V2** | **ElevenLabs 3D Voice Orb** | [ElevenLabs UI](https://ui.elevenlabs.io/docs/components/orb) | Optional toggle vs `ParticleAgent` in Live Room | Smooth Three.js state-driven glass/shader orb (`idle` / `listening` / `talking`) — great modern alternative or switchable avatar skin. | MIT · Medium |
| **V3** | **Live Scrolling Waveform** | [ElevenLabs UI](https://ui.elevenlabs.io/docs/components/live-waveform) | Live Room (`Voice status` sidebar card) | Real-time oscilloscope-style audio trace replacing the static horizontal energy bar. | MIT · Small |

---

## 5. Cards, Borders & Typography Micro-Interactions

| # | Component | Source | Best SpeakUP Page | Visual Effect & Why It Fits | License / Effort |
| :-: | :--- | :--- | :--- | :--- | :--- |
| **C1** | **Border Beam** | [Magic UI](https://magicui.design/docs/components/border-beam) | `/interview` active setup card & `PostInterviewReport` Score Hero | A single luminous violet beam orbiting the outer border of the highlighted card — sleek, minimal, zero clutter. | MIT · Tiny |
| **C2** | **Card Spotlight** | [Aceternity UI](https://ui.aceternity.com/components/card-spotlight) | `/home` Quick-start track cards | Soft cursor-following radial glow across each card's white surface on hover. | Free · Small |
| **C3** | **3D Tilt / Glare Card** | [Aceternity UI](https://ui.aceternity.com/components/3d-card-effect) | `/home` KPI cards or Landing mockup | Subtle perspective tilt following mouse position. | Free · Small |
| **C4** | **Number Ticker** | [Magic UI](https://magicui.design/docs/components/number-ticker) | `/home` (`Completed Sessions`, `Latest Score`, `Avg Readiness`) & Scorecard `Overall Index` | Counts smoothly up from `0` → `72` on load instead of popping in statically. | MIT · Tiny |
| **C5** | **Animated Gradient Text** | [Magic UI](https://magicui.design/docs/components/animated-gradient-text) | `/` Landing badge (`"Live Voice AI • Gemini 3.1 + Deepgram"`) | Subtle shimmer sliding across pill badge text. | MIT · Tiny |
| **C6** | **Morphing Popover / Fluid Tabs** | [Motion Primitives](https://motion-primitives.com) | `CandidateLayout` top pill nav & `/interview` Style/Difficulty selectors | Spring-animated sliding active pill indicator between tabs/options (feels like macOS/Linear). | Open Source · Small |
| **C7** | **Infinite Marquee** | [Magic UI](https://magicui.design/docs/components/marquee) | `/` Landing Page company logo strip | Smooth slow auto-scrolling row of target companies (AWS, ServiceNow, Zoho, HCLTech, TCS, PayPal, Stripe, Google). | MIT · Tiny |

---

## Top Recommended Combo (High Impact, Minimal Bloat)
If you want the cleanest upgrade set that looks **expensive and anti-AI-slop** without slowing down the app:
1. **Landing Page (`/`):** `BG1` (Aurora) + `P2` (Container Scroll) + `C7` (Company Marquee) + `C5` (Badge shimmer)
2. **Dashboard (`/home`):** `BG3` (Subtle dot grid) + `C4` (Number Ticker on KPIs) + `P4` (Blur Fade) + `R3`/`B3` (Ripple Start button)
3. **Interview Setup (`/interview`):** `B1` (Moving Border on `Start AI Voice Interview`) + `C6` (Sliding pill indicator on Style/Difficulty)
4. **Live Room:** `V1` (LiveKit-style audio bars inside mic bar) + `B2` (Pulsating mic indicator)
5. **Scorecards (`/scorecards` & Report):** `P3` (Top Scroll Progress) + `P1` (Tracing Beam along Q&A list) + `C4` (Animated score counter)

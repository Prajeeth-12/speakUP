import React from 'react';
import { useNavigate } from 'react-router-dom';
import Header from '@/components/Header';
import { ParticleAgent } from '@/components/ui/particle-agent';
import { ArrowRight, Mic, Brain, Search, Shield, Bot, BarChart3 } from 'lucide-react';

const LandingPage: React.FC = () => {
  const navigate = useNavigate();

  const features = [
    {
      icon: Bot,
      title: 'Adaptive AI Interviewer',
      desc: 'Context-aware questions and deterministic follow-up probing that adjust depth to your live answers.',
      tone: 'bg-sky-50 text-sky-700 border-sky-100',
    },
    {
      icon: Mic,
      title: 'Low-Latency Voice Studio',
      desc: 'Natural streaming speech-to-text and sentence-pipelined audio powered by Deepgram Nova-3 and Aura-2.',
      tone: 'bg-indigo-50 text-indigo-600 border-indigo-100',
    },
    {
      icon: Shield,
      title: 'Resume Claim Verification',
      desc: 'Extracts project claims and benchmarks, then cross-examines your technical trade-offs live.',
      tone: 'bg-sky-50 text-sky-700 border-sky-100',
    },
    {
      icon: Brain,
      title: 'Real-Time Coaching Memory',
      desc: 'Maintains structured interview memory so follow-ups stay focused even across long conversations.',
      tone: 'bg-indigo-50 text-indigo-600 border-indigo-100',
    },
    {
      icon: BarChart3,
      title: 'Evidence-Grounded Scorecards',
      desc: 'Every score traces directly back to verbatim transcript turn IDs instead of generic summaries.',
      tone: 'bg-sky-50 text-sky-700 border-sky-100',
    },
    {
      icon: Search,
      title: 'Targeted Study Roadmaps',
      desc: 'Builds focused 4-week practice plans from exact gaps and unverified claims surfaced in your interview.',
      tone: 'bg-indigo-50 text-indigo-600 border-indigo-100',
    },
  ];

  return (
    <div className="min-h-screen bg-[#040814] text-white flex flex-col">
      <Header variant="gladia" />

      {/* Split Dark-Ocean Hero matching the Gladia + ParticleAgent composition */}
      <section
        id="hero-section"
        className="relative overflow-hidden"
        style={{
          background:
            'radial-gradient(62% 72% at 72% 46%, rgba(14, 165, 233, 0.16) 0%, rgba(29, 78, 216, 0.11) 38%, rgba(4, 8, 20, 0.96) 76%, #030611 100%)',
        }}
      >
        {/* Subtle ocean horizon ambient glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-[1100px] h-[420px] rounded-full blur-3xl opacity-35"
          style={{
            background: 'radial-gradient(ellipse at center, rgba(56, 189, 248, 0.25), rgba(37, 99, 235, 0.1), transparent 72%)',
          }}
        />

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-8 pt-10 pb-8 lg:pt-14 lg:pb-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-4 items-center min-h-[540px]">
            {/* Left Copy & CTA Column */}
            <div className="lg:col-span-5 text-left space-y-6">
              {/* Live Telemetry Pill */}
              <div className="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-white/[0.04] border border-white/10 text-xs text-slate-300 backdrop-blur-md">
                <span className="inline-flex items-center gap-1.5 font-medium text-sky-300">
                  <span className="w-1.5 h-1.5 rounded-full bg-sky-400 animate-pulse" />
                  Live
                </span>
                <span className="h-3 w-px bg-white/15" />
                <span className="text-slate-300/90 tabular-nums">1.1s end-to-end voice latency</span>
              </div>

              <h1 className="text-4xl sm:text-5xl xl:text-[3.65rem] font-bold text-white leading-[1.04] tracking-tight font-display">
                The one-stop
                <br />
                studio for{' '}
                <span className="bg-gradient-to-r from-sky-400 via-cyan-300 to-blue-400 bg-clip-text text-transparent">
                  voice AI
                </span>
              </h1>

              <p className="text-sm sm:text-base text-slate-400 max-w-md leading-relaxed">
                From streaming speech-to-speech probing to resume claim audits, practice adaptive technical interviews with deterministic follow-ups and turn-cited scorecards.
              </p>

              {/* Primary + Secondary Pill Buttons */}
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => navigate('/register')}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-white text-slate-950 text-xs sm:text-sm font-semibold hover:bg-sky-50 transition-all shadow-[0_0_24px_rgba(255,255,255,0.16)] cursor-pointer"
                >
                  <span>Start practicing</span>
                  <ArrowRight size={15} />
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/login')}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-white/[0.04] hover:bg-white/[0.09] border border-white/15 text-xs sm:text-sm font-medium text-slate-200 transition-colors backdrop-blur-sm cursor-pointer"
                >
                  <span>Sign in</span>
                </button>
              </div>
            </div>

            {/* Right Column: Clean Idle ParticleAgent Bust (no surrounding lines or controls) */}
            <div className="lg:col-span-7 relative flex flex-col items-center justify-center min-h-[470px] sm:min-h-[540px]">
              <div className="relative w-full h-[480px] sm:h-[540px]">
                <ParticleAgent
                  state="idle"
                  className="absolute inset-0 !bg-transparent"
                />
                {/* Bottom fade so shoulders dissolve seamlessly into canvas */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#030611] via-[#030611]/75 to-transparent"
                />
              </div>
            </div>
          </div>

          {/* Trusted / Engineering Stack Strip at Bottom of Hero */}
          <div className="mt-10 pt-7 border-t border-white/[0.07] text-center">
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400 mb-5">
              Engineered for high-bar SDE interviews across modern engineering stacks
            </p>
            <div className="flex flex-wrap items-center justify-center gap-x-10 gap-y-3 text-sm sm:text-base font-semibold tracking-tight text-slate-400/75">
              <span>Deepgram Nova-3</span>
              <span>Gemini Adaptive LLM</span>
              <span>FastAPI WebSockets</span>
              <span>PostgreSQL</span>
              <span>AWS Cloud</span>
              <span>Turn-Cited Audits</span>
            </div>
          </div>
        </div>
      </section>

      {/* Capabilities Grid on crisp Slate/White matching the blue-tone inner pages */}
      <section id="features-section" className="py-20 px-4 sm:px-6 bg-white text-slate-900 border-t border-slate-200/80">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-12">
            <span className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-sky-50 border border-sky-200/80 text-xs font-semibold text-sky-700 uppercase tracking-wider mb-3">
              Voice-First Interview Suite
            </span>
            <h2 className="text-3xl sm:text-4xl font-bold text-slate-900 mb-3 font-display">
              Engineered for Real Interview Readiness
            </h2>
            <p className="text-slate-600 max-w-xl mx-auto text-sm sm:text-base">
              Streaming speech interaction paired with deterministic adaptive depth and structured evidence auditing.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map(({ icon: Icon, title, desc, tone }) => (
              <div
                key={title}
                className="group bg-white rounded-2xl p-6 border border-slate-200/90 shadow-[0_1px_3px_rgba(15,23,42,0.04)] hover:-translate-y-0.5 hover:border-sky-200 hover:shadow-[0_10px_28px_rgba(14,165,233,0.08)] transition-all flex flex-col"
              >
                <div
                  className={`w-11 h-11 rounded-xl border flex items-center justify-center mb-4 transition-transform group-hover:scale-105 ${tone}`}
                >
                  <Icon size={20} />
                </div>
                <h3 className="text-base font-bold text-slate-900 mb-2 font-display">{title}</h3>
                <p className="text-sm text-slate-600 leading-relaxed flex-1">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Clean Footer */}
      <footer className="bg-slate-950 border-t border-slate-800/80 text-slate-400 py-8 px-4 sm:px-6 text-xs mt-auto">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-sky-600 text-white flex items-center justify-center shrink-0">
              <Mic size={15} />
            </div>
            <div>
              <span className="font-bold text-slate-200 block text-xs">AI Voice Interview</span>
              <span className="text-slate-400 text-[11px]">Adaptive Voice Platform</span>
            </div>
          </div>
          <p className="text-slate-400 text-center sm:text-right">
            Deepgram Streaming Voice · Adaptive Probing · Evidence-Grounded Scorecards
          </p>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;

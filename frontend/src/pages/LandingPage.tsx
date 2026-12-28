import React from 'react';
import { useNavigate } from 'react-router-dom';
import Header from '@/components/Header';
import GladiaHeroCanvas from '@/components/GladiaHeroCanvas';
import { ParticleAgent } from '@/components/ui/particle-agent';
import { Mic, Brain, Search, Shield, Bot, BarChart3 } from 'lucide-react';

const LandingPage: React.FC = () => {
  const navigate = useNavigate();

  const features = [
    {
      icon: Bot,
      title: 'Adaptive AI Interviewer',
      desc: 'Context-aware questions and deterministic follow-up probing that adjust depth to your live answers.',
      tone: 'bg-purple-50 text-purple-700 border-purple-100',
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
      tone: 'bg-purple-50 text-purple-700 border-purple-100',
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
      tone: 'bg-purple-50 text-purple-700 border-purple-100',
    },
    {
      icon: Search,
      title: 'Targeted Study Roadmaps',
      desc: 'Builds focused 4-week practice plans from exact gaps and unverified claims surfaced in your interview.',
      tone: 'bg-indigo-50 text-indigo-600 border-indigo-100',
    },
  ];

  return (
    <div className="min-h-screen bg-white text-black flex flex-col">
      <Header variant="gladia" />

      {/* Exact Gladia hero-section structure, white base + heroCanvas + bottom eclipse gradient */}
      <section
        id="hero-section"
        className="relative flex flex-col min-h-screen overflow-hidden bg-white"
      >
        <div className="hero-bg absolute inset-0 z-0">
          <GladiaHeroCanvas />
        </div>

        {/* Exact Gladia .hero-section:after bottom fade to #000 */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[45%] z-[2]"
          style={{
            background:
              'linear-gradient(to bottom, transparent 0%, rgba(0, 0, 0, 0.15) 25%, rgba(0, 0, 0, 0.45) 55%, rgba(0, 0, 0, 0.85) 85%, #000 100%)',
          }}
        />

        {/* Hero Main Content matching Gladia's centered hierarchy */}
        <div className="relative z-[3] flex flex-col items-center justify-center w-full pt-28 sm:pt-32 px-4 sm:px-8 text-center">
          {/* Live announce pill */}
          <div className="inline-flex items-center gap-2 py-1 pr-3.5 pl-1.5 rounded-full bg-white border border-black/12 mb-7 shadow-2xs">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-black/[0.06] text-black/80 text-xs font-medium">
              <span className="w-1.5 h-1.5 rounded-full bg-[#947AFC] animate-pulse" />
              Live
            </span>
            <span className="text-xs sm:text-sm text-black/65">
              1.1s end-to-end voice probing &amp; claim audits
            </span>
          </div>

          <h1 className="text-[42px] sm:text-[64px] lg:text-[79px] font-normal leading-[1.12] tracking-[-1.6px] text-black text-center max-w-4xl">
            The one-stop studio
            <br />
            for voice AI
          </h1>

          <p className="mt-6 text-base sm:text-[20px] font-normal leading-relaxed tracking-[-0.2px] text-black/75 max-w-[720px] text-center">
            From real-time speech-to-speech probing to resume claim audits, practice adaptive technical interviews with deterministic follow-ups and turn-cited scorecards.
          </p>

          {/* Exact Gladia btn-primary (white) + btn-secondary (translucent tinted pill) */}
          <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
            <button
              type="button"
              onClick={() => navigate('/register')}
              className="px-6 py-3 rounded-full bg-white text-black text-sm font-medium hover:bg-white/90 shadow-sm transition-all cursor-pointer"
            >
              Start practicing
            </button>
            <button
              type="button"
              onClick={() => navigate('/login')}
              className="px-6 py-3 rounded-full bg-black/[0.06] hover:bg-black/[0.1] border border-black/10 text-black text-sm font-medium transition-all cursor-pointer backdrop-blur-xs"
            >
              Sign in
            </button>
          </div>

          <a
            href="#features-section"
            className="mt-8 inline-flex flex-col items-center gap-3 text-[10px] font-medium tracking-[0.22em] uppercase text-black/50 hover:text-black/85 transition-colors"
          >
            <span>Explore</span>
            <span aria-hidden="true" className="w-px h-7 bg-black/30" />
          </a>

          {/* Clean idle ParticleAgent anchored seamlessly inside the lower black eclipse zone */}
          <div className="relative w-full max-w-[460px] h-[300px] sm:h-[340px] mx-auto mt-2">
            <ParticleAgent
              state="idle"
              className="absolute inset-0 !bg-transparent"
            />
          </div>
        </div>

        {/* Bottom belt text over black eclipse horizon matching Gladia */}
        <div className="relative z-[3] mt-auto pb-8 pt-4 px-4 text-center">
          <p className="text-xs uppercase tracking-[0.06em] text-white/55 mb-4">
            Built with <span className="text-white font-medium">Deepgram Streaming</span> and{' '}
            <span className="text-white font-medium">Adaptive Claim Verification</span>
          </p>
          <div className="flex flex-wrap items-center justify-center gap-x-10 gap-y-2 text-sm font-medium text-white/60">
            <span>Deepgram Nova-3</span>
            <span>Gemini Adaptive LLM</span>
            <span>FastAPI WebSockets</span>
            <span>PostgreSQL</span>
            <span>Turn-Cited Audits</span>
          </div>
        </div>
      </section>

      {/* Capabilities Grid */}
      <section id="features-section" className="py-20 px-4 sm:px-6 bg-white border-t border-slate-200/80">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-12">
            <span className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-purple-50 border border-purple-200/80 text-xs font-semibold text-purple-700 uppercase tracking-wider mb-3">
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
                className="group bg-white rounded-2xl p-6 border border-slate-200/90 shadow-[0_1px_3px_rgba(15,23,42,0.04)] hover:-translate-y-0.5 hover:border-purple-200 hover:shadow-[0_10px_28px_rgba(148,122,252,0.12)] transition-all flex flex-col"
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
      <footer className="bg-black border-t border-white/10 text-slate-400 py-8 px-4 sm:px-6 text-xs mt-auto">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-[#947AFC] text-white flex items-center justify-center shrink-0">
              <Mic size={15} />
            </div>
            <div>
              <span className="font-bold text-white block text-xs">AI Voice Interview</span>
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

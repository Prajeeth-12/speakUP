import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Header from '@/components/Header';
import { ParticleAgent, ParticleAgentState } from '@/components/ui/particle-agent';
import { LiquidNavbar, NimbusIcons } from '@/components/ui/liquid-glass-navbar';
import { Mic, Brain, Search, Shield, Bot, BarChart3 } from 'lucide-react';

const AGENT_STATES: { state: ParticleAgentState; label: string }[] = [
  { state: 'idle', label: 'Idle' },
  { state: 'listening', label: 'Listening' },
  { state: 'thinking', label: 'Thinking' },
  { state: 'voice', label: 'Voice' },
  { state: 'research', label: 'Research' },
  { state: 'review', label: 'Review' },
  { state: 'analyse', label: 'Analyse' },
  { state: 'reading', label: 'Reading' },
  { state: 'speaking', label: 'Speaking' },
  { state: 'streaming', label: 'Streaming' },
  { state: 'error', label: 'Error' },
  { state: 'asleep', label: 'Asleep' },
];

const LandingPage: React.FC = () => {
  const navigate = useNavigate();
  const [agentState, setAgentState] = useState<ParticleAgentState>('idle');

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
    <div className="min-h-screen bg-white text-slate-900 flex flex-col">
      {/* Gladia-style white-to-ocean-blue atmospheric hero */}
      <div
        className="relative overflow-hidden"
        style={{
          background:
            'linear-gradient(180deg, #FFFFFF 0%, #F4F9FF 22%, #BAE6FD 46%, #3B82F6 66%, #1E3A8A 82%, #040B1D 95%, #000000 100%)',
        }}
      >
        <Header variant="gladia" />

        {/* Orbital hairline circles & node accent matching Gladia visual geometry */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 flex justify-center">
          <div className="relative w-[960px] h-[960px] -mt-20">
            <div className="absolute inset-x-0 top-[145px] h-px bg-slate-900/[0.08]" />
            <div className="absolute left-1/2 top-[340px] -translate-x-1/2 -translate-y-1/2 w-[780px] h-[780px] rounded-full border border-slate-900/[0.08]" />
            <div className="absolute left-1/2 top-[590px] -translate-x-1/2 -translate-y-1/2 w-[460px] h-[460px] rounded-full border border-white/15">
              <span className="absolute -top-1 left-1/2 -translate-x-1/2 w-2 h-2 rounded-sm bg-slate-900/70" />
              <span className="hidden sm:block absolute -top-6 left-1/2 -translate-x-1/2 text-[10px] font-mono text-slate-900/50">
                voice_node
              </span>
            </div>
          </div>
        </div>

        <section id="hero-section" className="relative z-10 max-w-5xl mx-auto px-4 pt-10 pb-16 sm:pt-14 sm:pb-20 text-center">
          {/* Live Pill */}
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/90 border border-slate-200/90 text-xs font-medium text-slate-700 mb-7 shadow-2xs backdrop-blur-sm">
            <span className="w-1.5 h-1.5 rounded-full bg-sky-500 animate-pulse" />
            <span className="font-semibold text-slate-900">Live</span>
            <span className="text-slate-600">Real-time voice probing &amp; claim verification</span>
          </div>

          <h1 className="text-4xl sm:text-6xl font-bold text-slate-950 leading-[1.06] tracking-tight mb-5 font-display max-w-3xl mx-auto">
            The one-stop studio{' '}
            <span className="block sm:inline">for AI voice interviews</span>
          </h1>

          <p className="text-base sm:text-lg text-slate-800/90 max-w-2xl mx-auto mb-8 leading-relaxed font-normal">
            From real-time speech-to-speech probing to resume claim audits, practice technical interviews with live feedback built for real-world depth.
          </p>

          {/* Liquid Glass CTA Pill */}
          <div className="flex justify-center mb-12">
            <LiquidNavbar
              tone="light"
              compact={false}
              defaultActive={0}
              items={[
                { label: 'Start practicing', icon: NimbusIcons.drop, fx: 'drop' },
                { label: 'Sign in', icon: NimbusIcons.user, fx: 'wave' },
              ]}
              onChange={(idx) => navigate(idx === 0 ? '/register' : '/login')}
            />
          </div>

          <div className="text-[10px] font-semibold tracking-[0.22em] text-slate-900/55 uppercase mb-8">
            Explore
            <div className="w-px h-5 bg-slate-900/20 mx-auto mt-2" />
          </div>

          {/* Centerpiece Particle Agent inside Dark Ocean Horizon Showcase */}
          <div className="mx-auto max-w-4xl rounded-3xl bg-black/95 border border-white/10 shadow-[0_24px_80px_rgba(2,6,23,0.75)] px-4 pt-6 pb-5 overflow-hidden">
            <div className="flex justify-center">
              <ParticleAgent state={agentState} width={540} height={330} />
            </div>

            {/* 12-state Pill Bar matching 21st.dev Particle Agent */}
            <div className="mt-2 flex justify-center">
              <div className="inline-flex items-center gap-1 p-1.5 rounded-full bg-white/[0.06] border border-white/10 overflow-x-auto max-w-full">
                {AGENT_STATES.map((item) => {
                  const active = agentState === item.state;
                  return (
                    <button
                      key={item.state}
                      type="button"
                      onClick={() => setAgentState(item.state)}
                      className={`px-3 py-1 rounded-full text-[11px] font-medium whitespace-nowrap transition-all cursor-pointer ${
                        active
                          ? 'bg-white/20 text-white shadow-xs'
                          : 'text-slate-400 hover:text-slate-200 hover:bg-white/[0.06]'
                      }`}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <p className="mt-8 text-[11px] font-semibold uppercase tracking-[0.18em] text-sky-100/80">
            Powered by Deepgram Streaming STT · Adaptive Depth Engine · Turn-Cited Audits
          </p>
        </section>
      </div>

      {/* Capabilities Grid on crisp Slate/White matching the blue-tone frontend */}
      <section id="features-section" className="py-20 px-4 sm:px-6 bg-white border-t border-slate-200/80">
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

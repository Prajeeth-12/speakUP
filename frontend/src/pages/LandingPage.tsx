import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Header from '@/components/Header';
import { ParticleAgent, ParticleAgentState } from '@/components/ui/particle-agent';
import { LiquidNavbar, NimbusIcons } from '@/components/ui/liquid-glass-navbar';
import { Mic, Brain, Search, Shield, Bot, BarChart3, Sparkles } from 'lucide-react';

const LandingPage: React.FC = () => {
  const navigate = useNavigate();
  const [agentState, setAgentState] = useState<ParticleAgentState>('idle');

  const agentStates: { state: ParticleAgentState; label: string; fx: 'glow' | 'drop' | 'spin' | 'wave' }[] = [
    { state: 'idle', label: 'Idle', fx: 'glow' },
    { state: 'listening', label: 'Listen', fx: 'drop' },
    { state: 'thinking', label: 'Probe', fx: 'spin' },
    { state: 'voice', label: 'Speak', fx: 'wave' },
  ];

  const ctaItems = [
    { label: 'Start Voice Interview', icon: NimbusIcons.drop, fx: 'drop' as const },
    { label: 'Sign In', icon: NimbusIcons.user, fx: 'wave' as const },
  ];

  const features = [
    {
      icon: Bot,
      title: 'Adaptive AI Interviewer',
      desc: 'Context-aware questions and deterministic follow-up probing that adjust depth to your live answers.',
    },
    {
      icon: Mic,
      title: 'Low-Latency Voice Studio',
      desc: 'Natural streaming speech-to-text and sentence-pipelined audio powered by Deepgram Nova-3 and Aura-2.',
    },
    {
      icon: Shield,
      title: 'Resume Claim Verification',
      desc: 'Extracts project claims and benchmarks, then cross-examines your technical trade-offs live.',
    },
    {
      icon: Brain,
      title: 'Real-Time Coaching Memory',
      desc: 'Maintains structured interview memory so follow-ups stay focused even across long conversations.',
    },
    {
      icon: BarChart3,
      title: 'Evidence-Grounded Scorecards',
      desc: 'Every score traces directly back to verbatim transcript turn IDs instead of generic summaries.',
    },
    {
      icon: Search,
      title: 'Targeted Study Roadmaps',
      desc: 'Builds focused 4-week practice plans from exact gaps and unverified claims surfaced in your interview.',
    },
  ];

  return (
    <div className="min-h-screen bg-[#020817] text-white flex flex-col selection:bg-sky-500/30">
      <Header tone="dark" />

      {/* Gladia-inspired Deep Ocean Blue Atmospheric Hero */}
      <section
        id="hero-section"
        className="relative pt-14 pb-24 sm:pt-18 sm:pb-28 px-4 overflow-hidden"
        style={{
          background:
            'radial-gradient(ellipse 80% 55% at 50% -10%, rgba(14, 165, 233, 0.24), transparent 65%), radial-gradient(circle at 50% 52%, rgba(2, 132, 199, 0.20), rgba(3, 19, 48, 0.55) 45%, #020817 78%)',
        }}
      >
        {/* Ocean atmospheric glow layers & curved luminous horizon */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            backgroundImage:
              'linear-gradient(rgba(56, 189, 248, 0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(56, 189, 248, 0.04) 1px, transparent 1px)',
            backgroundSize: '64px 64px',
            maskImage: 'radial-gradient(ellipse 75% 65% at 50% 45%, black 15%, transparent 75%)',
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-56 left-1/2 -translate-x-1/2 w-[130%] h-[340px] rounded-[100%] border-t border-sky-400/30 bg-gradient-to-b from-sky-500/15 via-blue-900/15 to-transparent blur-md"
        />

        <div className="max-w-5xl mx-auto relative z-10 text-center">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-sky-950/70 border border-sky-400/30 text-xs font-semibold text-sky-200 mb-6 backdrop-blur-md shadow-[0_0_24px_rgba(14,165,233,0.18)]">
            <Sparkles size={13} className="text-cyan-300" />
            <span>AI Voice Interview · Deep Ocean Audio Engine</span>
          </div>

          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-white leading-[1.1] mb-4 tracking-tight font-display">
            Master Technical Interviews{' '}
            <span className="bg-gradient-to-r from-sky-300 via-cyan-200 to-blue-400 bg-clip-text text-transparent">
              With Real-Time Voice AI
            </span>
          </h1>

          <p className="text-sm sm:text-lg text-slate-300 max-w-2xl mx-auto mb-8 leading-relaxed">
            Practice realistic voice interviews with adaptive follow-up depth, live resume claim verification, and turn-cited scorecards.
          </p>

          {/* Centerpiece Particle Robot + Interactive Liquid Controls */}
          <div className="flex flex-col items-center justify-center my-4">
            <div className="relative flex items-center justify-center">
              <div
                aria-hidden="true"
                className="absolute w-72 h-72 rounded-full bg-sky-500/20 blur-3xl pointer-events-none"
              />
              <ParticleAgent state={agentState} size={248} />
            </div>

            {/* Liquid Glass Pill for Robot Voice States */}
            <div className="mt-2 mb-7">
              <LiquidNavbar
                tone="dark"
                items={agentStates.map((s) => ({
                  label: s.label,
                  fx: s.fx,
                  icon:
                    s.state === 'idle'
                      ? NimbusIcons.home
                      : s.state === 'listening'
                      ? NimbusIcons.drop
                      : s.state === 'thinking'
                      ? NimbusIcons.globe
                      : NimbusIcons.user,
                }))}
                active={agentStates.findIndex((s) => s.state === agentState)}
                onChange={(idx) => setAgentState(agentStates[idx].state)}
              />
            </div>

            {/* Liquid Action Bar */}
            <div className="flex flex-col items-center gap-3">
              <LiquidNavbar
                tone="dark"
                compact={false}
                items={ctaItems}
                defaultActive={0}
                onChange={(idx) => {
                  if (idx === 0) navigate('/register');
                  else navigate('/login');
                }}
              />
              <span className="text-xs text-sky-200/70">
                Interactive liquid controls · Move cursor over the particle agent
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Capabilities Grid — Ocean Glass Cards */}
      <section
        id="features-section"
        className="py-20 px-4 sm:px-6 bg-gradient-to-b from-[#030D24] via-[#041230] to-[#020817] border-t border-sky-400/15"
      >
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-12">
            <span className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-sky-500/10 border border-sky-400/25 text-xs font-semibold text-sky-300 uppercase tracking-wider mb-3">
              Voice-First Interview Suite
            </span>
            <h2 className="text-3xl sm:text-4xl font-bold text-white mb-3 font-display">
              Engineered for Real Interview Readiness
            </h2>
            <p className="text-slate-300 max-w-xl mx-auto text-sm sm:text-base">
              Streaming speech interaction paired with deterministic adaptive depth and structured evidence auditing.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map(({ icon: Icon, title, desc }) => (
              <div
                key={title}
                className="group rounded-2xl p-6 bg-slate-900/55 backdrop-blur-md border border-sky-400/15 hover:border-sky-400/40 hover:bg-slate-900/80 shadow-[0_8px_30px_rgba(2,8,23,0.45)] hover:-translate-y-0.5 transition-all flex flex-col"
              >
                <div className="w-11 h-11 rounded-xl bg-sky-500/15 border border-sky-400/30 text-sky-300 flex items-center justify-center mb-4 transition-transform group-hover:scale-105">
                  <Icon size={20} />
                </div>
                <h3 className="text-base font-bold text-white mb-2 font-display">{title}</h3>
                <p className="text-sm text-slate-300 leading-relaxed flex-1">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Ocean Footer */}
      <footer className="bg-[#020612] border-t border-sky-400/15 text-slate-400 py-8 px-4 sm:px-6 text-xs mt-auto">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-sky-500 to-blue-600 text-white flex items-center justify-center shrink-0">
              <Mic size={15} />
            </div>
            <div>
              <span className="font-bold text-slate-100 block text-xs">AI Voice Interview</span>
              <span className="text-sky-300/80 text-[11px]">Adaptive Ocean Studio</span>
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

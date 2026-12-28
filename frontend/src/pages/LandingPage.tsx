import React from 'react';
import { Link } from 'react-router-dom';
import Header from '@/components/Header';
import { Mic, Brain, Search, Shield, ArrowRight, Bot, BarChart3, Sparkles } from 'lucide-react';

const LandingPage: React.FC = () => {
  const features = [
    {
      icon: Bot,
      title: 'Adaptive AI Interviewer',
      desc: 'Context-aware questions and deterministic follow-up probing that adjust depth to your live answers.',
      tone: 'bg-indigo-50 text-indigo-600 border-indigo-100',
    },
    {
      icon: Mic,
      title: 'Low-Latency Voice Studio',
      desc: 'Natural streaming speech-to-text and sentence-pipelined audio powered by Deepgram Nova-3 and Aura-2.',
      tone: 'bg-cyan-50 text-cyan-700 border-cyan-100',
    },
    {
      icon: Shield,
      title: 'Resume Claim Verification',
      desc: 'Extracts project claims and benchmarks, then cross-examines your technical trade-offs live.',
      tone: 'bg-indigo-50 text-indigo-600 border-indigo-100',
    },
    {
      icon: Brain,
      title: 'Real-Time Coaching Memory',
      desc: 'Maintains structured interview memory so follow-ups stay focused even across long conversations.',
      tone: 'bg-cyan-50 text-cyan-700 border-cyan-100',
    },
    {
      icon: BarChart3,
      title: 'Evidence-Grounded Scorecards',
      desc: 'Every score traces directly back to verbatim transcript turn IDs instead of generic summaries.',
      tone: 'bg-indigo-50 text-indigo-600 border-indigo-100',
    },
    {
      icon: Search,
      title: 'Targeted Study Roadmaps',
      desc: 'Builds focused 4-week practice plans from exact gaps and unverified claims surfaced in your interview.',
      tone: 'bg-cyan-50 text-cyan-700 border-cyan-100',
    },
  ];

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 flex flex-col">
      <Header />

      {/* Hero */}
      <section
        id="hero-section"
        className="relative text-center pt-16 pb-20 sm:pt-20 sm:pb-24 px-4 overflow-hidden bg-gradient-to-b from-slate-50 via-indigo-50/40 to-white border-b border-slate-200/70"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-[640px] h-[320px] rounded-full bg-indigo-400/10 blur-3xl"
        />

        <div className="max-w-4xl mx-auto relative z-10">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-indigo-200/80 text-xs font-semibold text-indigo-700 mb-6 shadow-2xs">
            <Sparkles size={13} className="text-cyan-600" />
            <span>AI Voice Interview · Adaptive Voice Platform</span>
          </div>

          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-slate-900 leading-[1.12] mb-5 tracking-tight font-display">
            Next-Gen Interview Preparation{' '}
            <span className="bg-gradient-to-r from-indigo-600 to-cyan-600 bg-clip-text text-transparent">
              Powered by Real-Time Voice AI
            </span>
          </h1>

          <p className="text-base sm:text-lg text-slate-600 max-w-2xl mx-auto mb-8 leading-relaxed">
            Practice realistic voice mock interviews with adaptive follow-up depth, resume claim verification, and turn-cited competency scorecards.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3.5">
            <Link
              to="/login"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm shadow-sm hover:shadow-[0_8px_24px_rgba(79,70,229,0.28)] transition-all"
            >
              <span>Sign In to Studio</span>
              <ArrowRight size={16} />
            </Link>
            <Link
              to="/register"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-xl border border-slate-300 bg-white text-slate-800 font-semibold text-sm hover:bg-slate-50 hover:border-slate-400 transition-all"
            >
              Create Free Account
            </Link>
          </div>
        </div>
      </section>

      {/* Symmetrical 3x2 Capabilities Grid */}
      <section id="features-section" className="py-20 px-4 sm:px-6 bg-white">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-12">
            <span className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-indigo-50 border border-indigo-200/70 text-xs font-semibold text-indigo-700 uppercase tracking-wider mb-3">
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
                className="group bg-white rounded-2xl p-6 border border-slate-200/90 shadow-[0_1px_3px_rgba(15,23,42,0.04)] hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-[0_10px_28px_rgba(79,70,229,0.08)] transition-all flex flex-col"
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

      {/* Bottom CTA */}
      <section className="py-16 px-4 bg-gradient-to-br from-slate-950 via-indigo-950 to-slate-950 border-t border-slate-800/80">
        <div className="max-w-2xl mx-auto text-center">
          <h2 className="text-3xl font-bold text-white mb-4 font-display">
            Ready for your next technical interview?
          </h2>
          <p className="text-slate-300 mb-8 text-sm sm:text-base leading-relaxed">
            Upload your resume, pick a target engineering role, and practice live voice probing with real feedback.
          </p>
          <Link
            to="/register"
            className="inline-flex items-center gap-2 px-7 py-3.5 rounded-xl bg-indigo-500 hover:bg-indigo-400 text-white font-bold text-sm transition-all shadow-lg shadow-indigo-950/50"
          >
            <span>Start Practicing Free</span>
            <ArrowRight size={16} />
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-slate-950 border-t border-slate-800/80 text-slate-400 py-8 px-4 sm:px-6 text-xs mt-auto">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-indigo-600 text-white flex items-center justify-center shrink-0">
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

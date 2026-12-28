import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Header from '@/components/Header';
import GladiaHeroCanvas from '@/components/GladiaHeroCanvas';
import { ParticleAgent } from '@/components/ui/particle-agent';
import { Mic } from 'lucide-react';

const STEPS = [
  {
    n: '01',
    title: 'Upload your resume',
    body: 'We pull out the projects and claims on it: the stack you used, the numbers you quoted.',
  },
  {
    n: '02',
    title: 'Talk it through',
    body: 'The interviewer asks about those claims out loud. If an answer stays surface-level, it asks a harder follow-up.',
  },
  {
    n: '03',
    title: 'Read the report',
    body: 'Every score points to the exact thing you said, plus a short study plan for the gaps.',
  },
];

const LandingPage: React.FC = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-white text-black flex flex-col">
      <Header variant="gladia" />

      {/* 1. Hero: Gladia canvas, text only */}
      <section id="hero-section" className="relative flex flex-col min-h-[100svh] overflow-hidden bg-white">
        <div className="absolute inset-0 z-0">
          <GladiaHeroCanvas />
        </div>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[45%] z-[2]"
          style={{
            background:
              'linear-gradient(to bottom, transparent 0%, rgba(0,0,0,.15) 25%, rgba(0,0,0,.45) 55%, rgba(0,0,0,.85) 85%, #000 100%)',
          }}
        />

        <div className="relative z-[3] flex flex-1 flex-col items-center justify-center px-5 sm:px-8 pt-32 pb-40 text-center">
          <h1 className="max-w-4xl text-[44px] sm:text-[64px] lg:text-[79px] font-normal leading-[1.1] tracking-[-0.02em] text-black">
            Practice the interview
            <br />
            before it counts.
          </h1>

          <p className="mt-6 max-w-[640px] text-[17px] sm:text-[20px] leading-relaxed text-black/65">
            Upload your resume, pick a role, and talk. The interviewer asks about what you actually built,
            pushes when an answer is thin, and gives you a report that quotes what you said.
          </p>

          <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => navigate('/register')}
              className="h-12 px-7 rounded-full bg-white text-black text-[15px] font-medium shadow-[0_1px_2px_rgba(0,0,0,.08)] ring-1 ring-black/5 hover:bg-white/90 transition-colors cursor-pointer"
            >
              Start free
            </button>
            <button
              type="button"
              onClick={() => navigate('/login')}
              className="h-12 px-7 rounded-full bg-white/75 backdrop-blur-md border border-black/15 text-black text-[15px] font-medium hover:bg-white transition-colors cursor-pointer"
            >
              Sign in
            </button>
          </div>

          <a
            href="#interviewer"
            className="mt-12 inline-flex flex-col items-center gap-3 text-[10px] font-medium tracking-[0.22em] uppercase text-white/85 hover:text-white transition-colors"
          >
            <span>Explore</span>
            <span aria-hidden="true" className="w-px h-7 bg-white/45" />
          </a>
        </div>
      </section>

      {/* 2. Interviewer stage: pure black so the white particles render at full contrast */}
      <section id="interviewer" className="relative scroll-mt-24 bg-black text-white">
        <div className="mx-auto max-w-[900px] px-5 pt-24 sm:pt-28 pb-16 sm:pb-24 text-center">
          <p className="text-[11px] font-medium tracking-[0.22em] uppercase text-white/55">Meet your interviewer</p>
          <ParticleAgent state="idle" className="relative mt-4 h-[440px] sm:h-[580px] w-full" />
          <p className="mt-3 text-[15px] text-white/60">It waits while you think. Move your cursor.</p>
        </div>
      </section>

      {/* 3. How it works */}
      <section id="how-it-works" className="scroll-mt-24 bg-white px-5 sm:px-8 py-20 sm:py-28">
        <div className="mx-auto max-w-6xl">
          <h2 className="text-[32px] sm:text-[44px] font-normal tracking-[-0.02em] leading-tight">How it works</h2>
          <ol className="mt-12 grid gap-px overflow-hidden rounded-2xl border border-black/[0.08] bg-black/[0.08] md:grid-cols-3">
            {STEPS.map((s) => (
              <li key={s.n} className="bg-white p-7 sm:p-8">
                <span className="font-mono text-xs text-black/40">{s.n}</span>
                <h3 className="mt-6 text-xl font-medium tracking-[-0.01em]">{s.title}</h3>
                <p className="mt-3 text-[15px] leading-relaxed text-black/60">{s.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* 4. Sample report */}
      <section id="sample-report" className="scroll-mt-24 bg-[#FAFAFA] border-y border-black/[0.06] px-5 sm:px-8 py-20 sm:py-28">
        <div className="mx-auto grid max-w-6xl items-center gap-12 lg:grid-cols-2">
          <div>
            <h2 className="text-[32px] sm:text-[44px] font-normal tracking-[-0.02em] leading-tight">
              A report that shows its work
            </h2>
            <p className="mt-5 max-w-md text-[17px] leading-relaxed text-black/60">
              No vague "communication: 7/10". Each finding links back to the turn where it happened, so you know
              exactly which answer to fix.
            </p>
          </div>

          <figure className="rounded-2xl border border-black/[0.08] bg-white p-6 sm:p-7 shadow-[0_1px_2px_rgba(0,0,0,.04)]">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-medium tracking-[0.16em] uppercase text-black/40">Example</span>
              <span className="rounded-full bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-700 ring-1 ring-amber-200">
                Surface-level
              </span>
            </div>
            <p className="mt-5 text-sm text-black/50">Resume claim</p>
            <p className="mt-1 text-[17px] font-medium">"Cut API latency by 40% with Redis caching"</p>
            <blockquote className="mt-5 border-l-2 border-black/15 pl-4 text-[15px] leading-relaxed text-black/70">
              "We added Redis in front of the database and it got a lot faster."
              <footer className="mt-2 font-mono text-xs text-black/40">Turn 6</footer>
            </blockquote>
            <p className="mt-5 text-[15px] leading-relaxed text-black/60">
              Next time, say what you cached, how you handled invalidation, and how you measured the 40%.
            </p>
          </figure>
        </div>
      </section>

      {/* 5. Closing CTA */}
      <section className="relative overflow-hidden bg-black px-5 py-24 sm:py-32 text-center text-white">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-full h-[900px] w-[1400px] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-60 blur-3xl"
          style={{ background: 'radial-gradient(closest-side, rgba(140,40,255,.55), rgba(140,40,255,0))' }}
        />
        <div className="relative">
          <h2 className="text-[32px] sm:text-[48px] font-normal tracking-[-0.02em] leading-tight !text-white">
            Your next interview is a rehearsal.
          </h2>
          <button
            type="button"
            onClick={() => navigate('/register')}
            className="mt-9 h-12 px-7 rounded-full bg-white text-black text-[15px] font-medium hover:bg-white/90 transition-colors cursor-pointer"
          >
            Start free
          </button>
        </div>
      </section>

      {/* 6. Footer */}
      <footer className="bg-black border-t border-white/10 px-5 sm:px-8 py-8 text-sm text-white/50">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 sm:flex-row">
          <div className="flex items-center gap-2.5 text-white">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#947AFC]">
              <Mic size={14} />
            </span>
            <span className="font-medium">AI Voice Interview</span>
            <span className="text-white/40">© 2026</span>
          </div>
          <nav className="flex items-center gap-6">
            <a href="#how-it-works" className="hover:text-white transition-colors">How it works</a>
            <Link to="/login" className="hover:text-white transition-colors">Sign in</Link>
          </nav>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;

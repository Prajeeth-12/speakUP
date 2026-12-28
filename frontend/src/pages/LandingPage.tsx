import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ParticleAgent } from '@/components/ui/particle-agent';
import { InteractiveHoverButton } from '@/components/ui/interactive-hover-button';
import { SpotlightCard } from '@/components/ui/spotlight-card';
import { BorderBeam } from '@/components/ui/border-beam';
import WebThreads from '@/components/ui/WebThreads';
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
    <div
      className="min-h-screen bg-white text-[#0A0A0A] flex flex-col antialiased"
      style={{ fontFamily: '"Plus Jakarta Sans", system-ui, -apple-system, sans-serif' }}
    >
      {/* 1. Split Editorial Hero — richer lavender atmosphere, clean top row, no top navbar */}
      <section
        id="hero-section"
        className="relative pb-16 sm:pb-24 px-6 border-b border-[#947AFC]/30 bg-[#FAF7FF] overflow-hidden"
        style={{
          backgroundImage:
            'radial-gradient(90% 75% at 18% 10%, rgba(148, 122, 252, 0.36) 0%, rgba(243, 239, 254, 0.92) 38%, rgba(255, 255, 255, 0.92) 76%), radial-gradient(70% 70% at 86% 82%, rgba(109, 40, 217, 0.24) 0%, rgba(148, 122, 252, 0.28) 38%, rgba(255, 255, 255, 0) 72%)',
        }}
      >
        {/* Minimal Landing Header Row */}
        <div className="relative z-20 max-w-6xl mx-auto pt-6 pb-10 sm:pb-14 flex items-center justify-between gap-4">
          <Link to="/" className="inline-flex items-center gap-2.5 shrink-0">
            <span className="w-8 h-8 rounded-full bg-[#161618] text-[#947AFC] inline-flex items-center justify-center">
              <Mic size={15} />
            </span>
            <span className="text-[15px] font-semibold tracking-[-0.1px] text-[#0A0A0A]">
              AI Voice Interview
            </span>
          </Link>

          <div className="flex items-center gap-2 shrink-0">
            <Link
              to="/login"
              className="rounded-full px-4 py-2 text-[14px] font-semibold text-[#0A0A0A] hover:bg-black/[0.05] transition-colors"
            >
              Sign in
            </Link>
            <Link
              to="/register"
              className="rounded-full bg-[#6D28D9] text-white px-5 py-2 text-[14px] font-semibold hover:bg-black transition-colors"
            >
              Sign up
            </Link>
          </div>
        </div>

        <div className="relative z-10 max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* Left Copy & Pill CTAs */}
          <div className="lg:col-span-6 flex flex-col items-start text-left gap-6">
            <h1 className="text-[36px] sm:text-[56px] font-bold leading-[1.08] tracking-[-1.4px] text-[#0A0A0A] text-balance">
              Practice the interview{' '}
              <span className="bg-gradient-to-r from-[#6D28D9] via-[#7C3AED] to-[#947AFC] bg-clip-text text-transparent">
                before it counts.
              </span>
            </h1>

            <p className="text-[16px] leading-[26px] text-[#18181B] max-w-xl text-pretty">
              Upload your resume, pick a role, and talk. The interviewer asks about what you actually built,
              pushes when an answer is thin, and gives you a report that quotes what you said.
            </p>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <InteractiveHoverButton
                type="button"
                text="Start free"
                variant="violet"
                onClick={() => navigate('/register')}
                className="px-6 py-3"
              />
              <button
                type="button"
                onClick={() => navigate('/login')}
                className="inline-flex items-center justify-center rounded-full bg-white/90 text-[#0A0A0A] border border-[#947AFC]/30 px-6 py-3 text-[14px] font-semibold transition-colors hover:bg-white cursor-pointer"
              >
                Sign in
              </button>
            </div>
          </div>

          {/* Dedicated Pure-Black Right-Side Stage (#000000) with ambient lavender halo */}
          <div className="lg:col-span-6 relative">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -inset-4 rounded-[36px] bg-gradient-to-tr from-[#6D28D9]/25 via-[#947AFC]/25 to-[#FF9FFC]/20 blur-2xl"
            />
            <div className="relative bg-black rounded-[24px] border border-[#947AFC]/45 ring-1 ring-[#6D28D9]/25 overflow-hidden shadow-[0_28px_75px_-12px_rgba(109,40,217,0.34)]">
              <ParticleAgent
                state="idle"
                className="relative h-[400px] sm:h-[520px] w-full"
              />
            </div>
          </div>
        </div>
      </section>

      {/* 2. How It Works (Clean Editorial 3-Column on Rich Soft Lavender Surface) */}
      <section
        id="how-it-works"
        className="scroll-mt-24 bg-gradient-to-b from-[#EFE7FF] via-[#F5F0FF] to-[#FAF7FF] py-16 sm:py-20 px-6 border-b border-[#947AFC]/25"
      >
        <div className="max-w-5xl mx-auto flex flex-col gap-8">
          <div className="space-y-2">
            <span
              className="inline-block text-[11px] font-semibold uppercase tracking-[0.14em] text-[#6D28D9]"
              style={{ fontFamily: '"Red Hat Mono", monospace' }}
            >
              Workflow
            </span>
            <h2 className="text-[28px] sm:text-[36px] font-bold tracking-[-0.7px] leading-[1.16] text-[#0A0A0A]">
              How it works
            </h2>
          </div>

          <ol className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {STEPS.map((s) => (
              <li key={s.n}>
                <SpotlightCard
                  spotlightColor="rgba(109, 40, 217, 0.14)"
                  className="h-full p-6 flex flex-col gap-2.5 border-[#947AFC]/30 shadow-[0_8px_28px_-14px_rgba(109,40,217,0.18)]"
                >
                  <span
                    className="inline-flex w-fit px-2.5 py-0.5 rounded-full bg-[#F3EFFE] border border-[#947AFC]/25 text-[12px] font-semibold text-[#6D28D9] tabular-nums"
                    style={{ fontFamily: '"Red Hat Mono", monospace' }}
                  >
                    {s.n}
                  </span>
                  <h3 className="text-[18px] font-semibold tracking-[-0.2px] leading-[26px] text-[#0A0A0A] mt-1">
                    {s.title}
                  </h3>
                  <p className="text-[14px] leading-[22px] text-[#52525B] text-pretty">
                    {s.body}
                  </p>
                </SpotlightCard>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* 3. Sample Report (Evidence-grounded scorecard preview with lavender double-bezel) */}
      <section
        id="sample-report"
        className="scroll-mt-24 bg-gradient-to-b from-[#FAF7FF] to-[#F3EFFE]/55 py-16 sm:py-20 px-6 border-b border-[#947AFC]/20"
      >
        <div className="max-w-5xl mx-auto grid items-center gap-10 lg:grid-cols-2">
          <div>
            <span
              className="inline-block text-[11px] font-semibold uppercase tracking-[0.14em] text-[#6D28D9] mb-2"
              style={{ fontFamily: '"Red Hat Mono", monospace' }}
            >
              Claim Audit
            </span>
            <h2 className="text-[28px] sm:text-[36px] font-bold tracking-[-0.7px] leading-[1.16] text-[#0A0A0A]">
              A report that shows its work
            </h2>
            <p className="mt-4 max-w-md text-[16px] leading-[26px] text-[#52525B]">
              No vague &ldquo;communication: 7/10&rdquo;. Each finding links back to the turn where it happened, so you know
              exactly which answer to fix.
            </p>
          </div>

          <div className="rounded-[24px] bg-[#EDE5FF]/80 border border-[#947AFC]/30 p-2 shadow-[0_18px_45px_-20px_rgba(109,40,217,0.28)]">
            <figure className="relative overflow-hidden rounded-[18px] border border-[#947AFC]/20 bg-white p-6">
              <BorderBeam duration={8} />
              <div className="flex items-center justify-between">
                <span
                  className="text-[12px] font-semibold tracking-[0.6px] uppercase text-[#6D28D9]"
                  style={{ fontFamily: '"Red Hat Mono", monospace' }}
                >
                  Example
                </span>
                <span className="rounded-full bg-[#FEF3C7] px-2.5 py-1 text-[12px] font-semibold text-[#B45309]">
                  Surface-level
                </span>
              </div>
              <p className="mt-5 text-[13px] text-[#71717A]">Resume claim</p>
              <p className="mt-1 text-[16px] font-semibold text-[#0A0A0A]">
                &ldquo;Cut API latency by 40% with Redis caching&rdquo;
              </p>
              <blockquote className="mt-4 border-l-2 border-[#6D28D9]/55 pl-4 text-[14px] leading-[22px] text-[#18181B]">
                &ldquo;We added Redis in front of the database and it got a lot faster.&rdquo;
                <footer
                  className="mt-2 text-[12px] font-medium text-[#6D28D9]"
                  style={{ fontFamily: '"Red Hat Mono", monospace' }}
                >
                  Turn 6
                </footer>
              </blockquote>
              <p className="mt-4 text-[14px] leading-[22px] text-[#52525B]">
                Next time, say what you cached, how you handled invalidation, and how you measured the 40%.
              </p>
            </figure>
          </div>
        </div>
      </section>

      {/* 4. Closing CTA with WebThreads WebGL backdrop */}
      <section className="relative overflow-hidden bg-black text-white py-24 sm:py-28 px-6 flex flex-col items-center text-center gap-6">
        <div className="absolute inset-0 opacity-85">
          <WebThreads
            colors={['#5227FF', '#FF9FFC']}
            coreColor="#FFFFFF"
            threadCount={6}
            spread={0.18}
            lightMode={false}
            speed={0.2}
            frequency={5}
            taper={1}
            position={0.5}
            pinch={0.5}
            nodes={1}
            angle={0}
            glow={0.02}
            falloff={0.6}
            thickness={1.1}
            brightness={0.6}
            opacity={1}
            depth={0}
            pulses={0}
            mirror
            shimmer={false}
            fade={0}
            grain={0.05}
            intro
            mouseInteraction
            mouseStrength={0.5}
            pulseOnClick
            paused={false}
          />
        </div>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/55 via-black/20 to-black/65"
        />
        <h2 className="relative z-10 text-[28px] sm:text-[42px] font-bold tracking-[-0.8px] leading-tight !text-white">
          Your next interview is a rehearsal.
        </h2>
        <InteractiveHoverButton
          type="button"
          text="Start free"
          variant="light"
          onClick={() => navigate('/register')}
          className="relative z-10 px-7 py-3"
        />
      </section>

      {/* 5. Minimal Footer */}
      <footer className="bg-black border-t border-[#1F1F1F] px-6 py-8 text-[13px] text-[#A1A1AA]">
        <div className="max-w-5xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 text-white">
            <span className="w-7 h-7 rounded-full bg-[#1C1C1F] border border-[#1F1F1F] text-[#947AFC] inline-flex items-center justify-center">
              <Mic size={13} />
            </span>
            <span className="font-semibold">AI Voice Interview</span>
            <span className="text-[#71717A]">© 2026</span>
          </div>
          <nav className="flex items-center gap-6">
            <a href="#how-it-works" className="hover:text-white transition-colors">
              How it works
            </a>
            <a href="#sample-report" className="hover:text-white transition-colors">
              Sample report
            </a>
            <Link to="/login" className="hover:text-white transition-colors">
              Sign in
            </Link>
          </nav>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;

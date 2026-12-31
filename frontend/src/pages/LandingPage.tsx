import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ParticleAgent } from '@/components/ui/particle-agent';
import { InteractiveHoverButton } from '@/components/ui/interactive-hover-button';
import { SpotlightCard } from '@/components/ui/spotlight-card';
import { AuroraBackground } from '@/components/ui/aurora-background';
import { BentoCard } from '@/components/ui/bento-grid';
import WebThreads from '@/components/ui/WebThreads';
import { ScrollProgressBar } from '@/components/ui/motion/ScrollProgressBar';
import { CompanyMarquee } from '@/components/ui/motion/CompanyMarquee';
import {
  Mic,
  FileSearch,
  Layers,
  AudioLines,
  SlidersHorizontal,
  Plus,
} from 'lucide-react';

const SUPPORTED_ROLES = [
  'Software Engineer',
  'Backend Developer',
  'Frontend Developer',
  'Full Stack Developer',
  'Data Scientist',
  'ML Engineer',
  'DevOps Engineer',
  'Product Manager',
];

const STEPS = [
  {
    n: '01',
    title: 'Upload your resume',
    body: 'Upload a PDF, DOCX, or TXT resume. Our parser extracts your projects, stack, and measurable claims before the session starts.',
  },
  {
    n: '02',
    title: 'Talk through live follow-ups',
    body: 'Answer out loud in real time. When an explanation stays high-level, the interviewer asks a deeper follow-up on the exact claim.',
  },
  {
    n: '03',
    title: 'Review your turn-cited report',
    body: 'Every rubric score and claim verdict links back to the exact turn you spoke, paired with a focused study plan for weak areas.',
  },
];

const CAPABILITIES = [
  {
    icon: FileSearch,
    tag: 'Resume Intelligence',
    title: 'Grounded in what you actually built',
    body: 'Instead of generic textbook trivia, questions target the frameworks, architectures, and metrics written on your resume.',
  },
  {
    icon: Layers,
    tag: 'Adaptive Depth',
    title: 'Follow-ups that react to your answer',
    body: 'Surface-level answers trigger targeted technical probing; strong answers advance to edge cases, trade-offs, and scale.',
  },
  {
    icon: AudioLines,
    tag: 'Real-Time Voice',
    title: 'Natural back-and-forth conversation',
    body: 'Low-latency speech-to-text, live transcript captions, and clear voice playback keep the pace close to a real phone or onsite screen.',
  },
  {
    icon: SlidersHorizontal,
    tag: 'Flexible Setup',
    title: 'Match the interview you are prepping for',
    body: 'Choose your role, target company, optional job description, duration (5 to 30 min), difficulty, and interviewer style.',
  },
];

const FAQS = [
  {
    q: 'What resume formats are supported?',
    a: 'You can upload PDF, DOCX, or plain TXT resumes in your profile or directly inside the interview setup screen. Skills, projects, and verifiable claims are extracted automatically.',
  },
  {
    q: 'Do I need special hardware or headphones?',
    a: 'Any standard laptop microphone works, though headphones in a quiet room give the cleanest live transcription and prevent echo while the AI interviewer is speaking.',
  },
  {
    q: 'How does the interviewer decide what follow-up to ask?',
    a: 'After each turn, the interviewer evaluates technical depth against your resume claims and target role. If an answer is brief or vague, it probes deeper before moving to the next topic.',
  },
  {
    q: 'What is included in the post-interview scorecard?',
    a: 'You receive an overall readiness score, per-dimension breakdown, claim-by-claim audit quoting your exact turns, and prioritized topics to practice before your next session.',
  },
];

const LandingPage: React.FC = () => {
  const navigate = useNavigate();
  const [openFaq, setOpenFaq] = useState<number>(0);

  return (
    <div
      className="min-h-screen bg-white text-[#0A0A0A] flex flex-col antialiased"
      style={{ fontFamily: '"Plus Jakarta Sans", system-ui, -apple-system, sans-serif' }}
    >
      <ScrollProgressBar />
      {/* 1. Split Editorial Hero on Light-Mode Lavender Aurora + Dot Grid */}
      <AuroraBackground
        id="hero-section"
        className="pb-16 sm:pb-24 px-6 border-b border-[#947AFC]/30"
      >
        {/* Minimal Landing Header Row (no floating navbar) */}
        <div className="max-w-6xl mx-auto pt-6 pb-10 sm:pb-14 flex items-center justify-between gap-4">
          <Link to="/" className="inline-flex items-center shrink-0" aria-label="SpeakUp">
            <img
              src="/speakup-logo.png"
              alt="SpeakUp"
              className="h-7 sm:h-8 w-auto object-contain select-none"
            />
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

        <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          {/* Left Copy & Pill CTAs */}
          <div className="lg:col-span-6 flex flex-col items-start text-left gap-6">
            <span
              className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/85 border border-[#947AFC]/35 text-[11px] font-semibold text-[#6D28D9]"
              style={{ fontFamily: '"Red Hat Mono", monospace' }}
            >
              <span className="w-1.5 h-1.5 rounded-full bg-[#6D28D9]" />
              Live Voice · Resume-Grounded Probing
            </span>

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

            <div className="flex flex-wrap items-center gap-2.5 pt-1">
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
                className="inline-flex items-center justify-center rounded-full bg-white/90 text-[#0A0A0A] border border-[#947AFC]/35 px-6 py-3 text-[14px] font-semibold transition-colors hover:bg-white cursor-pointer"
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
      </AuroraBackground>

      {/* 2. Supported Roles Strip (Real roles built into our interview studio) */}
      <section className="bg-white border-b border-[#EBEBEB] py-7 px-6">
        <div className="max-w-5xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <span
            className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#6D28D9] shrink-0"
            style={{ fontFamily: '"Red Hat Mono", monospace' }}
          >
            Built-in Tracks
          </span>
          <div className="flex flex-wrap items-center gap-2">
            {SUPPORTED_ROLES.map((role) => (
              <span
                key={role}
                className="px-3 py-1 rounded-full bg-[#FAF7FF] border border-[#947AFC]/25 text-[12px] font-medium text-[#18181B]"
              >
                {role}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* 2b. Infinite Company Marquee (C7) */}
      <section className="bg-[#FAFAFA] border-b border-[#EBEBEB] py-3">
        <div className="max-w-6xl mx-auto px-6">
          <CompanyMarquee />
        </div>
      </section>

      {/* 3. How It Works (3-Column SpotlightCards on Rich Soft Lavender Surface) */}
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

      {/* 4. Core Capabilities Bento Grid (Strictly real app features) */}
      <section className="bg-white py-16 sm:py-20 px-6 border-b border-[#EBEBEB]">
        <div className="max-w-5xl mx-auto space-y-10">
          <div className="max-w-2xl space-y-2">
            <span
              className="inline-block text-[11px] font-semibold uppercase tracking-[0.14em] text-[#6D28D9]"
              style={{ fontFamily: '"Red Hat Mono", monospace' }}
            >
              Inside the Studio
            </span>
            <h2 className="text-[28px] sm:text-[36px] font-bold tracking-[-0.7px] leading-[1.16] text-[#0A0A0A]">
              Built to feel like a real technical screen
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {CAPABILITIES.map((cap) => {
              const Icon = cap.icon;
              return (
                <BentoCard key={cap.title} className="flex flex-col gap-3">
                  <div className="flex items-center justify-between gap-3">
                    <span className="w-10 h-10 rounded-full bg-[#F3EFFE] text-[#6D28D9] inline-flex items-center justify-center">
                      <Icon className="w-5 h-5" />
                    </span>
                    <span
                      className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#6D28D9] bg-[#FAF7FF] border border-[#947AFC]/25 px-2.5 py-0.5 rounded-full"
                      style={{ fontFamily: '"Red Hat Mono", monospace' }}
                    >
                      {cap.tag}
                    </span>
                  </div>
                  <h3 className="text-[18px] font-semibold tracking-[-0.2px] text-[#0A0A0A] mt-1">
                    {cap.title}
                  </h3>
                  <p className="text-[14px] leading-[22px] text-[#52525B]">
                    {cap.body}
                  </p>
                </BentoCard>
              );
            })}
          </div>
        </div>
      </section>

      {/* 5. Practical FAQ Accordion */}
      <section className="bg-gradient-to-b from-[#FAF7FF] to-white py-16 sm:py-20 px-6 border-b border-[#EBEBEB]">
        <div className="max-w-5xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-5 space-y-2">
            <span
              className="inline-block text-[11px] font-semibold uppercase tracking-[0.14em] text-[#6D28D9]"
              style={{ fontFamily: '"Red Hat Mono", monospace' }}
            >
              FAQ
            </span>
            <h2 className="text-[28px] sm:text-[36px] font-bold tracking-[-0.7px] leading-[1.16] text-[#0A0A0A]">
              Common questions
            </h2>
            <p className="text-[14px] leading-[22px] text-[#52525B] pt-1">
              Everything you need to know before launching your first practice session.
            </p>
          </div>

          <div className="lg:col-span-7 space-y-3">
            {FAQS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div
                  key={item.q}
                  className={`rounded-2xl border transition-colors ${
                    isOpen
                      ? 'bg-[#FAF7FF] border-[#947AFC]/35'
                      : 'bg-white border-[#EBEBEB] hover:border-[#947AFC]/30'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                    className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left cursor-pointer"
                  >
                    <span className="text-[14px] sm:text-[15px] font-semibold text-[#0A0A0A]">
                      {item.q}
                    </span>
                    <Plus
                      size={16}
                      className={`text-[#6D28D9] shrink-0 transition-transform duration-200 ${
                        isOpen ? 'rotate-45' : ''
                      }`}
                    />
                  </button>
                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                        className="overflow-hidden"
                      >
                        <p className="px-5 pb-4 text-[14px] leading-[22px] text-[#52525B]">
                          {item.a}
                        </p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 7. Closing CTA with WebThreads WebGL backdrop */}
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

      {/* 8. Minimal Footer */}
      <footer className="bg-black border-t border-[#1F1F1F] px-6 py-8 text-[13px] text-[#A1A1AA]">
        <div className="max-w-5xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3 text-white">
            <span className="inline-flex items-center rounded-full bg-white/95 px-3 py-1">
              <img
                src="/speakup-logo.png"
                alt="SpeakUp"
                className="h-4.5 w-auto object-contain select-none"
              />
            </span>
            <span className="text-[#71717A]">© 2026</span>
          </div>
          <nav className="flex items-center gap-6">
            <a href="#how-it-works" className="hover:text-white transition-colors">
              How it works
            </a>
            <Link to="/login" className="hover:text-white transition-colors">
              Sign in
            </Link>
            <Link to="/register" className="hover:text-white transition-colors">
              Sign up
            </Link>
          </nav>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;

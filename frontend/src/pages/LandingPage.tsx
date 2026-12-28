import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AnimatePresence,
  motion,
  useMotionValueEvent,
  useScroll,
  useSpring,
  useTransform,
} from 'framer-motion';
import { ParticleAgent, type AgentState } from '@/components/ui/particle-agent';
import { InteractiveHoverButton } from '@/components/ui/interactive-hover-button';
import { BorderBeam } from '@/components/ui/border-beam';
import WebThreads from '@/components/ui/WebThreads';
import { ChevronDown, Mic } from 'lucide-react';

const STORY_WORDS =
  'Most mock interviews let vague answers slide. Ours listens to every claim on your resume, pushes until you explain how it actually works, and quotes the exact turn in your report.'.split(
    ' '
  );

const STEPS = [
  {
    n: '01',
    title: 'Upload your resume.',
    body: 'We extract your real projects, stack, and metrics into verifiable claims.',
    accent: '#6D28D9',
  },
  {
    n: '02',
    title: 'Talk it through live.',
    body: 'Adaptive voice follow-ups dig deeper whenever an explanation stays surface-level.',
    accent: '#947AFC',
  },
  {
    n: '03',
    title: 'Read the turn-cited report.',
    body: 'Every rubric score links straight to what you said, plus a focused study plan.',
    accent: '#15803D',
  },
];

type ClaimVerdict = 'verified' | 'surface' | 'challenged';

interface SampleClaim {
  id: string;
  verdict: ClaimVerdict;
  badge: string;
  badgeClass: string;
  claim: string;
  quote: string;
  turn: string;
  coaching: string;
  accent: string;
}

const SAMPLE_CLAIMS: SampleClaim[] = [
  {
    id: 'redis-latency',
    verdict: 'surface',
    badge: 'Surface-level',
    badgeClass: 'bg-[#FEF3C7] text-[#B45309]',
    claim: '"Cut API latency by 40% with Redis caching"',
    quote: '"We added Redis in front of the database and it got a lot faster."',
    turn: 'Turn 6',
    coaching:
      'Next time, name the exact cache key strategy, TTL or invalidation path, and how you benchmarked p95 latency.',
    accent: '#D97706',
  },
  {
    id: 'ws-streaming',
    verdict: 'verified',
    badge: 'Verified',
    badgeClass: 'bg-[#DCFCE7] text-[#15803D]',
    claim: '"Built low-latency WebSocket audio pipeline in FastAPI"',
    quote:
      '"We streamed 16kHz PCM frames over a single persistent socket, decoupled STT from LLM turns, and checkpointed session state for reconnects."',
    turn: 'Turn 9',
    coaching:
      'Strong architectural clarity. You explained backpressure, framing, and reconnect recovery cleanly.',
    accent: '#15803D',
  },
  {
    id: 'pg-indexing',
    verdict: 'challenged',
    badge: 'Needs depth',
    badgeClass: 'bg-[#FEE2E2] text-[#B91C1C]',
    claim: '"Optimized PostgreSQL queries for 1M+ rows"',
    quote: '"I put an index on every column in the table so queries wouldn’t scan."',
    turn: 'Turn 12',
    coaching:
      'Indexing every column hurts write throughput and bloats storage. Explain composite B-Tree selectivity and EXPLAIN ANALYZE.',
    accent: '#DC2626',
  },
];

const PixelBadge: React.FC<{ accent?: string }> = ({ accent = '#6D28D9' }) => (
  <span className="inline-grid grid-cols-2 gap-[2.5px] shrink-0" aria-hidden="true">
    <span className="w-[4.5px] h-[4.5px] rounded-[1px] bg-[#0A0A0A]/80" />
    <span className="w-[4.5px] h-[4.5px] rounded-[1px]" style={{ backgroundColor: accent }} />
    <span className="w-[4.5px] h-[4.5px] rounded-[1px] bg-[#0A0A0A]/25" />
    <span className="w-[4.5px] h-[4.5px] rounded-[1px] bg-[#0A0A0A]/80" />
  </span>
);

const MaskedHeading: React.FC<{ lines: string[]; className?: string }> = ({
  lines,
  className = '',
}) => (
  <h2 className={className}>
    {lines.map((line, i) => (
      <span key={i} className="block overflow-hidden pb-[0.08em]">
        <motion.span
          className="block"
          initial={{ y: '110%' }}
          whileInView={{ y: '0%' }}
          viewport={{ once: true, amount: 0.45 }}
          transition={{ duration: 0.58, delay: i * 0.08, ease: [0.22, 1, 0.36, 1] }}
        >
          {line}
        </motion.span>
      </span>
    ))}
  </h2>
);

const ScrubWord: React.FC<{
  word: string;
  index: number;
  total: number;
  progress: ReturnType<typeof useSpring>;
}> = ({ word, index, total, progress }) => {
  const start = 0.34 + (index / total) * 0.42;
  const end = Math.min(0.82, start + 0.05);
  const opacity = useTransform(progress, [start, end], [0.14, 1]);
  return (
    <motion.span style={{ opacity }} className="inline">
      {word}{' '}
    </motion.span>
  );
};

const LandingPage: React.FC = () => {
  const navigate = useNavigate();
  const stageWrapperRef = useRef<HTMLDivElement>(null);

  const [agentState, setAgentState] = useState<AgentState>('idle');
  const [agentLabel, setAgentLabel] = useState('Idle · Ready');
  const [isDesktop, setIsDesktop] = useState(
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true
  );
  const [claimFilter, setClaimFilter] = useState<'all' | ClaimVerdict>('all');
  const [openClaimId, setOpenClaimId] = useState<string>('redis-latency');

  useEffect(() => {
    const onResize = () => setIsDesktop(window.innerWidth >= 1024);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // Scroll-linked choreography across Hero + #how-it-works
  const { scrollYProgress } = useScroll({
    target: stageWrapperRef,
    offset: ['start start', 'end end'],
  });
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 140,
    damping: 26,
    mass: 0.3,
  });

  // Glide ParticleAgent stage from top-center Hero slot -> right-column Story slot
  const stageX = useTransform(
    smoothProgress,
    [0, 0.16, 0.44, 1],
    isDesktop ? ['0vw', '0vw', '22vw', '22vw'] : ['0vw', '0vw', '0vw', '0vw']
  );
  const stageY = useTransform(
    smoothProgress,
    [0, 0.16, 0.44, 1],
    isDesktop ? ['-17vh', '-14vh', '2vh', '2vh'] : ['-20vh', '-18vh', '-26vh', '-26vh']
  );
  const stageScale = useTransform(
    smoothProgress,
    [0, 0.16, 0.44, 1],
    isDesktop ? [0.92, 0.94, 1.08, 1.08] : [0.88, 0.88, 0.72, 0.72]
  );

  // Subtle step stagger driven by scroll progress after word scrub
  const step0Opacity = useTransform(smoothProgress, [0.72, 0.8], [0, 1]);
  const step0Y = useTransform(smoothProgress, [0.72, 0.8], [16, 0]);
  const step1Opacity = useTransform(smoothProgress, [0.77, 0.85], [0, 1]);
  const step1Y = useTransform(smoothProgress, [0.77, 0.85], [16, 0]);
  const step2Opacity = useTransform(smoothProgress, [0.82, 0.9], [0, 1]);
  const step2Y = useTransform(smoothProgress, [0.82, 0.9], [16, 0]);
  const stepMotion = [
    { opacity: step0Opacity, y: step0Y },
    { opacity: step1Opacity, y: step1Y },
    { opacity: step2Opacity, y: step2Y },
  ];

  // Shift ParticleAgent live state as user scrolls through the story
  useMotionValueEvent(scrollYProgress, 'change', (v) => {
    if (v < 0.25) {
      setAgentState('idle');
      setAgentLabel('Idle · Ready');
    } else if (v < 0.52) {
      setAgentState('listening');
      setAgentLabel('Listening · Voice input');
    } else if (v < 0.76) {
      setAgentState('thinking');
      setAgentLabel('Probing · Resume claims');
    } else {
      setAgentState('speaking');
      setAgentLabel('Speaking · Follow-up');
    }
  });

  const visibleClaims =
    claimFilter === 'all'
      ? SAMPLE_CLAIMS
      : SAMPLE_CLAIMS.filter((c) => c.verdict === claimFilter);

  return (
    <div
      className="min-h-screen bg-white text-[#0A0A0A] flex flex-col antialiased"
      style={{ fontFamily: '"Plus Jakarta Sans", system-ui, -apple-system, sans-serif' }}
    >
      {/* 1 & 2. Unified Sticky Scroll Stage wrapping Hero + How It Works on Light White/Lavender */}
      <div
        ref={stageWrapperRef}
        className="relative isolate border-b border-[#947AFC]/20"
        style={{
          backgroundImage:
            'radial-gradient(85% 45% at 50% 6%, rgba(243, 239, 254, 0.98) 0%, rgba(148, 122, 252, 0.2) 34%, rgba(255, 255, 255, 0.98) 68%), radial-gradient(65% 45% at 78% 72%, rgba(243, 239, 254, 0.9) 0%, rgba(148, 122, 252, 0.14) 45%, rgba(255, 255, 255, 0.96) 78%)',
        }}
      >
        {/* Minimal Landing Header Row (no top navbar) */}
        <div className="relative z-30 max-w-6xl mx-auto px-6 pt-6 flex items-center justify-between gap-4">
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

        {/* Sticky ParticleAgent Layer — glides from Hero center slot to How It Works right column */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-10"
        >
          <div className="sticky top-0 h-screen w-full flex items-center justify-center overflow-hidden">
            <motion.div
              style={{ x: stageX, y: stageY, scale: stageScale }}
              className="relative w-[min(450px,86vw)] h-[min(350px,40vh)] lg:w-[460px] lg:h-[420px] rounded-[28px] bg-black border border-[#947AFC]/30 shadow-[0_28px_70px_-16px_rgba(10,10,10,0.22)] overflow-hidden"
            >
              <ParticleAgent
                state={agentState}
                className="relative h-full w-full"
              />
              <div className="absolute bottom-3.5 left-4 right-4 flex items-center justify-between text-[11px] font-mono text-white/70">
                <span className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-white/10 backdrop-blur-md border border-white/10">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#947AFC] animate-pulse" />
                  <span>{agentLabel}</span>
                </span>
                <span className="hidden sm:inline text-white/40">voice-agent</span>
              </div>
            </motion.div>
          </div>
        </div>

        {/* HERO (min-h-screen) — centered typography below the ParticleAgent slot */}
        <section
          id="hero-section"
          className="relative z-20 min-h-[calc(100svh-64px)] max-w-4xl mx-auto px-6 flex flex-col items-center justify-end pb-14 sm:pb-16 text-center"
        >
          {/* Invisible layout slot matching the Hero ParticleAgent position */}
          <div
            data-agent-slot="hero"
            aria-hidden="true"
            className="w-full min-h-[42vh] lg:min-h-[46vh] flex-1"
          />

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            className="flex flex-col items-center gap-5 max-w-2xl"
          >
            <h1 className="text-[36px] sm:text-[54px] font-bold leading-[1.08] tracking-[-1.4px] text-[#0A0A0A] text-balance">
              Practice the interview before it counts.
            </h1>

            <p className="text-[15px] sm:text-[17px] leading-[26px] text-[#52525B] max-w-xl text-pretty">
              Upload your resume, pick a role, and talk. The interviewer asks about what you actually built,
              pushes when an answer is thin, and gives you a report that quotes what you said.
            </p>

            <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
              <InteractiveHoverButton
                type="button"
                text="Start free"
                variant="violet"
                onClick={() => navigate('/register')}
                className="px-6 py-3"
              />
              <a
                href="#how-it-works"
                className="inline-flex items-center justify-center rounded-full bg-white/90 text-[#0A0A0A] border border-[#947AFC]/30 px-6 py-3 text-[14px] font-semibold transition-colors hover:bg-white"
              >
                See how it works
              </a>
            </div>
          </motion.div>
        </section>

        {/* HOW IT WORKS (pinned 210svh scroll story with word-by-word opacity scrub) */}
        <section
          id="how-it-works"
          className="relative z-20 h-[210svh] scroll-mt-10"
        >
          <div className="sticky top-0 h-screen max-w-6xl mx-auto px-6 flex items-end pb-12 lg:items-center lg:pb-0">
            <div className="grid grid-cols-1 lg:grid-cols-2 lg:gap-x-16 w-full items-center">
              {/* Left column: word-scrub narrative + staggered 3 steps */}
              <div className="space-y-8 bg-white/75 lg:bg-transparent backdrop-blur-md lg:backdrop-blur-none rounded-3xl p-5 lg:p-0 border border-[#947AFC]/15 lg:border-0">
                <p className="text-[22px] sm:text-[32px] lg:text-[36px] font-semibold leading-[1.2] tracking-[-0.02em] text-[#0A0A0A]">
                  {STORY_WORDS.map((word, idx) => (
                    <ScrubWord
                      key={`${word}-${idx}`}
                      word={word}
                      index={idx}
                      total={STORY_WORDS.length}
                      progress={smoothProgress}
                    />
                  ))}
                </p>

                <ol className="space-y-3.5 pt-2">
                  {STEPS.map((step, i) => (
                    <motion.li
                      key={step.n}
                      style={stepMotion[i]}
                      className="flex items-start gap-3.5"
                    >
                      <span className="mt-1.5">
                        <PixelBadge accent={step.accent} />
                      </span>
                      <div>
                        <span className="text-[14px] font-semibold text-[#0A0A0A]">
                          {step.title}{' '}
                        </span>
                        <span className="text-[14px] text-[#52525B]">{step.body}</span>
                      </div>
                    </motion.li>
                  ))}
                </ol>
              </div>

              {/* Right column: target slot where sticky ParticleAgent docks */}
              <div
                data-agent-slot="story"
                aria-hidden="true"
                className="hidden lg:block h-[60vh]"
              />
            </div>
          </div>
        </section>
      </div>

      {/* 3. Interactive Double-Bezel Sample Report (Humantouch-inspired quiet queue) */}
      <section
        id="sample-report"
        className="scroll-mt-20 bg-[#FAFAFA] py-20 sm:py-24 px-6 border-b border-[#EBEBEB]"
      >
        <div className="max-w-5xl mx-auto space-y-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="space-y-3 max-w-xl">
              <MaskedHeading
                lines={['A report that shows', 'its work, turn by turn.']}
                className="text-[30px] sm:text-[42px] font-bold tracking-[-0.8px] leading-[1.12] text-[#0A0A0A]"
              />
              <motion.p
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.4 }}
                transition={{ duration: 0.45 }}
                className="text-[15px] sm:text-[16px] leading-[26px] text-[#52525B]"
              >
                No vague &ldquo;communication: 7/10&rdquo;. Every resume claim is audited against what you actually said during the voice session.
              </motion.p>
            </div>

            {/* Filter pills */}
            <div className="inline-flex flex-wrap items-center gap-1.5 p-1 rounded-full bg-white border border-[#EBEBEB] w-fit">
              {(
                [
                  { id: 'all', label: 'All claims' },
                  { id: 'verified', label: 'Verified' },
                  { id: 'surface', label: 'Surface-level' },
                  { id: 'challenged', label: 'Needs depth' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setClaimFilter(tab.id);
                    const next =
                      tab.id === 'all'
                        ? SAMPLE_CLAIMS[0]
                        : SAMPLE_CLAIMS.find((c) => c.verdict === tab.id);
                    if (next) setOpenClaimId(next.id);
                  }}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                    claimFilter === tab.id
                      ? 'bg-[#6D28D9] text-white'
                      : 'text-[#52525B] hover:text-[#0A0A0A] hover:bg-[#F4F4F5]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* Signature Double-Bezel Shell */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            className="rounded-[28px] border border-[#947AFC]/25 bg-[#F3EFFE]/60 p-2"
          >
            <div className="relative overflow-hidden rounded-[20px] border border-[#EBEBEB] bg-white">
              <BorderBeam duration={9} />

              <div className="px-6 py-4 border-b border-[#EBEBEB] flex items-center justify-between bg-[#FAFAFA]/70">
                <div className="flex items-center gap-2.5">
                  <span className="text-xs font-semibold text-[#0A0A0A]">
                    Claim Verification Audit
                  </span>
                  <span
                    className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-[#F3EFFE] text-[#6D28D9]"
                    style={{ fontFamily: '"Red Hat Mono", monospace' }}
                  >
                    {visibleClaims.length} claims
                  </span>
                </div>
                <span
                  className="text-[11px] text-[#71717A] hidden sm:inline"
                  style={{ fontFamily: '"Red Hat Mono", monospace' }}
                >
                  Sample Backend SDE Session
                </span>
              </div>

              <div className="divide-y divide-[#EBEBEB]">
                {visibleClaims.map((item) => {
                  const isOpen = openClaimId === item.id;
                  return (
                    <div key={item.id} className="px-6 py-4 transition-colors hover:bg-[#FAFAFA]/70">
                      <button
                        type="button"
                        onClick={() => setOpenClaimId(isOpen ? '' : item.id)}
                        className="w-full flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-left cursor-pointer"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <PixelBadge accent={item.accent} />
                          <span className="text-[14px] sm:text-[15px] font-semibold text-[#0A0A0A] truncate">
                            {item.claim}
                          </span>
                        </div>

                        <div className="flex items-center gap-3 shrink-0 self-end sm:self-auto">
                          <span
                            className="text-[11px] text-[#71717A]"
                            style={{ fontFamily: '"Red Hat Mono", monospace' }}
                          >
                            {item.turn}
                          </span>
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${item.badgeClass}`}
                          >
                            {item.badge}
                          </span>
                          <ChevronDown
                            size={15}
                            className={`text-[#71717A] transition-transform duration-200 ${
                              isOpen ? 'rotate-180' : ''
                            }`}
                          />
                        </div>
                      </button>

                      <AnimatePresence initial={false}>
                        {isOpen && (
                          <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: 'auto', opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                            className="overflow-hidden"
                          >
                            <div className="mt-4 rounded-2xl bg-[#FAFAFA] border border-[#EBEBEB] p-4 sm:p-5 space-y-3">
                              <blockquote className="border-l-2 border-[#947AFC]/60 pl-4 text-[14px] leading-[22px] text-[#18181B]">
                                {item.quote}
                              </blockquote>
                              <p className="text-[13px] leading-[21px] text-[#52525B]">
                                <span className="font-semibold text-[#0A0A0A]">Coaching note: </span>
                                {item.coaching}
                              </p>
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  );
                })}
              </div>
            </div>
          </motion.div>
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

import React, { useState, useEffect, useRef } from 'react';
import CockpitChatStream from './CockpitChatStream';
import AgentStageBackground, { type AgentMode } from './AgentStageBackground';
import { TextShimmer } from '@/components/ui/text-shimmer';
import InterviewInstructionsModal from './InterviewInstructionsModal';
import { WarpCountdownBackdrop } from '@/components/ui/motion/WarpCountdownBackdrop';
import { SessionWarningDialog } from './SessionWarningDialog';
import { useVoiceFirstInterview } from '../hooks/useVoiceFirstInterview';
import { Message, CoachFeedbackState } from '@/hooks/useInterviewSession';
import {
  Clock,
  AlertTriangle,
  CheckCircle,
  Mic,
  Send,
  Keyboard,
} from 'lucide-react';

interface InterviewSessionProps {
  interviewDurationMinutes?: number;
  sessionId?: string;
  messages: Message[];
  isLoading: boolean;
  onSendMessage: (message: string) => void;
  onEndInterview: () => void;
  onVoiceSelect: (voiceId: string | null) => void;
  coachFeedbackStates: CoachFeedbackState;
  showSessionWarning: boolean;
  sessionTimeRemaining: number | null;
  onExtendSession: () => void;
  onSessionTimeout: () => void;
}

const InterviewSession: React.FC<InterviewSessionProps> = ({
  interviewDurationMinutes = 10,
  sessionId,
  messages,
  isLoading,
  onSendMessage,
  onEndInterview,
  onVoiceSelect,
  coachFeedbackStates,
  showSessionWarning,
  sessionTimeRemaining,
  onExtendSession,
  onSessionTimeout,
}) => {
  const [phase, setPhase] = useState<'instructions' | 'countdown' | 'live'>('instructions');
  const [countdown, setCountdown] = useState(3);
  const [selectedVoice, setSelectedVoice] = useState<string | null>(null);
  const [sessionStartTime, setSessionStartTime] = useState<number | null>(null);
  const [currentTime, setCurrentTime] = useState(Date.now());
  const [showEndConfirm, setShowEndConfirm] = useState(false);
  const [showTextFallback, setShowTextFallback] = useState(false);
  const [textAnswer, setTextAnswer] = useState('');
  const [processingPhase, setProcessingPhase] = useState<'analyse' | 'thinking'>('analyse');
  const [speakingLevel, setSpeakingLevel] = useState(0);
  const autoEndedRef = useRef(false);

  const {
    messages: liveMessages,
    voiceActivityLevel,
    accumulatedTranscript,
    interimTranscript,
    aiTextRef,
    isUserSpeaking,
    isListening,
    isProcessing,
    turnState,
    audioPlaying,
    startVoiceSession,
    stopVoiceSession,
    finishAnswer,
  } = useVoiceFirstInterview(
    { messages, isLoading, state: 'interviewing', selectedVoice, sessionId },
    onSendMessage,
    onEndInterview,
  );

  // Clock tick
  useEffect(() => {
    const id = setInterval(() => setCurrentTime(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  // Tab or Space -> finish answer
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code !== 'Tab' && e.code !== 'Space') return;
      const tag = (e.target as HTMLElement).tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (phase === 'live' && isListening && turnState !== 'ai') {
        e.preventDefault();
        finishAnswer();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [finishAnswer, isListening, turnState, phase]);

  // Session timer
  const totalSeconds = interviewDurationMinutes * 60;
  const elapsed = sessionStartTime ? Math.floor((currentTime - sessionStartTime) / 1000) : 0;
  const remaining = Math.max(0, totalSeconds - elapsed);
  const mm = String(Math.floor(remaining / 60)).padStart(2, '0');
  const ss = String(remaining % 60).padStart(2, '0');
  const isLowTime = remaining < 120 && remaining > 0 && sessionStartTime !== null;
  const isExpired = remaining === 0 && sessionStartTime !== null;

  useEffect(() => {
    if (isExpired && !autoEndedRef.current) {
      autoEndedRef.current = true;
      onEndInterview();
    }
  }, [isExpired, onEndInterview]);

  // "Understood" button -> countdown -> voice starts
  const handleInstructionsDismiss = () => {
    startVoiceSession();
    setPhase('countdown');
    onVoiceSelect('enabled');
    let t = 3;
    setCountdown(t);
    const tick = setInterval(() => {
      t--;
      if (t <= 0) {
        clearInterval(tick);
        setPhase('live');
        setSessionStartTime(Date.now());
      } else {
        setCountdown(t);
      }
    }, 1000);
  };

  const isAiWaiting = isLoading || isProcessing || (turnState === 'ai' && !audioPlaying);

  // Transition avatar cleanly from Analysing (evaluating the candidate's answer) -> Thinking (formulating follow-up)
  useEffect(() => {
    if (!isAiWaiting) {
      setProcessingPhase('analyse');
      return;
    }
    setProcessingPhase('analyse');
    const timer = window.setTimeout(() => setProcessingPhase('thinking'), 950);
    return () => window.clearTimeout(timer);
  }, [isAiWaiting]);

  // Give ParticleAgent a smooth live cadence while AI audio is speaking
  useEffect(() => {
    if (!audioPlaying) {
      setSpeakingLevel(0);
      return;
    }
    let raf = 0;
    const tick = (t: number) => {
      const wave = 0.45 + 0.3 * Math.sin(t / 130) + 0.15 * Math.sin(t / 71);
      setSpeakingLevel(Math.max(0.2, Math.min(0.95, wave)));
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [audioPlaying]);

  const liveAgentMode: AgentMode = isExpired
    ? 'analyse'
    : isAiWaiting
    ? processingPhase
    : audioPlaying
    ? 'speaking'
    : isListening && isUserSpeaking
    ? 'voice'
    : isListening && turnState === 'user'
    ? 'listening'
    : 'idle';

  const avatarEnergyLevel = audioPlaying
    ? speakingLevel
    : Math.min(1, voiceActivityLevel * 3);

  const statusText =
    liveAgentMode === 'analyse'
      ? isExpired
        ? 'Analysing Interview'
        : 'Analysing Answer'
      : liveAgentMode === 'thinking'
      ? 'AI Thinking'
      : liveAgentMode === 'speaking'
      ? 'AI Speaking'
      : liveAgentMode === 'voice'
      ? 'Listening to you'
      : liveAgentMode === 'listening'
      ? 'Your Turn'
      : 'Connecting…';

  return (
    <div
      className="relative w-full h-screen flex flex-col bg-[#FAFAFA] text-[#0A0A0A] overflow-hidden antialiased"
      style={{ fontFamily: '"Plus Jakarta Sans", system-ui, -apple-system, sans-serif' }}
    >
      {/* ── Instructions Modal ── */}
      {phase === 'instructions' && (
        <InterviewInstructionsModal isOpen onClose={handleInstructionsDismiss} />
      )}

      {/* ── Countdown Overlay (BG4 Warp Perspective Grid) ── */}
      {phase === 'countdown' && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center">
          <WarpCountdownBackdrop />
          <div className="relative z-10 flex flex-col items-center">
            <p className="text-[#0A0A0A] text-base font-semibold mb-4 tracking-wide">Starting interview in</p>
            <div className="w-24 h-24 rounded-full bg-white border-4 border-[#6D28D9] flex items-center justify-center shadow-[0_0_50px_rgba(109,40,217,0.3)] animate-pulse">
              <span className="text-5xl font-bold text-[#6D28D9] font-mono">{countdown}</span>
            </div>
            <p className="text-[#52525B] text-xs mt-5 font-medium">Preparing voice session…</p>
          </div>
        </div>
      )}

      {/* ── Slim Top Header Bar ── */}
      {phase === 'live' && (
        <header className="h-14 shrink-0 px-4 sm:px-6 flex items-center justify-between bg-white border-b border-[#EBEBEB] z-20">
          <div
            className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border text-xs font-semibold font-mono tabular-nums transition-colors ${
              isExpired
                ? 'border-[#B91C1C]/30 text-[#B91C1C] bg-[#FEE2E2]/50'
                : isLowTime
                ? 'border-[#B45309]/30 text-[#B45309] bg-[#FEF3C7]/60 animate-pulse'
                : 'border-[#EBEBEB] text-[#0A0A0A] bg-[#FAFAFA]'
            }`}
          >
            <Clock size={13} className="text-[#6D28D9]" />
            <span>
              {mm}:{ss}
            </span>
          </div>

          <div
            role="status"
            aria-live="polite"
            className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#F3EFFE] text-[#6D28D9] text-xs font-semibold"
          >
            <span
              className={`w-2 h-2 rounded-full ${
                turnState === 'ai'
                  ? 'bg-[#6D28D9] animate-pulse'
                  : turnState === 'user'
                  ? 'bg-[#15803D] animate-pulse'
                  : 'bg-[#71717A]'
              }`}
            />
            <span>{statusText}</span>
          </div>

          <button
            type="button"
            onClick={() => setShowEndConfirm(true)}
            className="px-4 py-1.5 rounded-full border border-[#FEE2E2] bg-[#FEE2E2]/40 hover:bg-[#B91C1C] text-[#B91C1C] hover:text-white text-xs font-semibold transition-colors cursor-pointer"
          >
            End Interview
          </button>
        </header>
      )}

      {/* ── Main Split Body: Full-Height Chat Transcript (left) + Compact Agent Stage (right) ── */}
      {phase === 'live' && (
        <div className="flex-1 min-h-0 flex flex-col lg:flex-row max-w-6xl w-full mx-auto px-4 sm:px-6 py-4 gap-5">
          {/* Left: Full-Height Clean Conversation Stream */}
          <section className="flex-1 min-h-0 flex flex-col bg-white rounded-2xl border border-[#EBEBEB] overflow-hidden">
            <CockpitChatStream
              messages={liveMessages}
              turnState={turnState}
              isListening={isListening}
              isProcessing={isProcessing}
              agentMode={liveAgentMode}
              accumulatedTranscript={accumulatedTranscript}
              interimTranscript={interimTranscript}
              aiTextRef={aiTextRef}
              isUserSpeaking={isUserSpeaking}
              audioPlaying={audioPlaying}
            />
          </section>

          {/* Right: Clean ParticleAgent Stage Card */}
          <aside className="hidden lg:flex lg:w-72 xl:w-80 shrink-0 flex-col gap-3">
            <div className="relative flex-1 max-h-[360px] rounded-2xl bg-black border border-[#1F1F1F] overflow-hidden shadow-[0_16px_40px_-16px_rgba(10,10,10,0.28)]">
              <AgentStageBackground
                mode={liveAgentMode}
                level={avatarEnergyLevel}
                followCursor={liveAgentMode === 'idle'}
                showBadge
                className="w-full h-full rounded-2xl"
              />
            </div>

            <div className="rounded-2xl bg-white border border-[#EBEBEB] p-4 space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-[#0A0A0A]">Voice status</span>
                <span className="font-mono text-[11px] text-[#6D28D9] capitalize">{liveAgentMode}</span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-[#F4F4F5] overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#6D28D9] to-[#947AFC] transition-all duration-150"
                  style={{ width: `${Math.min(100, Math.max(8, Math.round(avatarEnergyLevel * 100)))}%` }}
                />
              </div>
              <p className="text-[11px] text-[#52525B] leading-relaxed">
                Speak naturally. Press <kbd className="px-1.5 py-0.5 rounded bg-[#F4F4F5] text-[#0A0A0A] font-mono text-[10px]">Space</kbd> or click <strong>Finish turn</strong> when done.
              </p>
            </div>
          </aside>
        </div>
      )}

      {/* ── Voice + Text Fallback Bottom Control Bar ── */}
      {phase === 'live' && (
        <footer className="shrink-0 bg-white border-t border-[#EBEBEB] px-4 sm:px-6 py-3 z-20">
          <div className="max-w-3xl mx-auto space-y-2.5">
            <div className="flex items-center gap-2.5">
              <div className="flex-1 min-w-0 h-10 px-4 rounded-full bg-[#FAFAFA] border border-[#EBEBEB] flex items-center gap-2 text-xs text-[#52525B] truncate">
                <Mic
                  size={14}
                  className={
                    turnState === 'user' && isListening
                      ? 'text-[#6D28D9] shrink-0'
                      : 'text-[#71717A] shrink-0'
                  }
                />
                <span className="truncate">
                  {liveAgentMode === 'analyse' ? (
                    <TextShimmer className="font-medium">
                      Analysing your answer…
                    </TextShimmer>
                  ) : liveAgentMode === 'thinking' ? (
                    <TextShimmer className="font-medium">
                      Thinking of a follow-up…
                    </TextShimmer>
                  ) : liveAgentMode === 'speaking' ? (
                    'Interviewer is speaking…'
                  ) : isListening ? (
                    'Mic active — speak clearly, your words stream live above'
                  ) : (
                    <TextShimmer className="font-medium">Connecting microphone…</TextShimmer>
                  )}
                </span>
              </div>

              <button
                type="button"
                onClick={() => {
                  setShowTextFallback((prev) => {
                    const next = !prev;
                    if (next) {
                      // Pause Deepgram STT WebSocket while typing to avoid idle 1011 errors
                      stopVoiceSession();
                    } else if (phase === 'live') {
                      startVoiceSession();
                    }
                    return next;
                  });
                }}
                aria-label="Toggle text answer input"
                title="Type answer instead of voice"
                className={`h-10 px-3.5 rounded-full border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer shrink-0 ${
                  showTextFallback
                    ? 'bg-[#F3EFFE] border-[#947AFC] text-[#6D28D9]'
                    : 'bg-white border-[#EBEBEB] hover:border-[#947AFC]/60 text-[#52525B]'
                }`}
              >
                <Keyboard size={14} />
                <span className="hidden sm:inline">Type</span>
              </button>

              <button
                type="button"
                onClick={finishAnswer}
                disabled={turnState !== 'user'}
                className={`relative h-10 px-5 rounded-full bg-[#6D28D9] hover:bg-black disabled:opacity-40 disabled:cursor-not-allowed text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-all active:scale-95 cursor-pointer shrink-0 ${
                  turnState === 'user' && isListening ? 'ring-4 ring-[#947AFC]/35' : ''
                }`}
              >
                <CheckCircle size={14} />
                <span>Finish turn</span>
              </button>
            </div>

            {showTextFallback && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const trimmed = textAnswer.trim();
                  if (!trimmed || isLoading) return;
                  onSendMessage(trimmed);
                  setTextAnswer('');
                }}
                className="flex items-center gap-2"
              >
                <input
                  type="text"
                  value={textAnswer}
                  onChange={(e) => setTextAnswer(e.target.value)}
                  placeholder="Type your response here and press Enter (fallback when mic is unavailable)..."
                  disabled={isLoading}
                  className="flex-1 h-10 px-4 rounded-full bg-[#FAFAFA] border border-[#EBEBEB] focus:bg-white focus:border-[#6D28D9] focus:outline-none text-xs text-[#0A0A0A] placeholder:text-[#71717A]"
                />
                <button
                  type="submit"
                  disabled={!textAnswer.trim() || isLoading}
                  className="h-10 px-4 rounded-full bg-[#0A0A0A] hover:bg-[#6D28D9] disabled:opacity-40 disabled:cursor-not-allowed text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
                >
                  <Send size={13} />
                  <span>Send</span>
                </button>
              </form>
            )}
          </div>
        </footer>
      )}

      {/* ── End Confirm Modal ── */}
      {showEndConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 backdrop-blur-sm p-4">
          <div className="bg-white border border-[#EBEBEB] rounded-2xl p-6 max-w-sm w-full shadow-xl space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-[#FEE2E2] flex items-center justify-center shrink-0">
                <AlertTriangle size={18} className="text-[#B91C1C]" />
              </div>
              <div>
                <h3 className="text-base font-semibold text-[#0A0A0A]">End Interview?</h3>
                <p className="text-xs text-[#52525B]">Your session will be evaluated and scored.</p>
              </div>
            </div>
            <div className="flex gap-2 justify-end pt-2">
              <button
                type="button"
                onClick={() => setShowEndConfirm(false)}
                className="px-4 py-2 rounded-full border border-[#EBEBEB] bg-white hover:bg-[#F4F4F5] text-xs font-semibold text-[#0A0A0A] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowEndConfirm(false);
                  onEndInterview();
                }}
                className="px-4 py-2 rounded-full bg-[#B91C1C] hover:bg-black text-white text-xs font-semibold cursor-pointer"
              >
                End Session
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Session Warning ── */}
      <SessionWarningDialog
        open={showSessionWarning}
        timeRemaining={sessionTimeRemaining}
        onExtend={onExtendSession}
        onEndNow={() => {
          onSessionTimeout();
        }}
      />
    </div>
  );
};

export default InterviewSession;

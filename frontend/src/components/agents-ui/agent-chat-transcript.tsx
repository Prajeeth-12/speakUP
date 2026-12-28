import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowDown } from 'lucide-react';
import { cn } from '@/lib/utils';

export type AgentTranscriptState =
  | 'idle'
  | 'initializing'
  | 'listening'
  | 'thinking'
  | 'speaking';

export interface TranscriptMessage {
  id: string;
  role: 'assistant' | 'user';
  message: string;
  timestamp?: number;
  dimmed?: boolean;
}

export interface AgentChatTranscriptLabels {
  agent?: string;
  user?: string;
  emptyTitle?: string;
  emptySubtitle?: string;
  thinking?: string;
  scrollToBottom?: string;
}

export interface AgentChatTranscriptProps {
  agentState?: AgentTranscriptState;
  messages?: TranscriptMessage[];
  autoScroll?: boolean;
  labels?: Partial<AgentChatTranscriptLabels>;
  className?: string;
  /** Optional slot for zero-rerender live AI streaming text (e.g. TTS-synced ref) */
  liveAiSlot?: React.ReactNode;
  /** Optional slot for live user interim/accumulated STT caption */
  liveUserSlot?: React.ReactNode;
  /** Optional extra footer per message (e.g. AI Coach feedback drawer) */
  renderMessageExtra?: (msg: TranscriptMessage, index: number) => React.ReactNode;
}

/**
 * Lightweight inline markdown renderer supporting **bold**, `code`, and line breaks.
 */
function renderFormattedText(text: string): React.ReactNode {
  const paragraphs = text.split(/\n{2,}/);
  return paragraphs.map((para, pIdx) => {
    const tokens = para.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
    return (
      <p key={pIdx} className={pIdx > 0 ? 'mt-2' : undefined}>
        {tokens.map((tok, tIdx) => {
          if (tok.startsWith('**') && tok.endsWith('**')) {
            return (
              <strong key={tIdx} className="font-semibold text-[#0A0A0A]">
                {tok.slice(2, -2)}
              </strong>
            );
          }
          if (tok.startsWith('`') && tok.endsWith('`')) {
            return (
              <code
                key={tIdx}
                className="px-1.5 py-0.5 rounded-md bg-[#F4F4F5] text-[#6D28D9] text-[12px] font-mono"
              >
                {tok.slice(1, -1)}
              </code>
            );
          }
          return <React.Fragment key={tIdx}>{tok}</React.Fragment>;
        })}
      </p>
    );
  });
}

/**
 * LiveKit Agents UI-style AgentChatIndicator rendered when agentState === "thinking".
 */
export const AgentChatIndicator: React.FC<{ label?: string; className?: string }> = ({
  label = 'Thinking',
  className,
}) => (
  <motion.div
    initial={{ opacity: 0, y: 6 }}
    animate={{ opacity: 1, y: 0 }}
    exit={{ opacity: 0, y: -4 }}
    transition={{ duration: 0.18 }}
    className={cn(
      'inline-flex items-center gap-2.5 px-3.5 py-2 rounded-2xl rounded-bl-md bg-white border border-[#EBEBEB] text-xs font-medium text-[#52525B]',
      className
    )}
  >
    <span className="inline-flex items-center gap-1" aria-hidden="true">
      {[0, 0.16, 0.32].map((delay, i) => (
        <motion.span
          key={i}
          className="w-1.5 h-1.5 rounded-full bg-[#6D28D9]"
          animate={{ opacity: [0.3, 1, 0.3], scale: [0.85, 1.15, 0.85] }}
          transition={{ duration: 1.0, repeat: Infinity, delay }}
        />
      ))}
    </span>
    <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#6D28D9]">
      {label}
    </span>
  </motion.div>
);

export const AgentChatTranscript: React.FC<AgentChatTranscriptProps> = ({
  agentState = 'idle',
  messages = [],
  autoScroll = true,
  labels,
  className,
  liveAiSlot,
  liveUserSlot,
  renderMessageExtra,
}) => {
  const viewportRef = useRef<HTMLDivElement>(null);
  const [isAtBottom, setIsAtBottom] = useState(true);

  const mergedLabels: Required<AgentChatTranscriptLabels> = {
    agent: labels?.agent ?? 'AI Interviewer',
    user: labels?.user ?? 'You',
    emptyTitle: labels?.emptyTitle ?? 'Conversation will appear here',
    emptySubtitle: labels?.emptySubtitle ?? 'Start speaking to begin the interview.',
    thinking: labels?.thinking ?? 'Thinking',
    scrollToBottom: labels?.scrollToBottom ?? 'Jump to latest',
  };

  const scrollToBottom = useCallback((behavior: ScrollBehavior = 'smooth') => {
    const el = viewportRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior });
  }, []);

  const handleScroll = useCallback(() => {
    const el = viewportRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    setIsAtBottom(distanceFromBottom < 48);
  }, []);

  useEffect(() => {
    if (autoScroll && isAtBottom) {
      scrollToBottom('smooth');
    }
  }, [messages.length, agentState, liveAiSlot, liveUserSlot, autoScroll, isAtBottom, scrollToBottom]);

  const formatTime = (ts?: number) => {
    if (!ts) return '';
    try {
      return new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } catch {
      return '';
    }
  };

  const isEmpty = messages.length === 0 && !liveAiSlot && !liveUserSlot && agentState !== 'thinking';

  return (
    <div className={cn('relative flex flex-col min-h-0', className)}>
      <div
        ref={viewportRef}
        onScroll={handleScroll}
        role="log"
        aria-live="polite"
        aria-relevant="additions text"
        className="flex-1 overflow-y-auto px-4 sm:px-6 py-4 space-y-3.5 scroll-smooth"
      >
        {isEmpty ? (
          <div className="flex flex-col items-center justify-center text-center py-12 px-4">
            <p className="text-sm font-semibold text-[#0A0A0A]">{mergedLabels.emptyTitle}</p>
            <p className="text-xs text-[#52525B] mt-1">{mergedLabels.emptySubtitle}</p>
          </div>
        ) : (
          <AnimatePresence initial={false}>
            {messages.map((msg, idx) => {
              const isUser = msg.role === 'user';
              const timeStr = formatTime(msg.timestamp);

              return (
                <motion.div
                  key={msg.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: msg.dimmed ? 0.55 : 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                  className={cn('flex flex-col', isUser ? 'items-end' : 'items-start')}
                >
                  <div
                    className={cn(
                      'flex items-center gap-2 mb-1 px-1 text-[11px]',
                      isUser ? 'flex-row-reverse' : 'flex-row'
                    )}
                  >
                    <span className="font-semibold text-[#52525B]">
                      {isUser ? mergedLabels.user : mergedLabels.agent}
                    </span>
                    {timeStr && (
                      <span className="font-mono text-[10px] text-[#71717A]">{timeStr}</span>
                    )}
                  </div>

                  <div
                    className={cn(
                      'max-w-[85%] rounded-2xl px-4 py-2.5 text-[14px] leading-[1.65] whitespace-pre-wrap break-words',
                      isUser
                        ? 'rounded-br-md bg-[#F3EFFE] border border-[#947AFC]/25 text-[#0A0A0A]'
                        : 'rounded-bl-md bg-white border border-[#EBEBEB] text-[#0A0A0A] shadow-[0_1px_2px_rgba(0,0,0,0.03)]'
                    )}
                  >
                    {renderFormattedText(msg.message)}
                  </div>

                  {renderMessageExtra ? renderMessageExtra(msg, idx) : null}
                </motion.div>
              );
            })}
          </AnimatePresence>
        )}

        {/* Live AI turn slot (TTS-synced stream) or AgentChatIndicator when thinking */}
        {liveAiSlot ? (
          <div className="flex flex-col items-start">{liveAiSlot}</div>
        ) : (
          <AnimatePresence>
            {agentState === 'thinking' && (
              <div className="flex flex-col items-start">
                <AgentChatIndicator label={mergedLabels.thinking} />
              </div>
            )}
          </AnimatePresence>
        )}

        {/* Live User interim/accumulated speech slot */}
        {liveUserSlot ? (
          <div className="flex flex-col items-end">{liveUserSlot}</div>
        ) : null}
      </div>

      {/* Floating scroll-to-bottom button when user scrolls up */}
      <AnimatePresence>
        {!isAtBottom && !isEmpty && (
          <motion.button
            type="button"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.16 }}
            onClick={() => scrollToBottom('smooth')}
            className="absolute bottom-3 left-1/2 -translate-x-1/2 z-10 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-black text-white text-[11px] font-semibold shadow-md hover:bg-[#6D28D9] transition-colors cursor-pointer"
          >
            <ArrowDown className="w-3 h-3" />
            <span>{mergedLabels.scrollToBottom}</span>
          </motion.button>
        )}
      </AnimatePresence>
    </div>
  );
};

export default AgentChatTranscript;

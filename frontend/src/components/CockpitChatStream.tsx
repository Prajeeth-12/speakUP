import React, { useEffect, useRef } from 'react';
import { Message } from '@/hooks/useInterviewSession';
import { LoadingState } from '@/components/ui/loading-state';
import { ResponseStream } from '@/components/ui/response-stream';

interface CockpitChatStreamProps {
  messages: Message[];
  turnState: 'user' | 'ai' | 'idle';
  isListening: boolean;
  isProcessing: boolean;
  accumulatedTranscript?: string;
  interimTranscript?: string;
  streamingAiText?: string;
  aiTextRef?: React.RefObject<HTMLSpanElement | null>;
  isUserSpeaking?: boolean;
  audioPlaying?: boolean;
}

const SparkleIcon: React.FC = () => (
  <LoadingState label="" compact />
);

const CockpitChatStream: React.FC<CockpitChatStreamProps> = ({
  messages,
  turnState,
  isListening,
  isProcessing,
  accumulatedTranscript,
  interimTranscript,
  streamingAiText,
  aiTextRef,
  isUserSpeaking,
  audioPlaying,
}) => {
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, accumulatedTranscript, interimTranscript, turnState]);

  const visibleMessages = messages.filter(
    (m) => typeof m.content === 'string' && m.agent !== 'coach'
  );

  const lastAiIndex = (() => {
    for (let i = visibleMessages.length - 1; i >= 0; i--) {
      if (visibleMessages[i].role === 'assistant') return i;
    }
    return -1;
  })();

  return (
    <div
      className="flex flex-col gap-4 w-full max-w-2xl mx-auto overflow-y-auto px-6 py-4 scroll-smooth"
      style={{
        maxHeight: 'calc(100vh - 200px)',
        maskImage: 'linear-gradient(to bottom, transparent 0%, black 8%, black 100%)',
        WebkitMaskImage: 'linear-gradient(to bottom, transparent 0%, black 8%, black 100%)',
      }}
    >
      {visibleMessages.map((msg, idx) => {
        const isAI = msg.role === 'assistant';
        const isOld = isAI && idx !== lastAiIndex;
        const text = msg.content as string;

        if (isAI) {
          return (
            <div key={idx} className="flex items-start gap-3 max-w-[90%]" style={{ opacity: isOld ? 0.45 : 1, transition: 'opacity 0.4s' }}>
              <div className="w-7 h-7 rounded-lg bg-[#F3EFFE] border border-[#947AFC]/30 flex items-center justify-center shrink-0 mt-0.5">
                <SparkleIcon />
              </div>
              <p className="text-[14px] leading-[1.7] text-[#0A0A0A] whitespace-pre-wrap break-words">
                <ResponseStream text={text} animate={idx === lastAiIndex && turnState !== 'ai'} speedMs={14} />
              </p>
            </div>
          );
        }

        return (
          <div key={idx} className="flex justify-end">
            <div className="max-w-[80%] px-4 py-2.5 rounded-2xl rounded-br-md bg-[#F3EFFE] border border-[#947AFC]/25 text-[14px] text-[#0A0A0A] leading-relaxed whitespace-pre-wrap break-words">
              {text}
            </div>
          </div>
        );
      })}

      {/* ── Live AI Turn ── single unified bubble for Thinking / Speaking */}
      {turnState === 'ai' && (
        <div className="flex items-start gap-3 max-w-[90%]">
          <div className="w-7 h-7 rounded-lg bg-[#F3EFFE] border border-[#947AFC]/30 flex items-center justify-center shrink-0 mt-0.5">
            <SparkleIcon />
          </div>
          <div className="flex flex-col gap-1.5 min-w-0">
            {/* Status label row */}
            <div className="flex items-center gap-2">
              {audioPlaying ? (
                <>
                  <div className="flex gap-[3px] items-end h-3.5">
                    {[1, 1.8, 1.3, 2, 1.5, 1.8, 1].map((h, i) => (
                      <span
                        key={i}
                        className="w-[3px] bg-[#6D28D9] rounded-full"
                        style={{
                          height: `${Math.round(h * 5)}px`,
                          animation: 'cockpitBar 0.7s ease-in-out infinite alternate',
                          animationDelay: `${i * 0.09}s`,
                        }}
                      />
                    ))}
                  </div>
                  <span className="text-[11px] font-bold text-[#6D28D9] uppercase tracking-widest">Speaking</span>
                </>
              ) : (
                <LoadingState label="Thinking" showTimer compact />
              )}
            </div>

            <p className="text-[14px] leading-[1.7] text-[#0A0A0A] whitespace-pre-wrap break-words">
              <span ref={aiTextRef} />
              <span className="inline-block w-[3px] h-[15px] bg-[#6D28D9] ml-1 align-middle animate-pulse rounded-sm" />
            </p>
          </div>
        </div>
      )}

      {/* ── User speaking / live word-by-word transcript bubble ── */}
      {turnState !== 'ai' && (isUserSpeaking || accumulatedTranscript || interimTranscript) && (
        <div className="flex justify-end">
          <div className="max-w-[80%] px-4 py-2.5 rounded-2xl rounded-br-md bg-[#FAFAFA] border border-[#EBEBEB] shadow-2xs">
            {(accumulatedTranscript || interimTranscript) ? (
              <p className="text-[14px] text-[#0A0A0A] leading-relaxed whitespace-pre-wrap break-words">
                {accumulatedTranscript && <span>{accumulatedTranscript}</span>}
                {accumulatedTranscript && interimTranscript && ' '}
                {interimTranscript && (
                  <span className="text-[#6D28D9]/85">{interimTranscript}</span>
                )}
                <span className="inline-block w-[2px] h-[14px] bg-[#6D28D9] ml-1 align-middle animate-pulse rounded-sm" />
              </p>
            ) : (
              <div className="flex items-center gap-2">
                <div className="flex gap-[3px] items-end h-4">
                  {[1, 1.5, 2, 1.5, 1].map((h, i) => (
                    <span key={i} className="w-1 bg-[#6D28D9] rounded-full animate-bounce" style={{ height: `${h * 6}px`, animationDelay: `${i * 0.1}s` }} />
                  ))}
                </div>
                <span className="text-xs font-semibold text-[#6D28D9]">Speaking…</span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── Listening indicator ── */}
      {isListening && !isUserSpeaking && turnState !== 'ai' && (
        <div className="flex items-center gap-2 justify-end">
          <span className="text-xs font-medium text-[#6D28D9]">Listening</span>
          <span className="w-2 h-2 rounded-full bg-[#947AFC] animate-pulse" />
        </div>
      )}

      <div ref={bottomRef} />
    </div>
  );
};

export default CockpitChatStream;

import React, { useMemo } from 'react';
import { Message } from '@/hooks/useInterviewSession';
import { LoadingState } from '@/components/ui/loading-state';
import type { AgentMode } from './AgentStageBackground';
import {
  AgentChatTranscript,
  AgentChatIndicator,
  type AgentTranscriptState,
  type TranscriptMessage,
} from '@/components/agents-ui/agent-chat-transcript';

interface CockpitChatStreamProps {
  messages: Message[];
  turnState: 'user' | 'ai' | 'idle';
  isListening: boolean;
  isProcessing: boolean;
  agentMode?: AgentMode;
  accumulatedTranscript?: string;
  interimTranscript?: string;
  streamingAiText?: string;
  aiTextRef?: React.RefObject<HTMLSpanElement | null>;
  isUserSpeaking?: boolean;
  audioPlaying?: boolean;
}

const CockpitChatStream: React.FC<CockpitChatStreamProps> = ({
  messages,
  turnState,
  isListening,
  isProcessing,
  agentMode,
  accumulatedTranscript,
  interimTranscript,
  aiTextRef,
  isUserSpeaking,
  audioPlaying,
}) => {
  const transcriptMessages: TranscriptMessage[] = useMemo(() => {
    const visible = messages.filter(
      (m) => typeof m.content === 'string' && m.agent !== 'coach'
    );
    let lastAiIdx = -1;
    for (let i = visible.length - 1; i >= 0; i--) {
      if (visible[i].role === 'assistant') {
        lastAiIdx = i;
        break;
      }
    }
    return visible.map((m, idx) => ({
      id: `${m.role}-${idx}-${m.timestamp ?? idx}`,
      role: m.role === 'assistant' ? 'assistant' : 'user',
      message: m.content as string,
      timestamp: typeof m.timestamp === 'number' ? m.timestamp : undefined,
      dimmed: m.role === 'assistant' && idx !== lastAiIdx,
    }));
  }, [messages]);

  const agentState: AgentTranscriptState =
    turnState === 'ai'
      ? audioPlaying
        ? 'speaking'
        : 'thinking'
      : isProcessing
      ? 'thinking'
      : isListening
      ? 'listening'
      : 'idle';

  const liveAiSlot =
    turnState === 'ai' ? (
      <div className="max-w-[88%] space-y-1.5">
        <div className="flex items-center gap-2 px-1">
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
              <span className="text-[11px] font-semibold text-[#6D28D9] uppercase tracking-widest">
                Speaking
              </span>
            </>
          ) : (
            <LoadingState
              label={agentMode === 'analyse' ? 'Analysing' : 'Thinking'}
              showTimer
              compact
            />
          )}
        </div>

        <div className="rounded-2xl rounded-bl-md bg-white border border-[#EBEBEB] px-4 py-2.5 text-[14px] leading-[1.65] text-[#0A0A0A] whitespace-pre-wrap break-words shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
          <span ref={aiTextRef} />
          <span className="inline-block w-[3px] h-[15px] bg-[#6D28D9] ml-1 align-middle animate-pulse rounded-sm" />
        </div>
      </div>
    ) : null;

  const liveUserSlot =
    turnState !== 'ai' && (isUserSpeaking || accumulatedTranscript || interimTranscript) ? (
      <div className="max-w-[82%] px-4 py-2.5 rounded-2xl rounded-br-md bg-[#FAFAFA] border border-[#EBEBEB]">
        {accumulatedTranscript || interimTranscript ? (
          <p className="text-[14px] text-[#0A0A0A] leading-relaxed whitespace-pre-wrap break-words">
            {accumulatedTranscript && <span>{accumulatedTranscript}</span>}
            {accumulatedTranscript && interimTranscript && ' '}
            {interimTranscript && (
              <span className="text-[#6D28D9]/85">{interimTranscript}</span>
            )}
            <span className="inline-block w-[2px] h-[14px] bg-[#6D28D9] ml-1 align-middle animate-pulse rounded-sm" />
          </p>
        ) : (
          <AgentChatIndicator label="Speaking" className="border-0 bg-transparent p-0" />
        )}
      </div>
    ) : isListening && !isUserSpeaking && turnState !== 'ai' ? (
      <div className="flex items-center gap-2 px-1">
        <span className="text-xs font-medium text-[#6D28D9]">Listening</span>
        <span className="w-2 h-2 rounded-full bg-[#947AFC] animate-pulse" />
      </div>
    ) : null;

  return (
    <div className="flex-1 min-h-0 w-full flex flex-col">
      <AgentChatTranscript
        agentState={agentState}
        messages={transcriptMessages}
        autoScroll
        liveAiSlot={liveAiSlot}
        liveUserSlot={liveUserSlot}
        className="flex-1 min-h-0"
        labels={{
          agent: 'AI Interviewer',
          user: 'You',
          emptyTitle: 'Ready for your interview',
          emptySubtitle: 'Your live conversation transcript will appear here.',
        }}
      />
    </div>
  );
};

export default CockpitChatStream;

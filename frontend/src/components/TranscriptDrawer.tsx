import React, { useEffect, useMemo, useRef, useState } from 'react';
import { X, Download, Brain, ChevronDown, ChevronUp, Loader2 } from 'lucide-react';
import { Message, CoachFeedbackState } from '../hooks/useInterviewSession';
import {
  AgentChatTranscript,
  type TranscriptMessage,
} from '@/components/agents-ui/agent-chat-transcript';

interface TranscriptDrawerProps {
  isOpen: boolean;
  messages: Message[];
  onClose: () => void;
  onPlayMessage?: (message: string) => void;
  onSendTextFromTranscript: (message: string) => void;
  coachFeedbackStates: CoachFeedbackState;
  latestFeedbackToggled?: boolean;
  latestFeedbackIndex?: number | null;
}

const TranscriptDrawer: React.FC<TranscriptDrawerProps> = ({
  isOpen,
  messages,
  onClose,
  onSendTextFromTranscript,
  coachFeedbackStates,
  latestFeedbackToggled,
  latestFeedbackIndex,
}) => {
  const drawerRef = useRef<HTMLDivElement>(null);
  const [newMessage, setNewMessage] = useState('');
  const [expandedCoachFeedback, setExpandedCoachFeedback] = useState<Set<number>>(new Set());

  useEffect(() => {
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && isOpen) {
        onClose();
      }
    };

    if (isOpen) {
      document.addEventListener('keydown', handleEscape);
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }

    return () => {
      document.removeEventListener('keydown', handleEscape);
      document.body.style.overflow = 'unset';
    };
  }, [isOpen, onClose]);

  useEffect(() => {
    if (latestFeedbackIndex !== null && latestFeedbackIndex !== undefined) {
      if (latestFeedbackToggled) {
        setExpandedCoachFeedback((prev) => new Set(prev).add(latestFeedbackIndex));
      } else {
        setExpandedCoachFeedback((prev) => {
          const next = new Set(prev);
          next.delete(latestFeedbackIndex);
          return next;
        });
      }
    }
  }, [latestFeedbackToggled, latestFeedbackIndex]);

  useEffect(() => {
    if (!isOpen) {
      setExpandedCoachFeedback(new Set());
    }
  }, [isOpen]);

  const getContentAsString = (content: string | any): string => {
    if (typeof content === 'string') return content;
    if (content && typeof content === 'object') return JSON.stringify(content, null, 2);
    return String(content);
  };

  const transcriptMessages: TranscriptMessage[] = useMemo(
    () =>
      messages.map((m, idx) => ({
        id: `${m.role}-${idx}-${m.timestamp ?? idx}`,
        role: m.role === 'user' ? 'user' : 'assistant',
        message: getContentAsString(m.content),
        timestamp: typeof m.timestamp === 'number' ? m.timestamp : undefined,
      })),
    [messages]
  );

  const handleDownloadTranscript = () => {
    const transcript = messages
      .map((message) => {
        const role = message.role === 'user' ? 'User' : 'AI Interviewer';
        const timestamp = new Date(message.timestamp || Date.now()).toLocaleString();
        const content = getContentAsString(message.content);
        return `[${timestamp}] ${role}: ${content}`;
      })
      .join('\n\n');

    const blob = new Blob([transcript], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `interview-transcript-${new Date().toISOString().split('T')[0]}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleSendMessage = () => {
    if (newMessage.trim()) {
      onSendTextFromTranscript(newMessage.trim());
      setNewMessage('');
    }
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      handleSendMessage();
    }
  };

  const toggleCoachFeedback = (messageIndex: number) => {
    setExpandedCoachFeedback((prev) => {
      const next = new Set(prev);
      if (next.has(messageIndex)) next.delete(messageIndex);
      else next.add(messageIndex);
      return next;
    });
  };

  return (
    <div
      ref={drawerRef}
      className={`fixed inset-y-0 left-0 z-30 w-80 md:w-96 bg-white shadow-2xl flex flex-col border-r border-[#EBEBEB] transition-transform duration-300 ease-in-out ${
        isOpen ? 'translate-x-0' : '-translate-x-full'
      }`}
      aria-hidden={!isOpen}
    >
      {/* Header */}
      <div className="sticky top-0 z-10 px-4 sm:px-5 py-4 border-b border-[#EBEBEB] bg-[#FAFAFA] flex items-center justify-between">
        <div>
          <h2 className="text-base font-semibold text-[#0A0A0A]">Interview Transcript</h2>
          <p className="text-[11px] text-[#52525B] font-mono">{messages.length} turns</p>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleDownloadTranscript}
            aria-label="Download transcript"
            className="w-10 h-10 inline-flex items-center justify-center rounded-full bg-white hover:bg-[#F3EFFE] border border-[#EBEBEB] hover:border-[#947AFC]/40 text-[#52525B] hover:text-[#6D28D9] transition-colors cursor-pointer"
            title="Download Transcript"
          >
            <Download className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close transcript"
            className="w-10 h-10 inline-flex items-center justify-center rounded-full bg-white hover:bg-[#F4F4F5] border border-[#EBEBEB] text-[#52525B] hover:text-[#0A0A0A] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* LiveKit Agents UI-style AgentChatTranscript */}
      <AgentChatTranscript
        messages={transcriptMessages}
        autoScroll
        className="flex-1 bg-[#FAFAFA]/40"
        labels={{
          agent: 'AI Interviewer',
          user: 'You',
          emptyTitle: 'No messages yet',
          emptySubtitle: 'Start speaking to begin the interview.',
        }}
        renderMessageExtra={(msg, index) => {
          if (msg.role !== 'user') return null;
          const feedbackState = coachFeedbackStates[index];
          const hasAnalysis = feedbackState?.isAnalyzing;
          const hasFeedback = feedbackState?.feedback;
          if (!hasAnalysis && !hasFeedback) return null;

          const isExpanded = expandedCoachFeedback.has(index);
          return (
            <div className="mt-1.5 w-full flex flex-col items-end">
              <button
                type="button"
                onClick={() => toggleCoachFeedback(index)}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold bg-[#F3EFFE] text-[#6D28D9] hover:bg-[#6D28D9] hover:text-white transition-colors cursor-pointer"
              >
                {hasAnalysis ? (
                  <>
                    <Loader2 className="w-3 h-3 animate-spin" />
                    <span>Coach analyzing…</span>
                  </>
                ) : (
                  <>
                    <Brain className="w-3 h-3" />
                    <span>Coach feedback</span>
                    {isExpanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                  </>
                )}
              </button>

              {isExpanded && hasFeedback && (
                <div className="mt-2 w-full rounded-2xl bg-white border border-[#947AFC]/30 p-3 text-left text-xs text-[#18181B] leading-relaxed shadow-2xs">
                  <div className="font-semibold text-[#6D28D9] mb-1">AI Coach Feedback</div>
                  <p>{feedbackState.feedback}</p>
                </div>
              )}
            </div>
          );
        }}
      />

      {/* Footer text input */}
      <div className="sticky bottom-0 px-4 py-3 border-t border-[#EBEBEB] bg-white">
        <div className="flex items-center gap-2">
          <textarea
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Type a response…"
            rows={1}
            className="flex-1 px-3.5 py-2 bg-[#FAFAFA] border border-[#EBEBEB] rounded-full text-xs text-[#0A0A0A] placeholder:text-[#71717A] resize-none focus:outline-none focus:bg-white focus:border-[#947AFC] transition-colors"
          />
          <button
            type="button"
            onClick={handleSendMessage}
            disabled={!newMessage.trim()}
            className="px-4 py-2 bg-[#6D28D9] hover:bg-black text-white rounded-full disabled:opacity-40 transition-colors font-semibold text-xs cursor-pointer"
          >
            Send
          </button>
        </div>
      </div>
    </div>
  );
};

export default TranscriptDrawer;
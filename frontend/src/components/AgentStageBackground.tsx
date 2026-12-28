import React from 'react';
import { ParticleAgent, type ParticleAgentState } from '@/components/ui/particle-agent';

export type AgentMode = ParticleAgentState;

export interface AgentModeTheme {
  label: string;
  /** Ambient radial gradient over dark obsidian canvas (#030611). */
  darkBackdrop: string;
  /** Subtle radial ambient tint layered gently behind light workspaces. */
  lightBackdrop: string;
  /** Subtle accent border / pill color class inside dark stage cards. */
  badgeClass: string;
  dotClass: string;
}

export const AGENT_MODE_THEMES: Record<AgentMode, AgentModeTheme> = {
  idle: {
    label: 'Idle',
    darkBackdrop:
      'radial-gradient(62% 72% at 62% 46%, rgba(14, 165, 233, 0.14) 0%, rgba(29, 78, 216, 0.09) 42%, rgba(4, 8, 20, 0.96) 78%, #030611 100%)',
    lightBackdrop:
      'radial-gradient(65% 55% at 50% 18%, rgba(14, 165, 233, 0.08) 0%, rgba(59, 130, 246, 0.04) 45%, rgba(255, 255, 255, 0) 80%)',
    badgeClass: 'border-sky-400/25 bg-sky-500/15 text-sky-200',
    dotClass: 'bg-sky-400',
  },
  listening: {
    label: 'Listening',
    darkBackdrop:
      'radial-gradient(65% 74% at 55% 44%, rgba(6, 182, 212, 0.24) 0%, rgba(14, 165, 233, 0.12) 45%, rgba(3, 10, 24, 0.97) 80%, #030611 100%)',
    lightBackdrop:
      'radial-gradient(68% 58% at 50% 20%, rgba(6, 182, 212, 0.13) 0%, rgba(14, 165, 233, 0.06) 48%, rgba(255, 255, 255, 0) 82%)',
    badgeClass: 'border-cyan-400/35 bg-cyan-500/15 text-cyan-200',
    dotClass: 'bg-cyan-400 animate-pulse',
  },
  voice: {
    label: 'Voice Active',
    darkBackdrop:
      'radial-gradient(68% 76% at 50% 45%, rgba(34, 211, 238, 0.28) 0%, rgba(37, 99, 235, 0.16) 46%, rgba(3, 9, 24, 0.97) 80%, #030611 100%)',
    lightBackdrop:
      'radial-gradient(72% 62% at 50% 20%, rgba(34, 211, 238, 0.16) 0%, rgba(14, 165, 233, 0.08) 48%, rgba(255, 255, 255, 0) 84%)',
    badgeClass: 'border-cyan-300/40 bg-cyan-400/20 text-cyan-100',
    dotClass: 'bg-cyan-300 animate-ping',
  },
  thinking: {
    label: 'Thinking',
    darkBackdrop:
      'radial-gradient(66% 74% at 50% 42%, rgba(99, 102, 241, 0.30) 0%, rgba(37, 99, 235, 0.18) 44%, rgba(5, 8, 26, 0.97) 78%, #030611 100%)',
    lightBackdrop:
      'radial-gradient(70% 60% at 50% 18%, rgba(99, 102, 241, 0.16) 0%, rgba(59, 130, 246, 0.09) 48%, rgba(255, 255, 255, 0) 82%)',
    badgeClass: 'border-indigo-400/35 bg-indigo-500/20 text-indigo-100',
    dotClass: 'bg-indigo-400 animate-pulse',
  },
  speaking: {
    label: 'Speaking',
    darkBackdrop:
      'radial-gradient(68% 74% at 50% 45%, rgba(56, 189, 248, 0.28) 0%, rgba(79, 70, 229, 0.17) 44%, rgba(4, 9, 24, 0.97) 80%, #030611 100%)',
    lightBackdrop:
      'radial-gradient(70% 60% at 50% 20%, rgba(56, 189, 248, 0.15) 0%, rgba(79, 70, 229, 0.08) 48%, rgba(255, 255, 255, 0) 82%)',
    badgeClass: 'border-sky-400/35 bg-sky-500/20 text-sky-100',
    dotClass: 'bg-sky-300 animate-pulse',
  },
  analyse: {
    label: 'Analysing',
    darkBackdrop:
      'radial-gradient(68% 76% at 50% 45%, rgba(16, 185, 129, 0.26) 0%, rgba(6, 182, 212, 0.14) 46%, rgba(3, 12, 20, 0.97) 80%, #030611 100%)',
    lightBackdrop:
      'radial-gradient(72% 62% at 50% 18%, rgba(16, 185, 129, 0.14) 0%, rgba(6, 182, 212, 0.07) 48%, rgba(255, 255, 255, 0) 82%)',
    badgeClass: 'border-emerald-400/35 bg-emerald-500/20 text-emerald-100',
    dotClass: 'bg-emerald-400 animate-pulse',
  },
  research: {
    label: 'Researching',
    darkBackdrop:
      'radial-gradient(66% 74% at 50% 45%, rgba(56, 189, 248, 0.24) 0%, rgba(14, 116, 144, 0.16) 46%, rgba(3, 10, 24, 0.97) 80%, #030611 100%)',
    lightBackdrop:
      'radial-gradient(68% 58% at 50% 18%, rgba(56, 189, 248, 0.13) 0%, rgba(14, 116, 144, 0.06) 48%, rgba(255, 255, 255, 0) 82%)',
    badgeClass: 'border-sky-400/30 bg-sky-500/15 text-sky-100',
    dotClass: 'bg-sky-400 animate-pulse',
  },
  review: {
    label: 'Reviewing',
    darkBackdrop:
      'radial-gradient(66% 74% at 50% 45%, rgba(59, 130, 246, 0.25) 0%, rgba(99, 102, 241, 0.15) 46%, rgba(4, 9, 24, 0.97) 80%, #030611 100%)',
    lightBackdrop:
      'radial-gradient(68% 58% at 50% 18%, rgba(59, 130, 246, 0.13) 0%, rgba(99, 102, 241, 0.07) 48%, rgba(255, 255, 255, 0) 82%)',
    badgeClass: 'border-blue-400/30 bg-blue-500/20 text-blue-100',
    dotClass: 'bg-blue-400 animate-pulse',
  },
  reading: {
    label: 'Reading',
    darkBackdrop:
      'radial-gradient(66% 74% at 50% 45%, rgba(37, 99, 235, 0.25) 0%, rgba(14, 165, 233, 0.14) 46%, rgba(4, 9, 24, 0.97) 80%, #030611 100%)',
    lightBackdrop:
      'radial-gradient(68% 58% at 50% 18%, rgba(37, 99, 235, 0.13) 0%, rgba(14, 165, 233, 0.07) 48%, rgba(255, 255, 255, 0) 82%)',
    badgeClass: 'border-blue-400/35 bg-blue-500/20 text-blue-100',
    dotClass: 'bg-blue-400 animate-pulse',
  },
  streaming: {
    label: 'Streaming',
    darkBackdrop:
      'radial-gradient(68% 76% at 50% 45%, rgba(34, 211, 238, 0.26) 0%, rgba(59, 130, 246, 0.16) 46%, rgba(3, 10, 24, 0.97) 80%, #030611 100%)',
    lightBackdrop:
      'radial-gradient(70% 60% at 50% 18%, rgba(34, 211, 238, 0.14) 0%, rgba(59, 130, 246, 0.07) 48%, rgba(255, 255, 255, 0) 82%)',
    badgeClass: 'border-cyan-400/35 bg-cyan-500/20 text-cyan-100',
    dotClass: 'bg-cyan-300 animate-pulse',
  },
  error: {
    label: 'Error',
    darkBackdrop:
      'radial-gradient(65% 74% at 50% 45%, rgba(244, 63, 94, 0.26) 0%, rgba(190, 18, 60, 0.14) 46%, rgba(18, 6, 14, 0.97) 80%, #080408 100%)',
    lightBackdrop:
      'radial-gradient(68% 58% at 50% 18%, rgba(244, 63, 94, 0.12) 0%, rgba(225, 29, 72, 0.05) 48%, rgba(255, 255, 255, 0) 82%)',
    badgeClass: 'border-rose-400/35 bg-rose-500/20 text-rose-100',
    dotClass: 'bg-rose-400 animate-pulse',
  },
  asleep: {
    label: 'Standby',
    darkBackdrop:
      'radial-gradient(62% 72% at 50% 45%, rgba(51, 65, 85, 0.18) 0%, rgba(15, 23, 42, 0.22) 48%, #030611 100%)',
    lightBackdrop:
      'radial-gradient(65% 55% at 50% 18%, rgba(100, 116, 139, 0.07) 0%, rgba(255, 255, 255, 0) 80%)',
    badgeClass: 'border-slate-500/30 bg-slate-800/60 text-slate-300',
    dotClass: 'bg-slate-400',
  },
};

interface AgentStageBackgroundProps {
  mode: AgentMode;
  level?: number;
  followCursor?: boolean;
  showBadge?: boolean;
  className?: string;
}

/**
 * Mode-reactive obsidian atmospheric backdrop hosting the WebGL ParticleAgent.
 * Smoothly shifts radial lighting to match live agent states (idle, listening,
 * voice, thinking, speaking, analyse, reading, research, error, asleep).
 */
export const AgentStageBackground: React.FC<AgentStageBackgroundProps> = ({
  mode,
  level,
  followCursor = true,
  showBadge = false,
  className = '',
}) => {
  const theme = AGENT_MODE_THEMES[mode] ?? AGENT_MODE_THEMES.idle;

  return (
    <div
      className={`relative overflow-hidden bg-[#030611] transition-all duration-700 ${className}`}
      style={{ background: theme.darkBackdrop }}
    >
      <ParticleAgent
        state={mode}
        level={level}
        followCursor={followCursor}
        className="absolute inset-0 !bg-transparent"
      />

      {showBadge && (
        <div
          className={`pointer-events-none absolute top-3 left-3 z-10 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[10px] font-semibold tracking-wide uppercase backdrop-blur-md transition-colors duration-500 ${theme.badgeClass}`}
        >
          <span className={`w-1.5 h-1.5 rounded-full ${theme.dotClass}`} />
          <span>{theme.label}</span>
        </div>
      )}
    </div>
  );
};

export default AgentStageBackground;

import React, { useEffect, useState } from 'react';
import { cn } from '@/lib/utils';

export interface LoadingStateProps {
  label?: string;
  showTimer?: boolean;
  compact?: boolean;
  className?: string;
}

/**
 * Animated 3x3 pixel-grid wavefront indicator with optional elapsed timer.
 * Upgrades CockpitChatStream's SparkleIcon + Thinking indicator and App's PageLoader.
 */
export const LoadingState: React.FC<LoadingStateProps> = ({
  label = 'Thinking',
  showTimer = false,
  compact = false,
  className,
}) => {
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    if (!showTimer) return;
    setElapsed(0);
    const id = window.setInterval(() => setElapsed((prev) => prev + 1), 1000);
    return () => window.clearInterval(id);
  }, [showTimer]);

  // Diagonal wavefront delays across a 3x3 grid
  const delays = [0, 0.1, 0.2, 0.1, 0.2, 0.3, 0.2, 0.3, 0.4];

  return (
    <div className={cn('inline-flex items-center gap-2.5', className)}>
      <div
        aria-hidden="true"
        className={cn(
          'inline-grid grid-cols-3',
          compact ? 'gap-[2px]' : 'gap-[3px]'
        )}
      >
        {delays.map((delay, i) => (
          <span
            key={i}
            className={cn(
              'rounded-[2px] bg-[#6D28D9] animate-pulse',
              compact ? 'w-[3px] h-[3px]' : 'w-[4px] h-[4px]'
            )}
            style={{
              animationDuration: '1.1s',
              animationDelay: `${delay}s`,
            }}
          />
        ))}
      </div>

      {label && (
        <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#6D28D9]">
          {label}
          {showTimer && elapsed > 0 ? (
            <span className="ml-1.5 font-mono text-[#71717A] normal-case tracking-normal">
              {elapsed}s
            </span>
          ) : null}
        </span>
      )}
    </div>
  );
};

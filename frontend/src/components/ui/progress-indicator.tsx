import React from 'react';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';

export interface ProgressIndicatorProps {
  totalSteps: number;
  currentStep: number; // 0-indexed
  labels?: string[];
  onStepClick?: (index: number) => void;
  className?: string;
}

/**
 * Stepped dot/bar progress indicator in our monochrome + #6D28D9 lavender palette.
 */
export const ProgressIndicator: React.FC<ProgressIndicatorProps> = ({
  totalSteps,
  currentStep,
  labels,
  onStepClick,
  className,
}) => {
  return (
    <div className={cn('flex flex-col items-center gap-2', className)}>
      <div className="flex items-center gap-2">
        {Array.from({ length: totalSteps }).map((_, idx) => {
          const active = idx === currentStep;
          const completed = idx < currentStep;
          return (
            <button
              key={idx}
              type="button"
              onClick={() => onStepClick?.(idx)}
              aria-label={labels?.[idx] ?? `Step ${idx + 1}`}
              className="relative h-2 flex items-center cursor-pointer focus:outline-none"
            >
              <motion.span
                className={cn(
                  'block h-2 rounded-full transition-colors',
                  active
                    ? 'bg-[#6D28D9]'
                    : completed
                    ? 'bg-[#947AFC]'
                    : 'bg-[#EBEBEB]'
                )}
                animate={{ width: active ? 28 : 8 }}
                transition={{ type: 'spring', stiffness: 420, damping: 28 }}
              />
            </button>
          );
        })}
      </div>
      {labels?.[currentStep] && (
        <span className="text-[11px] font-semibold text-[#52525B] font-mono">
          {currentStep + 1} / {totalSteps} · {labels[currentStep]}
        </span>
      )}
    </div>
  );
};

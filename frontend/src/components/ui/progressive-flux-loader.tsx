import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';

export interface ProgressiveFluxLoaderProps {
  label: string;
  sublabel?: string;
  progress?: number; // 0-100; if omitted, renders indeterminate flux bar
  className?: string;
}

/**
 * Light-mode adapted Progressive Flux Loader using our lavender (#F3EFFE -> #6D28D9 / #947AFC) palette.
 */
export const ProgressiveFluxLoader: React.FC<ProgressiveFluxLoaderProps> = ({
  label,
  sublabel,
  progress,
  className,
}) => {
  const clamped = typeof progress === 'number' ? Math.max(4, Math.min(100, progress)) : null;

  return (
    <div
      className={cn(
        'w-full max-w-md mx-auto rounded-2xl border border-[#EBEBEB] bg-white p-5 space-y-3',
        className
      )}
    >
      <div className="flex items-center justify-between gap-3">
        <AnimatePresence mode="wait">
          <motion.span
            key={label}
            initial={{ opacity: 0, y: 4, filter: 'blur(3px)' }}
            animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
            exit={{ opacity: 0, y: -4, filter: 'blur(3px)' }}
            transition={{ duration: 0.24 }}
            className="text-xs font-semibold text-[#0A0A0A] truncate"
          >
            {label}
          </motion.span>
        </AnimatePresence>
        {clamped !== null && (
          <span className="text-[11px] font-semibold font-mono text-[#6D28D9] shrink-0">
            {Math.round(clamped)}%
          </span>
        )}
      </div>

      <div className="relative h-2 w-full overflow-hidden rounded-full bg-[#F3EFFE]">
        {clamped !== null ? (
          <motion.div
            className="h-full rounded-full bg-gradient-to-r from-[#6D28D9] to-[#947AFC]"
            initial={{ width: '4%' }}
            animate={{ width: `${clamped}%` }}
            transition={{ duration: 0.35, ease: 'easeOut' }}
          />
        ) : (
          <motion.div
            className="absolute inset-y-0 w-1/3 rounded-full bg-gradient-to-r from-transparent via-[#6D28D9] to-[#947AFC]"
            initial={{ x: '-100%' }}
            animate={{ x: '360%' }}
            transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut' }}
          />
        )}
      </div>

      {sublabel && (
        <p className="text-[11px] text-[#52525B] leading-relaxed">{sublabel}</p>
      )}
    </div>
  );
};

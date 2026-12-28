import React from 'react';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';

export interface BorderBeamProps {
  className?: string;
  duration?: number;
  colorFrom?: string;
  colorTo?: string;
  borderWidth?: number;
}

/**
 * Traveling lavender border beam (extracted cleanly from sign-in-card-2 / border-beam pattern).
 * Place inside a `relative overflow-hidden rounded-*` container.
 */
export const BorderBeam: React.FC<BorderBeamProps> = ({
  className,
  duration = 7,
  colorFrom = '#947AFC',
  colorTo = '#6D28D9',
  borderWidth = 1.5,
}) => {
  return (
    <div
      aria-hidden="true"
      className={cn(
        'pointer-events-none absolute inset-0 rounded-[inherit] overflow-hidden',
        className
      )}
      style={{
        padding: `${borderWidth}px`,
        WebkitMask:
          'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
        WebkitMaskComposite: 'xor',
        maskComposite: 'exclude',
      }}
    >
      <motion.div
        className="absolute inset-[-100%] origin-center"
        style={{
          background: `conic-gradient(from 0deg, transparent 0deg, transparent 275deg, ${colorFrom} 320deg, ${colorTo} 350deg, transparent 360deg)`,
        }}
        animate={{ rotate: 360 }}
        transition={{
          duration,
          repeat: Infinity,
          ease: 'linear',
        }}
      />
    </div>
  );
};

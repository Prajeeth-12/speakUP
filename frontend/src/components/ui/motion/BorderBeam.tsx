import React from 'react';
import { cn } from '@/lib/utils';

interface BorderBeamProps {
  className?: string;
  duration?: number;
}

/** Luminous orbiting border beam accent for highlighted cards & score heroes (C1). */
export const BorderBeam: React.FC<BorderBeamProps> = ({ className, duration = 7 }) => (
  <div
    aria-hidden="true"
    className={cn(
      'pointer-events-none absolute inset-0 rounded-[inherit] overflow-hidden',
      className
    )}
    style={{ padding: '1.5px', mask: 'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)', WebkitMaskComposite: 'xor', maskComposite: 'exclude' }}
  >
    <div
      className="absolute -inset-[100%] animate-spin"
      style={{
        animationDuration: `${duration}s`,
        background:
          'conic-gradient(from 0deg, transparent 0deg, transparent 275deg, #947AFC 320deg, #6D28D9 348deg, transparent 360deg)',
      }}
    />
  </div>
);

import React from 'react';
import { cn } from '@/lib/utils';

interface DotPatternProps {
  className?: string;
}

/** Subtle radial-masked architectural dot grid (BG3). */
export const DotPattern: React.FC<DotPatternProps> = ({ className }) => (
  <div
    aria-hidden="true"
    className={cn('pointer-events-none fixed inset-0 z-0 overflow-hidden', className)}
  >
    <div
      className="h-full w-full opacity-[0.38]"
      style={{
        backgroundImage: 'radial-gradient(#D4D4D8 1px, transparent 1px)',
        backgroundSize: '22px 22px',
        maskImage: 'radial-gradient(ellipse 75% 65% at 50% 0%, #000 35%, transparent 100%)',
        WebkitMaskImage: 'radial-gradient(ellipse 75% 65% at 50% 0%, #000 35%, transparent 100%)',
      }}
    />
  </div>
);

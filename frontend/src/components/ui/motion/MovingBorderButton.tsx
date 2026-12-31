import React from 'react';
import { cn } from '@/lib/utils';

interface MovingBorderButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  children: React.ReactNode;
  containerClassName?: string;
}

/** Primary CTA button with a smooth orbiting lavender border beam (B1). */
export const MovingBorderButton: React.FC<MovingBorderButtonProps> = ({
  children,
  className,
  containerClassName,
  ...props
}) => (
  <div className={cn('relative inline-flex rounded-full p-[2px] overflow-hidden group', containerClassName)}>
    <span
      aria-hidden="true"
      className="pointer-events-none absolute -inset-[120%] animate-spin opacity-90 group-hover:opacity-100 transition-opacity"
      style={{
        animationDuration: '3.8s',
        background:
          'conic-gradient(from 0deg, transparent 0deg, transparent 220deg, #947AFC 290deg, #6D28D9 335deg, transparent 360deg)',
      }}
    />
    <button
      {...props}
      className={cn(
        'relative z-10 inline-flex items-center justify-center gap-2 rounded-full bg-[#0A0A0A] hover:bg-[#6D28D9] text-white font-semibold transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed',
        className
      )}
    >
      {children}
    </button>
  </div>
);

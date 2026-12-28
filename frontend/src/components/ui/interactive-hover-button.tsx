import React from 'react';
import { ArrowRight } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface InteractiveHoverButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  text?: string;
  variant?: 'violet' | 'dark' | 'light';
}

export const InteractiveHoverButton = React.forwardRef<
  HTMLButtonElement,
  InteractiveHoverButtonProps
>(({ text, children, className, variant = 'violet', ...props }, ref) => {
  const label = text ?? children;

  const baseStyles =
    variant === 'light'
      ? 'bg-white text-[#0A0A0A] border-[#EBEBEB]'
      : variant === 'dark'
      ? 'bg-black text-white border-black'
      : 'bg-[#6D28D9] text-white border-[#6D28D9]';

  const fillStyles =
    variant === 'light'
      ? 'bg-[#6D28D9]'
      : variant === 'dark'
      ? 'bg-[#6D28D9]'
      : 'bg-black';

  const hoverTextStyles = 'text-white';

  return (
    <button
      ref={ref}
      className={cn(
        'group relative inline-flex items-center justify-center overflow-hidden rounded-full border px-6 py-2.5 text-center text-[14px] font-semibold transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed',
        baseStyles,
        className
      )}
      {...props}
    >
      <div className="flex items-center gap-2">
        <span
          className={cn(
            'h-2 w-2 rounded-full transition-all duration-300 group-hover:scale-[80]',
            variant === 'light' ? 'bg-[#6D28D9]' : 'bg-white/85 group-hover:bg-black',
            variant === 'dark' && 'group-hover:bg-[#6D28D9]',
            variant === 'light' && 'group-hover:bg-[#6D28D9]',
            fillStyles
          )}
        />
        <span className="inline-block transition-all duration-300 group-hover:translate-x-10 group-hover:opacity-0">
          {label}
        </span>
      </div>
      <div
        className={cn(
          'absolute inset-0 z-10 flex translate-x-10 items-center justify-center gap-2 opacity-0 transition-all duration-300 group-hover:translate-x-0 group-hover:opacity-100',
          hoverTextStyles
        )}
      >
        <span>{label}</span>
        <ArrowRight className="w-4 h-4" />
      </div>
    </button>
  );
});

InteractiveHoverButton.displayName = 'InteractiveHoverButton';

import React, { useEffect, useState } from 'react';
import { cn } from '@/lib/utils';

export interface ResponseStreamProps {
  text: string;
  speedMs?: number;
  animate?: boolean;
  className?: string;
}

/**
 * Smooth word-fade response reveal for AI turns without causing layout jitter.
 */
export const ResponseStream: React.FC<ResponseStreamProps> = ({
  text,
  speedMs = 18,
  animate = true,
  className,
}) => {
  const [visibleCount, setVisibleCount] = useState(animate ? 0 : text.length);

  useEffect(() => {
    if (!animate) {
      setVisibleCount(text.length);
      return;
    }
    const words = text.split(/(\s+)/);
    if (words.length <= 1) {
      setVisibleCount(text.length);
      return;
    }

    let idx = 0;
    let chars = 0;
    setVisibleCount(0);

    const timer = window.setInterval(() => {
      if (idx >= words.length) {
        window.clearInterval(timer);
        return;
      }
      chars += words[idx].length;
      idx += 1;
      setVisibleCount(chars);
    }, speedMs);

    return () => window.clearInterval(timer);
  }, [text, speedMs, animate]);

  return (
    <span className={cn('whitespace-pre-wrap break-words', className)}>
      {text.slice(0, visibleCount)}
    </span>
  );
};

import React from 'react';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';

interface NumberTickerProps {
  value: number;
  suffix?: string;
  className?: string;
  duration?: number;
}

/** Smooth count-up numeric ticker for KPI stats and scores (C4). */
export const NumberTicker: React.FC<NumberTickerProps> = ({
  value,
  suffix = '',
  className,
  duration = 0.75,
}) => {
  const [display, setDisplay] = React.useState(0);
  const target = Number.isFinite(value) ? Math.round(value) : 0;

  React.useEffect(() => {
    const start = performance.now();
    const from = 0;
    let raf = 0;
    const step = (now: number) => {
      const progress = Math.min(1, (now - start) / (duration * 1000));
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(from + (target - from) * eased));
      if (progress < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target, duration]);

  return (
    <motion.span
      initial={{ opacity: 0.4, y: 2 }}
      animate={{ opacity: 1, y: 0 }}
      className={cn('tabular-nums', className)}
    >
      {display}
      {suffix}
    </motion.span>
  );
};

import React, { useRef } from 'react';
import { motion, useScroll, useSpring } from 'framer-motion';

interface TracingBeamProps {
  children: React.ReactNode;
  className?: string;
}

/** Vertical scroll-linked lavender progress beam framing long reports/scorecards (P1). */
export const TracingBeam: React.FC<TracingBeamProps> = ({ children, className = '' }) => {
  const ref = useRef<HTMLDivElement | null>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start 85%', 'end 20%'],
  });
  const scaleY = useSpring(scrollYProgress, { stiffness: 160, damping: 28 });

  return (
    <div ref={ref} className={`relative pl-6 sm:pl-9 ${className}`}>
      <div
        aria-hidden="true"
        className="absolute left-1.5 sm:left-2.5 top-2 bottom-2 w-[2px] rounded-full bg-[#EBEBEB]"
      />
      <motion.div
        aria-hidden="true"
        style={{ scaleY, transformOrigin: '50% 0%' }}
        className="absolute left-1.5 sm:left-2.5 top-2 bottom-2 w-[2px] rounded-full bg-gradient-to-b from-[#6D28D9] via-[#947AFC] to-[#6D28D9]"
      />
      {children}
    </div>
  );
};

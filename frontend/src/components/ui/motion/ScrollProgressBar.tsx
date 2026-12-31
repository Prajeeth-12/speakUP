import React from 'react';
import { motion, useScroll, useSpring } from 'framer-motion';

/** Razor-thin 2px scroll reading progress bar pinned under the header (P3). */
export const ScrollProgressBar: React.FC = () => {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 180, damping: 28, restDelta: 0.001 });

  return (
    <motion.div
      aria-hidden="true"
      style={{ scaleX, transformOrigin: '0% 50%' }}
      className="fixed top-0 left-0 right-0 h-[2.5px] bg-gradient-to-r from-[#6D28D9] via-[#947AFC] to-[#6D28D9] z-50 pointer-events-none"
    />
  );
};

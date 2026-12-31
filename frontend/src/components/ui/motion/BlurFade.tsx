import React from 'react';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';

interface BlurFadeProps {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  yOffset?: number;
}

/** Staggered entrance animation gliding from subtle blur to crisp focus (P4). */
export const BlurFade: React.FC<BlurFadeProps> = ({
  children,
  className,
  delay = 0,
  yOffset = 10,
}) => (
  <motion.div
    initial={{ opacity: 0, y: yOffset, filter: 'blur(4px)' }}
    animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
    transition={{ duration: 0.42, delay, ease: [0.22, 1, 0.36, 1] }}
    className={cn(className)}
  >
    {children}
  </motion.div>
);

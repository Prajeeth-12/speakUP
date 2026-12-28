import React from 'react';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';

export interface TextShimmerProps {
  children: string;
  className?: string;
  duration?: number;
}

/**
 * Lightweight diagonal Text Shimmer (21st.dev / Motion Primitives pattern)
 * for active AI thinking, loading, and parsing states.
 */
export const TextShimmer: React.FC<TextShimmerProps> = ({
  children,
  className,
  duration = 2,
}) => {
  return (
    <motion.span
      className={cn(
        'relative inline-block bg-clip-text text-transparent bg-[length:240%_100%]',
        className
      )}
      style={{
        backgroundImage:
          'linear-gradient(90deg, #52525B 0%, #52525B 38%, #6D28D9 50%, #947AFC 56%, #52525B 68%, #52525B 100%)',
      }}
      initial={{ backgroundPosition: '120% 0' }}
      animate={{ backgroundPosition: '-120% 0' }}
      transition={{
        repeat: Infinity,
        duration,
        ease: 'linear',
      }}
    >
      {children}
    </motion.span>
  );
};

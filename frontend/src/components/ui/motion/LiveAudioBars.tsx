import React from 'react';
import { motion } from 'framer-motion';

interface LiveAudioBarsProps {
  active: boolean;
  energy?: number; // 0..1
}

const BAR_WEIGHTS = [0.45, 0.75, 1.0, 0.8, 0.55];

/** Live vertical frequency bar visualizer inside the interview mic bar (V1). */
export const LiveAudioBars: React.FC<LiveAudioBarsProps> = ({ active, energy = 0.25 }) => (
  <div className="inline-flex items-center gap-[3px] h-4 shrink-0" aria-hidden="true">
    {BAR_WEIGHTS.map((w, i) => {
      const targetHeight = active
        ? Math.max(4, Math.min(16, Math.round(4 + 12 * Math.max(0.25, energy) * w)))
        : 4;
      return (
        <motion.span
          key={i}
          animate={{
            height: active ? [4, targetHeight, 4] : 4,
            opacity: active ? 1 : 0.4,
          }}
          transition={
            active
              ? { duration: 0.7 + i * 0.08, repeat: Infinity, ease: 'easeInOut' }
              : { duration: 0.2 }
          }
          className="w-[3px] rounded-full bg-[#6D28D9]"
        />
      );
    })}
  </div>
);

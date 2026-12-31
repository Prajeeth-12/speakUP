import React from 'react';
import { motion } from 'framer-motion';
import { NumberTicker } from './NumberTicker';

interface ProgressRingProps {
  value: number;
  size?: number;
  strokeWidth?: number;
}

/** Animated SVG circular progress ring anchoring Scorecard Overall Index (D2). */
export const ProgressRing: React.FC<ProgressRingProps> = ({
  value,
  size = 76,
  strokeWidth = 7,
}) => {
  const clamped = Math.max(0, Math.min(100, value));
  const center = size / 2;
  const radius = center - strokeWidth;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  const strokeColor =
    clamped >= 80 ? '#15803D' : clamped >= 65 ? '#6D28D9' : '#B45309';

  return (
    <div
      className="relative flex items-center justify-center shrink-0"
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={center}
          cy={center}
          r={radius}
          fill="transparent"
          stroke="#EBEBEB"
          strokeWidth={strokeWidth}
        />
        <motion.circle
          cx={center}
          cy={center}
          r={radius}
          fill="transparent"
          stroke={strokeColor}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: offset }}
          transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-lg font-bold text-[#0A0A0A] font-mono leading-none">
          <NumberTicker value={clamped} />
        </span>
        <span className="text-[9px] font-semibold text-[#71717A] mt-0.5">/100</span>
      </div>
    </div>
  );
};

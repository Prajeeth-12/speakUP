import React from 'react';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';

export interface AuroraBackgroundProps extends React.HTMLAttributes<HTMLDivElement> {
  showDotGrid?: boolean;
}

/**
 * Light-mode Lavender Aurora + radial-masked Dot Grid background (21st.dev pattern).
 */
export const AuroraBackground: React.FC<AuroraBackgroundProps> = ({
  children,
  className,
  showDotGrid = true,
  ...props
}) => {
  return (
    <div
      className={cn('relative overflow-hidden bg-[#FAF7FF]', className)}
      {...props}
    >
      {/* Drifting lavender/violet aurora blobs */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <motion.div
          className="absolute -top-32 -left-24 h-[480px] w-[620px] rounded-full blur-3xl opacity-55"
          style={{
            background:
              'radial-gradient(circle, rgba(148,122,252,0.52) 0%, rgba(243,239,254,0.85) 55%, rgba(255,255,255,0) 80%)',
          }}
          animate={{ x: [0, 36, -18, 0], y: [0, 22, -12, 0] }}
          transition={{ duration: 18, repeat: Infinity, ease: 'easeInOut' }}
        />
        <motion.div
          className="absolute -bottom-36 -right-24 h-[520px] w-[640px] rounded-full blur-3xl opacity-50"
          style={{
            background:
              'radial-gradient(circle, rgba(109,40,217,0.34) 0%, rgba(148,122,252,0.38) 45%, rgba(255,255,255,0) 75%)',
          }}
          animate={{ x: [0, -32, 20, 0], y: [0, -24, 16, 0] }}
          transition={{ duration: 22, repeat: Infinity, ease: 'easeInOut' }}
        />
        <motion.div
          className="absolute top-1/3 left-1/2 -translate-x-1/2 h-[360px] w-[540px] rounded-full blur-3xl opacity-35"
          style={{
            background:
              'radial-gradient(circle, rgba(255,159,252,0.34) 0%, rgba(148,122,252,0.22) 55%, rgba(255,255,255,0) 78%)',
          }}
          animate={{ scale: [1, 1.08, 0.96, 1] }}
          transition={{ duration: 16, repeat: Infinity, ease: 'easeInOut' }}
        />

        {/* Subtle radial-masked dot grid */}
        {showDotGrid && (
          <div
            className="absolute inset-0 opacity-[0.45]"
            style={{
              backgroundImage:
                'radial-gradient(rgba(109, 40, 217, 0.22) 1px, transparent 1px)',
              backgroundSize: '24px 24px',
              maskImage:
                'radial-gradient(ellipse 80% 70% at 50% 45%, black 35%, transparent 100%)',
              WebkitMaskImage:
                'radial-gradient(ellipse 80% 70% at 50% 45%, black 35%, transparent 100%)',
            }}
          />
        )}
      </div>

      <div className="relative z-10">{children}</div>
    </div>
  );
};

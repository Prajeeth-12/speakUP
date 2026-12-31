import React from 'react';
import { motion } from 'framer-motion';

/** Subtle 3D perspective warp grid backdrop for the 3-2-1 interview countdown (BG4). */
export const WarpCountdownBackdrop: React.FC = () => (
  <div
    aria-hidden="true"
    className="pointer-events-none absolute inset-0 overflow-hidden bg-[#FAFAFA]"
  >
    <div
      className="absolute inset-0 opacity-60"
      style={{
        perspective: '520px',
        perspectiveOrigin: '50% 50%',
      }}
    >
      <motion.div
        initial={{ rotateX: 62, scale: 1.4, opacity: 0.25 }}
        animate={{ rotateX: 62, scale: [1.3, 1.55, 1.3], opacity: [0.3, 0.55, 0.3] }}
        transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut' }}
        className="w-full h-full origin-center"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(109,40,217,0.16) 1px, transparent 1px), linear-gradient(to bottom, rgba(148,122,252,0.16) 1px, transparent 1px)',
          backgroundSize: '46px 46px',
          maskImage: 'radial-gradient(circle at 50% 50%, #000 10%, transparent 72%)',
          WebkitMaskImage: 'radial-gradient(circle at 50% 50%, #000 10%, transparent 72%)',
        }}
      />
    </div>
    <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(109,40,217,0.08),transparent_55%)]" />
  </div>
);

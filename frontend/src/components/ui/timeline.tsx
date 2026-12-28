import React, { useRef } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';
import { cn } from '@/lib/utils';

export interface TimelineEntry {
  badge: string;
  title: string;
  content: React.ReactNode;
}

export interface TimelineProps {
  items: TimelineEntry[];
  className?: string;
}

/**
 * Scroll-linked vertical Timeline (21st.dev / Aceternity pattern) in our monochrome + #6D28D9 lavender theme.
 */
export const Timeline: React.FC<TimelineProps> = ({ items, className }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start 80%', 'end 60%'],
  });
  const lineScaleY = useTransform(scrollYProgress, [0, 1], [0, 1]);

  return (
    <div ref={containerRef} className={cn('relative pl-7 space-y-5', className)}>
      {/* Static rail */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-[11px] top-2 bottom-2 w-[2px] bg-[#EBEBEB] rounded-full"
      />
      {/* Animated lavender progress fill */}
      <motion.div
        aria-hidden="true"
        style={{ scaleY: lineScaleY, transformOrigin: 'top' }}
        className="pointer-events-none absolute left-[11px] top-2 bottom-2 w-[2px] bg-gradient-to-b from-[#6D28D9] via-[#947AFC] to-[#FF9FFC] rounded-full"
      />

      {items.map((item, idx) => (
        <div key={idx} className="relative">
          {/* Node dot */}
          <span
            aria-hidden="true"
            className="absolute -left-[22px] top-4 w-3 h-3 rounded-full bg-white border-2 border-[#6D28D9] shadow-[0_0_0_3px_rgba(243,239,254,1)]"
          />

          <div className="bg-white rounded-2xl border border-[#EBEBEB] hover:border-[#947AFC]/50 transition-colors p-4 sm:p-5">
            <div className="flex items-center gap-2.5 mb-2">
              <span className="px-2.5 py-0.5 rounded-full bg-[#F3EFFE] text-[#6D28D9] text-[11px] font-semibold font-mono">
                {item.badge}
              </span>
              <h4 className="text-sm font-semibold text-[#0A0A0A]">{item.title}</h4>
            </div>
            {item.content}
          </div>
        </div>
      ))}
    </div>
  );
};

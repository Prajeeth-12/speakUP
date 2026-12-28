import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { cn } from '@/lib/utils';

export interface ExpandableTabItem<T extends string = string> {
  id: T;
  label: string;
  icon: React.ReactNode;
}

export interface ExpandableTabsProps<T extends string = string> {
  tabs: ExpandableTabItem<T>[];
  activeId: T;
  onChange: (id: T) => void;
  className?: string;
}

const spanTransition = { type: 'spring' as const, bounce: 0, duration: 0.35 };

/**
 * Expandable pill tabs where the active tab stays expanded with its label visible,
 * and inactive tabs reveal their label on hover or click (no click-outside collapse).
 */
export function ExpandableTabs<T extends string = string>({
  tabs,
  activeId,
  onChange,
  className,
}: ExpandableTabsProps<T>) {
  return (
    <div
      className={cn(
        'inline-flex flex-wrap items-center gap-1.5 rounded-full border border-[#EBEBEB] bg-white p-1.5',
        className
      )}
    >
      {tabs.map((tab) => {
        const isActive = tab.id === activeId;
        return (
          <motion.button
            key={tab.id}
            type="button"
            onClick={() => onChange(tab.id)}
            title={tab.label}
            animate={{
              paddingLeft: isActive ? 16 : 12,
              paddingRight: isActive ? 16 : 12,
            }}
            transition={spanTransition}
            className={cn(
              'relative flex items-center gap-2 rounded-full py-2 text-xs font-semibold transition-colors cursor-pointer',
              isActive
                ? 'bg-[#6D28D9] text-white'
                : 'text-[#52525B] hover:bg-[#F4F4F5] hover:text-[#0A0A0A]'
            )}
          >
            <span className="shrink-0 flex items-center">{tab.icon}</span>
            <AnimatePresence initial={false}>
              {isActive && (
                <motion.span
                  initial={{ width: 0, opacity: 0 }}
                  animate={{ width: 'auto', opacity: 1 }}
                  exit={{ width: 0, opacity: 0 }}
                  transition={spanTransition}
                  className="overflow-hidden whitespace-nowrap"
                >
                  {tab.label}
                </motion.span>
              )}
            </AnimatePresence>
            {!isActive && (
              <span className="hidden sm:inline whitespace-nowrap font-medium">
                {tab.label}
              </span>
            )}
          </motion.button>
        );
      })}
    </div>
  );
}

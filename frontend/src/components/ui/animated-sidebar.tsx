import React, { createContext, useContext, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import { cn } from '@/lib/utils';

interface SidebarContextProps {
  open: boolean;
  setOpen: React.Dispatch<React.SetStateAction<boolean>>;
  animate: boolean;
}

const SidebarContext = createContext<SidebarContextProps | undefined>(undefined);

export const useAnimatedSidebar = () => {
  const ctx = useContext(SidebarContext);
  if (!ctx) throw new Error('useAnimatedSidebar must be used within AnimatedSidebarProvider');
  return ctx;
};

export const AnimatedSidebarProvider: React.FC<{
  children: React.ReactNode;
  open?: boolean;
  setOpen?: React.Dispatch<React.SetStateAction<boolean>>;
  animate?: boolean;
}> = ({ children, open: openProp, setOpen: setOpenProp, animate = true }) => {
  const [openState, setOpenState] = useState(false);
  const open = openProp !== undefined ? openProp : openState;
  const setOpen = setOpenProp !== undefined ? setOpenProp : setOpenState;

  return (
    <SidebarContext.Provider value={{ open, setOpen, animate }}>
      {children}
    </SidebarContext.Provider>
  );
};

export const DesktopAnimatedSidebar: React.FC<{
  children: React.ReactNode;
  className?: string;
}> = ({ children, className }) => {
  const { open, setOpen, animate } = useAnimatedSidebar();
  return (
    <motion.aside
      className={cn(
        'hidden lg:flex lg:flex-col sticky top-0 h-screen bg-white border-r border-[#EBEBEB] shrink-0 overflow-hidden z-40',
        className
      )}
      animate={{ width: animate ? (open ? 248 : 74) : 248 }}
      transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      {children}
    </motion.aside>
  );
};

export const MobileAnimatedSidebar: React.FC<{
  open: boolean;
  onClose: () => void;
  children: React.ReactNode;
}> = ({ open, onClose, children }) => (
  <AnimatePresence>
    {open && (
      <>
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          onClick={onClose}
          className="fixed inset-0 bg-black/40 backdrop-blur-xs z-40 lg:hidden"
        />
        <motion.aside
          initial={{ x: '-100%' }}
          animate={{ x: 0 }}
          exit={{ x: '-100%' }}
          transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
          className="fixed top-0 left-0 h-screen w-64 bg-white border-r border-[#EBEBEB] z-50 flex flex-col lg:hidden shadow-2xl"
        >
          <button
            type="button"
            onClick={onClose}
            aria-label="Close navigation sidebar"
            className="absolute right-3 top-4 p-1.5 rounded-full text-[#52525B] hover:bg-[#F4F4F5] cursor-pointer z-10"
          >
            <X className="w-4 h-4" />
          </button>
          {children}
        </motion.aside>
      </>
    )}
  </AnimatePresence>
);

export const AnimatedSidebarLink: React.FC<{
  to: string;
  label: string;
  icon: React.ReactNode;
  active?: boolean;
  forceExpanded?: boolean;
  onClick?: () => void;
}> = ({ to, label, icon, active = false, forceExpanded = false, onClick }) => {
  const { open, animate } = useAnimatedSidebar();
  const showLabel = forceExpanded || !animate || open;

  return (
    <Link
      to={to}
      onClick={onClick}
      title={!showLabel ? label : undefined}
      className={cn(
        'flex items-center gap-3 px-3 py-2.5 rounded-full text-[13px] font-medium transition-colors whitespace-nowrap overflow-hidden',
        active
          ? 'bg-[#F3EFFE] text-[#6D28D9] font-semibold'
          : 'text-[#52525B] hover:text-[#0A0A0A] hover:bg-[#F4F4F5]'
      )}
    >
      <span className="shrink-0 flex items-center justify-center w-5 h-5">{icon}</span>
      <motion.span
        animate={{
          opacity: showLabel ? 1 : 0,
          width: showLabel ? 'auto' : 0,
        }}
        transition={{ duration: 0.16 }}
        className="truncate"
      >
        {label}
      </motion.span>
    </Link>
  );
};

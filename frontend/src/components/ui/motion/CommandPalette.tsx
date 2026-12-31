import React, { useEffect } from 'react';
import { Command } from 'cmdk';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Home, Mic, FileText, User, Settings, LogOut, Search, ArrowUpRight } from 'lucide-react';
import { INTERVIEW_PRESETS } from '@/data/interviewPresets';

interface CommandPaletteProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onLogout: () => void;
}

/** Global Ctrl/Cmd + K quick-jump command palette powered by cmdk (N1). */
export const CommandPalette: React.FC<CommandPaletteProps> = ({
  open,
  onOpenChange,
  onLogout,
}) => {
  const navigate = useNavigate();

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        onOpenChange(!open);
      } else if (e.key === 'Escape' && open) {
        onOpenChange(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onOpenChange]);

  const go = (path: string) => {
    onOpenChange(false);
    navigate(path);
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15 }}
          onClick={() => onOpenChange(false)}
          className="fixed inset-0 z-50 flex items-start justify-center pt-[14vh] px-4 bg-black/40 backdrop-blur-sm"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: -8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: -8 }}
            transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-2xl bg-white border border-[#EBEBEB] shadow-2xl overflow-hidden"
          >
            <Command className="w-full" label="SpeakUP Command Palette">
              <div className="flex items-center gap-2.5 px-4 py-3 border-b border-[#EBEBEB]">
                <Search className="w-4 h-4 text-[#71717A] shrink-0" />
                <Command.Input
                  autoFocus
                  placeholder="Jump to a page or launch a company track..."
                  className="w-full bg-transparent text-sm text-[#0A0A0A] placeholder:text-[#71717A] focus:outline-none"
                />
                <kbd className="text-[10px] font-mono text-[#71717A] bg-[#F4F4F5] px-1.5 py-0.5 rounded border border-[#EBEBEB]">
                  ESC
                </kbd>
              </div>

              <Command.List className="max-h-[320px] overflow-y-auto p-2 space-y-1">
                <Command.Empty className="py-8 text-center text-xs text-[#71717A]">
                  No matching commands found.
                </Command.Empty>

                <Command.Group heading="Pages" className="text-[10px] font-semibold uppercase tracking-wider text-[#71717A] px-2 py-1">
                  {[
                    { label: 'Home Dashboard', icon: Home, path: '/home' },
                    { label: 'New AI Voice Interview', icon: Mic, path: '/interview' },
                    { label: 'Resume & Claims', icon: User, path: '/profile' },
                    { label: 'Scorecards History', icon: FileText, path: '/scorecards' },
                    { label: 'Settings & Voice', icon: Settings, path: '/settings' },
                  ].map((item) => {
                    const Icon = item.icon;
                    return (
                      <Command.Item
                        key={item.path}
                        value={item.label}
                        onSelect={() => go(item.path)}
                        className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-medium text-[#18181B] cursor-pointer data-[selected=true]:bg-[#F3EFFE] data-[selected=true]:text-[#6D28D9]"
                      >
                        <Icon className="w-4 h-4 shrink-0" />
                        <span className="flex-1">{item.label}</span>
                      </Command.Item>
                    );
                  })}
                </Command.Group>

                <Command.Group heading="Quick-Start Tracks" className="text-[10px] font-semibold uppercase tracking-wider text-[#71717A] px-2 pt-2 pb-1">
                  {INTERVIEW_PRESETS.map((preset) => (
                    <Command.Item
                      key={preset.id}
                      value={`${preset.company} ${preset.title}`}
                      onSelect={() => go(`/interview?preset=${preset.id}`)}
                      className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-medium text-[#18181B] cursor-pointer data-[selected=true]:bg-[#F3EFFE] data-[selected=true]:text-[#6D28D9]"
                    >
                      <ArrowUpRight className="w-4 h-4 shrink-0" />
                      <span className="flex-1 truncate">
                        {preset.company} · {preset.title}
                      </span>
                      <span className="text-[11px] font-mono text-[#71717A]">
                        {preset.duration}m
                      </span>
                    </Command.Item>
                  ))}
                </Command.Group>

                <Command.Group heading="Account" className="text-[10px] font-semibold uppercase tracking-wider text-[#71717A] px-2 pt-2 pb-1">
                  <Command.Item
                    value="Sign out logout"
                    onSelect={() => {
                      onOpenChange(false);
                      onLogout();
                    }}
                    className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-medium text-[#B91C1C] cursor-pointer data-[selected=true]:bg-[#FEE2E2]"
                  >
                    <LogOut className="w-4 h-4 shrink-0" />
                    <span>Sign out</span>
                  </Command.Item>
                </Command.Group>
              </Command.List>
            </Command>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

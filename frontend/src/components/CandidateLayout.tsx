import React, { useState, useRef, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { motion } from 'framer-motion';
import { DotPattern } from '@/components/ui/motion/DotPattern';
import { CommandPalette } from '@/components/ui/motion/CommandPalette';
import {
  Home,
  Mic,
  User,
  Settings,
  LogOut,
  ChevronDown,
  FileText,
  Menu,
  X,
  Search,
} from 'lucide-react';

interface CandidateLayoutProps {
  children: React.ReactNode;
}

export const CandidateLayout: React.FC<CandidateLayoutProps> = ({ children }) => {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setUserDropdownOpen(false);
      }
    };
    const onResize = () => {
      if (window.innerWidth >= 1024) setMobileMenuOpen(false);
    };
    document.addEventListener('mousedown', handler);
    window.addEventListener('resize', onResize);
    return () => {
      document.removeEventListener('mousedown', handler);
      window.removeEventListener('resize', onResize);
    };
  }, []);

  const handleLogout = async () => {
    setUserDropdownOpen(false);
    await logout();
    navigate('/login');
  };

  const getInitials = () => {
    if (user?.name) {
      return user.name
        .split(' ')
        .map((n) => n[0])
        .join('')
        .toUpperCase()
        .slice(0, 2);
    }
    return user?.email?.[0]?.toUpperCase() || 'U';
  };

  const isScorecards =
    location.pathname.startsWith('/scorecards') ||
    (location.pathname === '/profile' &&
      (location.search.includes('tab=history') || location.search.includes('tab=scorecard')));

  const isProfile = location.pathname === '/profile' && !isScorecards;

  const navLinks = [
    {
      label: 'Home',
      to: '/home',
      icon: Home,
      active: location.pathname === '/home',
    },
    {
      label: 'Interview',
      to: '/interview',
      icon: Mic,
      active: location.pathname.startsWith('/interview'),
    },
    {
      label: 'Resume',
      to: '/profile',
      icon: User,
      active: isProfile,
    },
    {
      label: 'Scorecards',
      to: '/scorecards',
      icon: FileText,
      active: isScorecards,
    },
  ];

  return (
    <div
      className="min-h-screen bg-[#FAFAFA] text-[#0A0A0A] flex flex-col antialiased relative"
      style={{ fontFamily: '"Plus Jakarta Sans", system-ui, -apple-system, sans-serif' }}
    >
      <DotPattern />
      {/* Top Navigation Bar (LevelUP-style: Logo left, centered pill nav, user right) */}
      <header className="h-16 px-4 sm:px-6 lg:px-10 flex items-center justify-between gap-4 bg-white/95 backdrop-blur-md border-b border-[#EBEBEB] sticky top-0 z-30">
        {/* Left: SpeakUp Logo */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label="Toggle navigation menu"
            className="lg:hidden w-10 h-10 inline-flex items-center justify-center rounded-full hover:bg-[#F4F4F5] text-[#0A0A0A] cursor-pointer"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
          <Link to="/home" aria-label="SpeakUp Home" className="inline-flex items-center">
            <img
              src="/speakup-logo.png"
              alt="SpeakUp"
              className="h-6 sm:h-7 w-auto object-contain select-none"
            />
          </Link>
        </div>

        {/* Center: Pill Navigation Bar */}
        <nav
          aria-label="Primary navigation"
          className="hidden lg:flex items-center gap-1 bg-[#F4F4F5] border border-[#EBEBEB] rounded-full p-1"
        >
          {navLinks.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.to}
                to={item.to}
                aria-current={item.active ? 'page' : undefined}
                className={`relative inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-[13px] font-medium transition-colors ${
                  item.active
                    ? 'text-[#0A0A0A] font-semibold'
                    : 'text-[#52525B] hover:text-[#0A0A0A]'
                }`}
              >
                {item.active && (
                  <motion.span
                    layoutId="activeNavPill"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-full bg-white shadow-[0_1px_3px_rgba(10,10,10,0.08)]"
                  />
                )}
                <Icon
                  className={`relative z-10 w-3.5 h-3.5 ${item.active ? 'text-[#6D28D9]' : 'text-[#71717A]'}`}
                />
                <span className="relative z-10">{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Right: Command Palette Trigger + User Menu */}
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => setCmdOpen(true)}
            aria-label="Open command palette"
            className="hidden sm:inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#FAFAFA] hover:bg-[#F4F4F5] border border-[#EBEBEB] hover:border-[#947AFC]/50 text-xs text-[#71717A] transition-colors cursor-pointer"
          >
            <Search className="w-3.5 h-3.5 text-[#71717A]" />
            <span>Quick jump…</span>
            <kbd className="text-[10px] font-mono bg-white px-1.5 py-0.5 rounded border border-[#EBEBEB] text-[#52525B]">
              ⌘K
            </kbd>
          </button>

          <div className="relative" ref={dropdownRef}>
          <button
            type="button"
            onClick={() => setUserDropdownOpen(!userDropdownOpen)}
            className="flex items-center gap-2.5 p-1 pr-2.5 rounded-full bg-[#FAFAFA] hover:bg-[#F4F4F5] border border-[#EBEBEB] transition-colors cursor-pointer"
          >
            <div className="w-8 h-8 rounded-full bg-[#161618] text-[#947AFC] font-semibold text-xs flex items-center justify-center">
              {getInitials()}
            </div>
            <div className="text-left hidden sm:block">
              <p className="text-xs font-semibold text-[#0A0A0A] leading-tight">
                {user?.name || 'User'}
              </p>
              <p className="text-[11px] text-[#52525B] leading-tight truncate max-w-[140px]">
                {user?.email || 'Personal Workspace'}
              </p>
            </div>
            <ChevronDown
              className={`w-3.5 h-3.5 text-[#52525B] transition-transform ${
                userDropdownOpen ? 'rotate-180' : ''
              }`}
            />
          </button>

          {userDropdownOpen && (
            <div className="absolute right-0 top-full mt-2 w-52 bg-white rounded-2xl border border-[#EBEBEB] shadow-lg py-1.5 z-50">
              <div className="px-4 py-2 border-b border-[#EBEBEB]">
                <p className="text-xs font-semibold text-[#0A0A0A] truncate">{user?.name || 'User'}</p>
                <p className="text-[11px] text-[#52525B] truncate">{user?.email}</p>
              </div>
              <Link
                to="/settings"
                onClick={() => setUserDropdownOpen(false)}
                className="flex items-center gap-2.5 px-4 py-2 text-xs text-[#18181B] hover:bg-[#F4F4F5] transition-colors"
              >
                <Settings className="w-3.5 h-3.5 text-[#52525B]" />
                <span>Settings</span>
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="w-full flex items-center gap-2.5 px-4 py-2 text-xs text-[#B91C1C] hover:bg-[#FEE2E2]/50 transition-colors text-left border-t border-[#EBEBEB] mt-1 pt-2 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign out</span>
              </button>
            </div>
          )}
        </div>
        </div>
      </header>

      <CommandPalette open={cmdOpen} onOpenChange={setCmdOpen} onLogout={handleLogout} />

      {/* Mobile Nav Dropdown */}
      {mobileMenuOpen && (
        <nav
          aria-label="Mobile navigation"
          className="lg:hidden bg-white border-b border-[#EBEBEB] px-4 py-3 flex flex-wrap gap-2"
        >
          {navLinks.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setMobileMenuOpen(false)}
                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-full text-xs font-semibold border transition-colors ${
                  item.active
                    ? 'bg-[#F3EFFE] text-[#6D28D9] border-[#947AFC]/40'
                    : 'bg-[#FAFAFA] text-[#52525B] border-[#EBEBEB]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      )}

      {/* Main Content */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-10 py-8">
        {children}
      </main>
    </div>
  );
};

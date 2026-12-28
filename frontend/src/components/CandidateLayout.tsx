import React, { useState, useRef, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Home, User, FileText, ChevronDown, LogOut, Settings, Menu, Mic } from 'lucide-react';
import { motion } from 'framer-motion';
import { useAuth } from '@/contexts/AuthContext';
import {
  AnimatedSidebarProvider,
  DesktopAnimatedSidebar,
  MobileAnimatedSidebar,
  AnimatedSidebarLink,
  useAnimatedSidebar,
} from '@/components/ui/animated-sidebar';

interface CandidateLayoutProps {
  children: React.ReactNode;
}

const SidebarBrand: React.FC<{ forceExpanded?: boolean; onNavigate?: () => void }> = ({
  forceExpanded = false,
  onNavigate,
}) => {
  const { open, animate } = useAnimatedSidebar();
  const showLabel = forceExpanded || !animate || open;

  return (
    <div className="h-16 px-4 flex items-center border-b border-[#EBEBEB] overflow-hidden">
      <Link
        to="/home"
        onClick={onNavigate}
        className="flex items-center gap-2.5 min-w-0 whitespace-nowrap"
      >
        <span className="w-8 h-8 rounded-full bg-[#161618] text-[#947AFC] flex items-center justify-center shrink-0">
          <Mic className="w-4 h-4" />
        </span>
        <motion.span
          animate={{ opacity: showLabel ? 1 : 0, width: showLabel ? 'auto' : 0 }}
          transition={{ duration: 0.16 }}
          className="text-[15px] font-semibold text-[#0A0A0A] tracking-[-0.1px] overflow-hidden"
        >
          AI Voice Interview
        </motion.span>
      </Link>
    </div>
  );
};

export const CandidateLayout: React.FC<CandidateLayoutProps> = ({ children }) => {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setUserDropdownOpen(false);
      }
    };
    const onResize = () => {
      if (window.innerWidth >= 1024) setMobileSidebarOpen(false);
    };
    document.addEventListener('mousedown', handler);
    window.addEventListener('resize', onResize);
    return () => {
      document.removeEventListener('mousedown', handler);
      window.removeEventListener('resize', onResize);
    };
  }, []);

  const getInitials = () => {
    if (user?.name) {
      const parts = user.name.trim().split(' ');
      return parts.length >= 2 ? `${parts[0][0]}${parts[1][0]}`.toUpperCase() : user.name.slice(0, 2).toUpperCase();
    }
    return user?.email?.slice(0, 2).toUpperCase() || 'U';
  };

  const isHome = location.pathname === '/home' || location.pathname === '/';
  const isInterview = location.pathname.startsWith('/interview');
  const isProfile = location.pathname.startsWith('/profile');
  const isSettings = location.pathname.startsWith('/settings');
  const searchParams = new URLSearchParams(location.search);
  const currentTab = searchParams.get('tab');
  const isReport = isProfile && (currentTab === 'scorecard' || currentTab === 'history');

  const navLinks = [
    { to: '/home', label: 'Home', icon: <Home className="w-4 h-4" />, active: isHome },
    { to: '/interview', label: 'AI Interview', icon: <Mic className="w-4 h-4" />, active: isInterview },
    { to: '/profile', label: 'Profile & Resume', icon: <User className="w-4 h-4" />, active: isProfile && !isReport },
    { to: '/profile?tab=history', label: 'Scorecards', icon: <FileText className="w-4 h-4" />, active: isReport },
    { to: '/settings', label: 'Settings', icon: <Settings className="w-4 h-4" />, active: isSettings },
  ];

  return (
    <AnimatedSidebarProvider>
      <div
        className="min-h-screen bg-[#FAFAFA] text-[#0A0A0A] flex antialiased"
        style={{ fontFamily: '"Plus Jakarta Sans", system-ui, -apple-system, sans-serif' }}
      >
        {/* Collapsible hover-expandable desktop rail */}
        <DesktopAnimatedSidebar>
          <SidebarBrand />
          <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
            {navLinks.map((item) => (
              <AnimatedSidebarLink
                key={item.to}
                to={item.to}
                label={item.label}
                icon={item.icon}
                active={item.active}
              />
            ))}
          </nav>
        </DesktopAnimatedSidebar>

        {/* Animated mobile drawer */}
        <MobileAnimatedSidebar
          open={mobileSidebarOpen}
          onClose={() => setMobileSidebarOpen(false)}
        >
          <SidebarBrand forceExpanded onNavigate={() => setMobileSidebarOpen(false)} />
          <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
            {navLinks.map((item) => (
              <AnimatedSidebarLink
                key={item.to}
                to={item.to}
                label={item.label}
                icon={item.icon}
                active={item.active}
                forceExpanded
                onClick={() => setMobileSidebarOpen(false)}
              />
            ))}
          </nav>
        </MobileAnimatedSidebar>

        {/* Main Container */}
        <div className="flex-1 flex flex-col min-w-0">
          <header className="h-16 px-4 sm:px-6 lg:px-10 flex items-center justify-between lg:justify-end bg-white/90 backdrop-blur-md border-b border-[#EBEBEB] sticky top-0 z-30">
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(true)}
              aria-label="Open navigation sidebar"
              className="lg:hidden p-2 rounded-full hover:bg-[#F4F4F5] text-[#0A0A0A] cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>

            <div className="relative" ref={dropdownRef}>
              <button
                type="button"
                onClick={() => setUserDropdownOpen(!userDropdownOpen)}
                className="flex items-center gap-2.5 p-1.5 pr-3 rounded-full hover:bg-[#F4F4F5] border border-transparent hover:border-[#EBEBEB] transition-all cursor-pointer"
              >
                <div className="w-8 h-8 rounded-full bg-[#161618] text-[#947AFC] font-semibold text-xs flex items-center justify-center">
                  {getInitials()}
                </div>
                <div className="text-left hidden sm:block">
                  <p className="text-xs font-semibold text-[#0A0A0A] leading-tight">{user?.name || 'User'}</p>
                  <p className="text-[11px] text-[#52525B] leading-tight truncate max-w-[160px]">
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
                    to="/profile?tab=account"
                    onClick={() => setUserDropdownOpen(false)}
                    className="flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-[#18181B] hover:bg-[#F3EFFE] hover:text-[#6D28D9] transition-colors"
                  >
                    <User className="w-3.5 h-3.5" />
                    <span>My Account</span>
                  </Link>
                  <Link
                    to="/settings"
                    onClick={() => setUserDropdownOpen(false)}
                    className="flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-[#18181B] hover:bg-[#F3EFFE] hover:text-[#6D28D9] transition-colors"
                  >
                    <Settings className="w-3.5 h-3.5" />
                    <span>Settings</span>
                  </Link>
                  <div className="my-1 border-t border-[#EBEBEB]" />
                  <button
                    type="button"
                    onClick={() => {
                      setUserDropdownOpen(false);
                      logout();
                      navigate('/login');
                    }}
                    className="w-full flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-[#B91C1C] hover:bg-[#FEE2E2]/50 transition-colors text-left cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Sign out</span>
                  </button>
                </div>
              )}
            </div>
          </header>

          <main className="flex-1 p-5 sm:p-8 lg:p-10 max-w-6xl w-full mx-auto">{children}</main>
        </div>
      </div>
    </AnimatedSidebarProvider>
  );
};

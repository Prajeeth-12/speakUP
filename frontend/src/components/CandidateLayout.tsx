import React, { useState, useRef, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Home, User, FileText, ChevronDown, LogOut, Settings, Menu, X, Mic } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';

interface CandidateLayoutProps {
  children: React.ReactNode;
}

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
      if (window.innerWidth < 1024) setMobileSidebarOpen(false);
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

  const navItemClass = (active: boolean) =>
    `flex items-center gap-3 px-3.5 py-2.5 rounded-full text-[13px] font-medium transition-colors ${
      active
        ? 'bg-[#F3EFFE] text-[#6D28D9] font-semibold'
        : 'text-[#52525B] hover:text-[#0A0A0A] hover:bg-[#F4F4F5]'
    }`;

  return (
    <div
      className="min-h-screen bg-[#FAFAFA] text-[#0A0A0A] flex antialiased"
      style={{ fontFamily: '"Plus Jakarta Sans", system-ui, -apple-system, sans-serif' }}
    >
      {mobileSidebarOpen && (
        <div
          className="fixed inset-0 bg-black/40 z-40 lg:hidden backdrop-blur-xs"
          onClick={() => setMobileSidebarOpen(false)}
        />
      )}

      {/* Unified Monochrome + Lavender Sidebar */}
      <aside
        className={`fixed lg:sticky top-0 left-0 h-screen w-64 bg-white border-r border-[#EBEBEB] z-50 flex flex-col transition-transform duration-200 ${
          mobileSidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="h-16 px-5 flex items-center justify-between border-b border-[#EBEBEB]">
          <Link to="/home" className="flex items-center gap-2.5 min-w-0">
            <span className="w-8 h-8 rounded-full bg-[#161618] text-[#947AFC] flex items-center justify-center shrink-0">
              <Mic className="w-4 h-4" />
            </span>
            <span className="text-[15px] font-semibold text-[#0A0A0A] tracking-[-0.1px] truncate">
              AI Voice Interview
            </span>
          </Link>
          <button
            type="button"
            onClick={() => setMobileSidebarOpen(false)}
            aria-label="Close navigation sidebar"
            className="lg:hidden p-1.5 rounded-full text-[#52525B] hover:bg-[#F4F4F5] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
          <Link to="/home" onClick={() => setMobileSidebarOpen(false)} className={navItemClass(isHome)}>
            <Home className="w-4 h-4 shrink-0" />
            <span>Home</span>
          </Link>

          <Link to="/interview" onClick={() => setMobileSidebarOpen(false)} className={navItemClass(isInterview)}>
            <Mic className="w-4 h-4 shrink-0" />
            <span>AI Interview</span>
          </Link>

          <Link
            to="/profile"
            onClick={() => setMobileSidebarOpen(false)}
            className={navItemClass(isProfile && !isReport)}
          >
            <User className="w-4 h-4 shrink-0" />
            <span>Profile &amp; Resume</span>
          </Link>

          <Link to="/profile?tab=history" onClick={() => setMobileSidebarOpen(false)} className={navItemClass(isReport)}>
            <FileText className="w-4 h-4 shrink-0" />
            <span>Scorecards</span>
          </Link>

          <Link to="/settings" onClick={() => setMobileSidebarOpen(false)} className={navItemClass(isSettings)}>
            <Settings className="w-4 h-4 shrink-0" />
            <span>Settings</span>
          </Link>
        </nav>

        <div className="p-4 border-t border-[#EBEBEB]">
          <button
            type="button"
            onClick={() => {
              setMobileSidebarOpen(false);
              navigate('/interview');
            }}
            className="w-full py-2.5 px-4 rounded-full bg-[#6D28D9] hover:bg-black text-white text-[13px] font-semibold transition-colors flex items-center justify-center gap-2 cursor-pointer"
          >
            <Mic className="w-3.5 h-3.5" />
            <span>New interview</span>
          </button>
        </div>
      </aside>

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
  );
};

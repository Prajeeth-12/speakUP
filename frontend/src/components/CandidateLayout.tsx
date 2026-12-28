import React, { useState, useRef, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Home, User, FileText, ChevronDown, LogOut, Settings, Menu, Mic } from 'lucide-react';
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
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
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
  const searchParams = new URLSearchParams(location.search);
  const currentTab = searchParams.get('tab');
  const isReport = isProfile && (currentTab === 'scorecard' || currentTab === 'history');

  const navItemClass = (active: boolean) =>
    `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-colors ${
      active
        ? 'bg-indigo-50 text-indigo-700 font-bold'
        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/70'
    }`;

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex font-sans">
      {mobileSidebarOpen && (
        <div
          className="fixed inset-0 bg-slate-950/35 z-40 lg:hidden backdrop-blur-xs"
          onClick={() => setMobileSidebarOpen(false)}
        />
      )}

      {/* Left Sidebar */}
      <aside
        className={`fixed lg:sticky top-0 left-0 h-screen w-64 bg-white border-r border-slate-200/80 z-50 flex flex-col transition-transform duration-200 ${
          mobileSidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="p-5 flex items-center gap-3 border-b border-slate-100">
          <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-xs shrink-0">
            <Mic className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h1 className="text-sm font-bold text-slate-900 leading-tight truncate font-display">
              AI Voice Interview
            </h1>
            <p className="text-[10px] text-indigo-600 font-semibold uppercase tracking-wider leading-none mt-1 truncate">
              Adaptive Voice Platform
            </p>
          </div>
        </div>

        <nav className="flex-1 p-4 space-y-1.5 overflow-y-auto">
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
        </nav>

        <div className="p-4 border-t border-slate-100">
          <div className="px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200/70 flex items-center gap-2 text-[11px] text-slate-600 font-medium">
            <span className="w-2 h-2 rounded-full bg-cyan-500 shrink-0" />
            <span className="truncate">Real-Time Voice Probing</span>
          </div>
        </div>
      </aside>

      {/* Main Container */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 px-4 sm:px-6 lg:px-10 flex items-center justify-between lg:justify-end bg-white/85 backdrop-blur-md border-b border-slate-200/80 sticky top-0 z-30">
          <button
            onClick={() => setMobileSidebarOpen(true)}
            aria-label="Open navigation sidebar"
            className="lg:hidden p-2 rounded-xl hover:bg-slate-100 text-slate-700 cursor-pointer"
          >
            <Menu className="w-5 h-5" />
          </button>

          <div className="relative" ref={dropdownRef}>
            <button
              onClick={() => setUserDropdownOpen(!userDropdownOpen)}
              className="flex items-center gap-2.5 p-1.5 pr-2.5 rounded-full hover:bg-slate-100/70 border border-transparent hover:border-slate-200/70 transition-all cursor-pointer"
            >
              <div className="w-8 h-8 rounded-full bg-indigo-600 text-white font-bold text-xs flex items-center justify-center shadow-xs">
                {getInitials()}
              </div>
              <div className="text-left hidden sm:block">
                <p className="text-xs font-bold text-slate-900 leading-tight">{user?.name || 'User'}</p>
                <p className="text-[11px] text-slate-500 leading-tight truncate max-w-[150px]">
                  {user?.email || 'Personal Workspace'}
                </p>
              </div>
              <ChevronDown
                className={`w-3.5 h-3.5 text-slate-500 transition-transform ${
                  userDropdownOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {userDropdownOpen && (
              <div className="absolute right-0 top-full mt-2 w-52 bg-white rounded-2xl border border-slate-200 shadow-xl py-1.5 z-50">
                <div className="px-4 py-2 border-b border-slate-100">
                  <p className="text-xs font-bold text-slate-900 truncate">{user?.name || 'User'}</p>
                  <p className="text-[11px] text-slate-500 truncate">{user?.email}</p>
                </div>
                <Link
                  to="/profile?tab=account"
                  onClick={() => setUserDropdownOpen(false)}
                  className="flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-indigo-600 transition-colors"
                >
                  <User className="w-3.5 h-3.5" />
                  <span>My Account</span>
                </Link>
                <Link
                  to="/settings"
                  onClick={() => setUserDropdownOpen(false)}
                  className="flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-indigo-600 transition-colors"
                >
                  <Settings className="w-3.5 h-3.5" />
                  <span>Settings</span>
                </Link>
                <div className="border-t border-slate-100 my-1" />
                <button
                  onClick={() => {
                    setUserDropdownOpen(false);
                    logout();
                    navigate('/login');
                  }}
                  className="w-full flex items-center gap-2.5 px-4 py-2 text-xs text-rose-600 hover:bg-rose-50 transition-colors font-semibold cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sign out</span>
                </button>
              </div>
            )}
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-10 max-w-7xl w-full mx-auto">{children}</main>
      </div>
    </div>
  );
};

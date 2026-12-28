import React, { useState, useRef, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { LogOut, User, Mic, Menu, X, LayoutDashboard, Settings, ChevronDown, ListOrdered, FileCheck2 } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useIsMobile } from '@/hooks/use-mobile';
import { LiquidNavbar, LiquidNavItem, NimbusIcons } from '@/components/ui/liquid-glass-navbar';

interface HeaderProps {
  onReset?: () => void;
  showReset?: boolean;
  variant?: 'default' | 'gladia';
}

const Header: React.FC<HeaderProps> = ({ onReset, showReset = false, variant = 'default' }) => {
  const { user, logout, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const isMobile = useIsMobile();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [landingSectionIdx, setLandingSectionIdx] = useState(0);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setUserMenuOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const getInitials = () => {
    if (user?.name) {
      const p = user.name.trim().split(' ');
      return p.length >= 2 ? `${p[0][0]}${p[1][0]}`.toUpperCase() : user.name.slice(0, 2).toUpperCase();
    }
    return user?.email?.slice(0, 2).toUpperCase() ?? 'U';
  };

  const navRoutes = isAuthenticated
    ? ['/home', '/interview', '/profile?tab=scorecard']
    : ['/#how-it-works', '/#sample-report'];

  const liquidItems: LiquidNavItem[] = isAuthenticated
    ? [
        { label: 'Home', icon: NimbusIcons.home, fx: 'glow' },
        { label: 'Interview', icon: NimbusIcons.drop, fx: 'drop' },
        { label: 'Scorecards', icon: NimbusIcons.user, fx: 'wave' },
      ]
    : [
        { label: 'How it works', icon: <ListOrdered size={16} />, fx: 'pop' },
        { label: 'Sample report', icon: <FileCheck2 size={16} />, fx: 'pop' },
      ];

  const activeNavIndex = React.useMemo(() => {
    if (isAuthenticated) {
      if (location.pathname.startsWith('/interview')) return 1;
      if (location.pathname.startsWith('/profile')) return 2;
      return 0;
    }
    return landingSectionIdx;
  }, [isAuthenticated, location.pathname, landingSectionIdx]);

  const handleNavClick = (to: string, idx?: number) => {
    setMobileOpen(false);
    if (!isAuthenticated && typeof idx === 'number') {
      setLandingSectionIdx(idx);
    }
    if (to.startsWith('/#')) {
      if (location.pathname !== '/') {
        navigate('/');
        setTimeout(() => {
          const id = to.replace('/#', '');
          document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
        }, 120);
      } else {
        const id = to.replace('/#', '');
        document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
      }
    } else {
      navigate(to);
    }
  };

  // Gladia exact floating glass pill navbar: bg #000000a6, border #1f1f1f, radius 20px, blur 40px
  if (variant === 'gladia') {
    return (
      <header className="fixed top-5 left-0 right-0 z-40 px-4 sm:px-6 pointer-events-none">
        <div
          className="pointer-events-auto max-w-[1280px] mx-auto flex items-center justify-between gap-3 px-5 sm:px-6 h-[68px] rounded-[20px] text-white shadow-[0_12px_36px_rgba(0,0,0,0.28)]"
          style={{
            background: '#000000a6',
            border: '1px solid #1f1f1f',
            backdropFilter: 'blur(40px)',
            WebkitBackdropFilter: 'blur(40px)',
          }}
        >
          <Link to={isAuthenticated ? '/home' : '/'} className="flex items-center gap-2.5 shrink-0">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#947AFC] to-[#6D28D9] text-white flex items-center justify-center shadow-xs">
              <Mic size={16} />
            </div>
            <span className="text-base font-semibold tracking-tight whitespace-nowrap font-display text-white">
              AI Voice Interview
            </span>
          </Link>

          {!isMobile && (
            <LiquidNavbar
              tone="dark"
              items={liquidItems}
              active={activeNavIndex}
              onChange={(idx) => handleNavClick(navRoutes[idx] || '/', idx)}
              style={{ padding: '4px' }}
            />
          )}

          <div className="flex items-center gap-2.5 shrink-0">
            {!isAuthenticated ? (
              <div className="hidden sm:flex items-center gap-2.5">
                <Link
                  to="/login"
                  className="text-xs font-medium text-white bg-[#141416] hover:bg-[#1f1f24] border border-white/15 px-4 py-2 rounded-full transition-colors whitespace-nowrap"
                >
                  Sign in
                </Link>
                <Link
                  to="/register"
                  className="text-xs font-semibold text-black bg-white hover:bg-white/90 px-4 py-2 rounded-full shadow-xs transition-colors whitespace-nowrap"
                >
                  Start free
                </Link>
              </div>
            ) : (
              <Link
                to="/interview"
                className="hidden sm:inline-flex text-xs font-semibold text-black bg-white hover:bg-white/90 px-4 py-2 rounded-full transition-colors"
              >
                Open Studio
              </Link>
            )}

            {isMobile && (
              <button
                onClick={() => setMobileOpen(!mobileOpen)}
                aria-label="Toggle navigation menu"
                className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white cursor-pointer"
              >
                {mobileOpen ? <X size={18} /> : <Menu size={18} />}
              </button>
            )}
          </div>
        </div>

        {isMobile && mobileOpen && (
          <div className="pointer-events-auto max-w-[1280px] mx-auto mt-2 rounded-[20px] bg-black/90 backdrop-blur-xl border border-white/15 p-3 space-y-2 text-white shadow-2xl">
            <div className="flex justify-center">
              <LiquidNavbar
                tone="dark"
                compact={false}
                items={liquidItems}
                active={activeNavIndex}
                onChange={(idx) => handleNavClick(navRoutes[idx] || '/', idx)}
              />
            </div>
            {!isAuthenticated && (
              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-white/10">
                <Link
                  to="/login"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center justify-center py-2.5 rounded-full bg-white/10 text-xs font-medium text-white"
                >
                  Sign in
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center justify-center py-2.5 rounded-full bg-white text-xs font-semibold text-black"
                >
                  Start free
                </Link>
              </div>
            )}
          </div>
        )}
      </header>
    );
  }

  // Standard clean blue-tone header for authenticated app pages
  return (
    <header className="sticky top-0 z-40 w-full bg-white/90 backdrop-blur-md border-b border-slate-200/80">
      <div className="max-w-7xl mx-auto flex items-center justify-between md:grid md:grid-cols-[1fr_auto_1fr] gap-3 px-4 sm:px-8 h-16">
        <Link
          to={isAuthenticated ? '/home' : '/'}
          className="flex items-center gap-2.5 group select-none min-w-0 justify-self-start"
        >
          <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-xs group-hover:bg-indigo-700 transition-colors shrink-0">
            <Mic size={18} />
          </div>
          <div className="min-w-0">
            <div className="text-sm font-bold text-slate-900 leading-tight tracking-tight whitespace-nowrap font-display">
              AI Voice Interview
            </div>
            <div className="text-[10px] text-indigo-600 font-semibold tracking-wider uppercase leading-none mt-0.5 whitespace-nowrap">
              Adaptive Voice Platform
            </div>
          </div>
        </Link>

        {!isMobile ? (
          <div className="justify-self-center">
            <LiquidNavbar
              tone="light"
              items={liquidItems}
              active={activeNavIndex}
              onChange={(idx) => handleNavClick(navRoutes[idx] || '/', idx)}
            />
          </div>
        ) : (
          <div className="hidden md:block" />
        )}

        <div className="flex items-center gap-2 justify-self-end shrink-0">
          {showReset && (
            <button
              onClick={onReset}
              className="hidden sm:flex text-xs font-semibold text-slate-600 hover:text-indigo-600 border border-slate-200 hover:border-indigo-300 px-3 py-1.5 rounded-xl transition-colors cursor-pointer whitespace-nowrap"
            >
              New Interview
            </button>
          )}

          {isAuthenticated && user ? (
            <div className="relative" ref={menuRef}>
              <button
                onClick={() => setUserMenuOpen(!userMenuOpen)}
                className="flex items-center gap-2 px-2 py-1.5 rounded-xl hover:bg-slate-100/70 transition-colors cursor-pointer"
              >
                <div className="w-8 h-8 rounded-full bg-indigo-600 text-white text-xs font-bold flex items-center justify-center shrink-0">
                  {getInitials()}
                </div>
                {!isMobile && (
                  <div className="text-left">
                    <div className="text-xs font-semibold text-slate-900 leading-tight">
                      {user.name?.split(' ')[0] || 'User'}
                    </div>
                    <div className="text-[10px] text-slate-500 leading-tight truncate max-w-[130px]">
                      {user.email}
                    </div>
                  </div>
                )}
                <ChevronDown
                  size={13}
                  className={`text-slate-500 transition-transform ${userMenuOpen ? 'rotate-180' : ''}`}
                />
              </button>

              {userMenuOpen && (
                <div className="absolute right-0 top-full mt-1.5 w-48 bg-white rounded-2xl border border-slate-200 shadow-lg py-1.5 z-50">
                  <div className="px-3.5 py-2 border-b border-slate-100">
                    <div className="text-xs font-bold text-slate-900 truncate">{user.name || user.email}</div>
                    <div className="text-[11px] text-slate-500 truncate">{user.email}</div>
                  </div>
                  <button
                    onClick={() => { setUserMenuOpen(false); navigate('/profile'); }}
                    className="w-full flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-indigo-600 transition-colors cursor-pointer"
                  >
                    <User size={13} />
                    Profile
                  </button>
                  <button
                    onClick={() => { setUserMenuOpen(false); navigate('/settings'); }}
                    className="w-full flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-indigo-600 transition-colors cursor-pointer"
                  >
                    <Settings size={13} />
                    Settings
                  </button>
                  <div className="border-t border-slate-100 my-1" />
                  <button
                    onClick={() => { setUserMenuOpen(false); logout(); navigate('/login'); }}
                    className="w-full flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                  >
                    <LogOut size={13} />
                    Sign out
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="hidden sm:flex items-center gap-2">
              <Link
                to="/login"
                className="text-sm font-semibold text-slate-600 hover:text-slate-900 px-3 py-2 rounded-xl whitespace-nowrap transition-colors"
              >
                Sign In
              </Link>
              <Link
                to="/register"
                className="text-sm font-bold text-white bg-indigo-600 hover:bg-indigo-700 px-4 py-2 rounded-xl shadow-xs whitespace-nowrap transition-colors"
              >
                Sign Up
              </Link>
            </div>
          )}

          {isMobile && (
            <button
              onClick={() => setMobileOpen(!mobileOpen)}
              aria-label="Toggle navigation menu"
              className="p-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
            >
              {mobileOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
          )}
        </div>
      </div>

      {isMobile && mobileOpen && (
        <div className="bg-white border-t border-slate-200 px-4 py-3 space-y-2 shadow-lg">
          <div className="flex justify-center">
            <LiquidNavbar
              tone="light"
              compact={false}
              items={liquidItems}
              active={activeNavIndex}
              onChange={(idx) => handleNavClick(navRoutes[idx] || '/', idx)}
            />
          </div>
          {isAuthenticated && (
            <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-100">
              <button
                onClick={() => { setMobileOpen(false); navigate('/profile'); }}
                className="flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-semibold text-slate-700 bg-slate-50 cursor-pointer"
              >
                <LayoutDashboard size={13} />
                Profile
              </button>
              <button
                onClick={() => { setMobileOpen(false); navigate('/settings'); }}
                className="flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-semibold text-slate-700 bg-slate-50 cursor-pointer"
              >
                <Settings size={13} />
                Settings
              </button>
              <button
                onClick={() => { setMobileOpen(false); logout(); navigate('/login'); }}
                className="flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-semibold text-rose-600 bg-rose-50 cursor-pointer"
              >
                <LogOut size={13} />
                Sign out
              </button>
            </div>
          )}
        </div>
      )}
    </header>
  );
};

export default Header;

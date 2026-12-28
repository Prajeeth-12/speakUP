import React, { useState, useRef, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { LogOut, User, Mic, Menu, X, LayoutDashboard, Settings, ChevronDown } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useIsMobile } from '@/hooks/use-mobile';
import { LiquidNavbar, LiquidNavItem, NimbusIcons } from '@/components/ui/liquid-glass-navbar';

interface HeaderProps {
  onReset?: () => void;
  showReset?: boolean;
  tone?: 'light' | 'dark';
}

const Header: React.FC<HeaderProps> = ({ onReset, showReset = false, tone = 'light' }) => {
  const { user, logout, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const isMobile = useIsMobile();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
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
    : ['/#hero-section', '/#features-section', '/login', '/register'];

  const liquidItems: LiquidNavItem[] = isAuthenticated
    ? [
        { label: 'Home', icon: NimbusIcons.home, fx: 'glow' },
        { label: 'Interview', icon: NimbusIcons.drop, fx: 'drop' },
        { label: 'Scorecards', icon: NimbusIcons.user, fx: 'wave' },
      ]
    : [
        { label: 'Home', icon: NimbusIcons.home, fx: 'glow' },
        { label: 'Features', icon: NimbusIcons.globe, fx: 'spin' },
        { label: 'Sign In', icon: NimbusIcons.plane, fx: 'plane' },
        { label: 'Sign Up', icon: NimbusIcons.drop, fx: 'drop' },
      ];

  const activeNavIndex = React.useMemo(() => {
    if (isAuthenticated) {
      if (location.pathname.startsWith('/interview')) return 1;
      if (location.pathname.startsWith('/profile')) return 2;
      return 0;
    }
    if (location.pathname === '/login') return 2;
    if (location.pathname === '/register') return 3;
    return 0;
  }, [isAuthenticated, location.pathname]);

  const handleLiquidNav = (idx: number) => {
    setMobileOpen(false);
    const to = navRoutes[idx] || '/';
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

  const isDark = tone === 'dark';

  return (
    <header
      className={`sticky top-0 z-40 w-full backdrop-blur-xl transition-colors ${
        isDark
          ? 'bg-[#020817]/75 border-b border-sky-400/15 text-white'
          : 'bg-white/90 border-b border-slate-200/80 text-slate-900'
      }`}
    >
      <div className="max-w-7xl mx-auto flex items-center justify-between md:grid md:grid-cols-[1fr_auto_1fr] gap-3 px-4 sm:px-8 h-16">
        {/* Brand */}
        <Link
          to={isAuthenticated ? '/home' : '/'}
          className="flex items-center gap-2.5 group select-none min-w-0 justify-self-start"
        >
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-sky-500 to-blue-600 text-white flex items-center justify-center shadow-[0_0_20px_rgba(14,165,233,0.4)] shrink-0">
            <Mic size={18} />
          </div>
          <div className="min-w-0">
            <div
              className={`text-sm font-bold leading-tight tracking-tight whitespace-nowrap font-display ${
                isDark ? 'text-white' : 'text-slate-900'
              }`}
            >
              AI Voice Interview
            </div>
            <div
              className={`text-[10px] font-semibold tracking-wider uppercase leading-none mt-0.5 whitespace-nowrap ${
                isDark ? 'text-sky-300' : 'text-sky-700'
              }`}
            >
              Adaptive Ocean Studio
            </div>
          </div>
        </Link>

        {/* Centered Liquid Glass Navbar on Desktop */}
        {!isMobile ? (
          <div className="justify-self-center">
            <LiquidNavbar
              tone={tone}
              items={liquidItems}
              active={activeNavIndex}
              onChange={(idx) => handleLiquidNav(idx)}
            />
          </div>
        ) : (
          <div className="hidden md:block" />
        )}

        {/* Right actions */}
        <div className="flex items-center gap-2 justify-self-end shrink-0">
          {showReset && (
            <button
              onClick={onReset}
              className={`hidden sm:flex text-xs font-semibold border px-3 py-1.5 rounded-full transition-colors cursor-pointer whitespace-nowrap ${
                isDark
                  ? 'text-sky-200 border-sky-400/30 hover:bg-sky-400/10'
                  : 'text-slate-600 border-slate-200 hover:border-sky-300 hover:text-sky-700'
              }`}
            >
              New Interview
            </button>
          )}

          {isAuthenticated && user ? (
            <div className="relative" ref={menuRef}>
              <button
                onClick={() => setUserMenuOpen(!userMenuOpen)}
                className={`flex items-center gap-2 px-2 py-1.5 rounded-xl transition-colors cursor-pointer ${
                  isDark ? 'hover:bg-white/10' : 'hover:bg-slate-100/70'
                }`}
              >
                <div className="w-8 h-8 rounded-full bg-sky-600 text-white text-xs font-bold flex items-center justify-center shrink-0">
                  {getInitials()}
                </div>
                {!isMobile && (
                  <div className="text-left">
                    <div className={`text-xs font-semibold leading-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>
                      {user.name?.split(' ')[0] || 'User'}
                    </div>
                    <div className={`text-[10px] leading-tight truncate max-w-[130px] ${isDark ? 'text-sky-200/75' : 'text-slate-500'}`}>
                      {user.email}
                    </div>
                  </div>
                )}
                <ChevronDown
                  size={13}
                  className={`${isDark ? 'text-sky-200' : 'text-slate-500'} transition-transform ${
                    userMenuOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {userMenuOpen && (
                <div className="absolute right-0 top-full mt-1.5 w-48 bg-white rounded-2xl border border-slate-200 shadow-lg py-1.5 z-50 text-slate-900">
                  <div className="px-3.5 py-2 border-b border-slate-100">
                    <div className="text-xs font-bold text-slate-900 truncate">{user.name || user.email}</div>
                    <div className="text-[11px] text-slate-500 truncate">{user.email}</div>
                  </div>
                  <button
                    onClick={() => { setUserMenuOpen(false); navigate('/profile'); }}
                    className="w-full flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-sky-700 transition-colors cursor-pointer"
                  >
                    <User size={13} />
                    Profile
                  </button>
                  <button
                    onClick={() => { setUserMenuOpen(false); navigate('/settings'); }}
                    className="w-full flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-sky-700 transition-colors cursor-pointer"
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
                to="/register"
                className="text-xs font-bold text-white bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-400 hover:to-blue-500 px-4 py-2 rounded-full shadow-[0_0_20px_rgba(14,165,233,0.35)] whitespace-nowrap transition-all"
              >
                Start Free
              </Link>
            </div>
          )}

          {isMobile && (
            <button
              onClick={() => setMobileOpen(!mobileOpen)}
              aria-label="Toggle navigation menu"
              className={`p-2.5 rounded-xl cursor-pointer ${
                isDark ? 'bg-white/10 hover:bg-white/15 text-white' : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
              }`}
            >
              {mobileOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
          )}
        </div>
      </div>

      {/* Mobile nav drawer */}
      {isMobile && mobileOpen && (
        <div
          className={`px-4 py-3 space-y-2 shadow-xl border-t ${
            isDark ? 'bg-[#030B21] border-sky-400/15 text-white' : 'bg-white border-slate-200 text-slate-900'
          }`}
        >
          <div className="flex justify-center py-1">
            <LiquidNavbar
              tone={tone}
              compact={false}
              items={liquidItems.slice(0, isAuthenticated ? 3 : 2)}
              active={Math.min(activeNavIndex, isAuthenticated ? 2 : 1)}
              onChange={(idx) => handleLiquidNav(idx)}
            />
          </div>

          {isAuthenticated ? (
            <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-700/20">
              <button
                onClick={() => { setMobileOpen(false); navigate('/profile'); }}
                className="flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-semibold bg-white/10 hover:bg-white/15 cursor-pointer"
              >
                <LayoutDashboard size={13} />
                Profile
              </button>
              <button
                onClick={() => { setMobileOpen(false); navigate('/settings'); }}
                className="flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-semibold bg-white/10 hover:bg-white/15 cursor-pointer"
              >
                <Settings size={13} />
                Settings
              </button>
              <button
                onClick={() => { setMobileOpen(false); logout(); navigate('/login'); }}
                className="flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-semibold text-rose-400 bg-rose-500/10 cursor-pointer"
              >
                <LogOut size={13} />
                Sign out
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-sky-400/15">
              <Link
                to="/login"
                onClick={() => setMobileOpen(false)}
                className="flex items-center justify-center py-2.5 rounded-full border border-sky-300/25 text-sm font-semibold text-sky-100 hover:bg-white/10"
              >
                Sign In
              </Link>
              <Link
                to="/register"
                onClick={() => setMobileOpen(false)}
                className="flex items-center justify-center py-2.5 rounded-full bg-gradient-to-r from-sky-500 to-blue-600 text-sm font-bold text-white"
              >
                Sign Up
              </Link>
            </div>
          )}
        </div>
      )}
    </header>
  );
};

export default Header;

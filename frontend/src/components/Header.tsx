import React, { useState, useRef, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { LogOut, User, Mic, Menu, X, LayoutDashboard, Settings, ChevronDown } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useIsMobile } from '@/hooks/use-mobile';

interface HeaderProps {
  onReset?: () => void;
  showReset?: boolean;
}

const Header: React.FC<HeaderProps> = ({ onReset, showReset = false }) => {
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

  const isActive = (path: string) => location.pathname.startsWith(path);

  const navLinks = isAuthenticated ? [
    { to: '/home', label: 'Home', icon: <LayoutDashboard size={14} /> },
    { to: '/interview', label: 'AI Mock Interview', icon: <Mic size={14} /> },
    { to: '/profile?tab=scorecard', label: 'Scorecards', icon: <User size={14} /> },
  ] : [
    { to: '/#hero-section', label: 'Home', icon: null },
    { to: '/#features-section', label: 'Capabilities', icon: null },
  ];

  const handleNavClick = (to: string) => {
    setMobileOpen(false);
    if (to.startsWith('/#')) {
      navigate('/');
      setTimeout(() => {
        const id = to.replace('/#', '');
        document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
      }, 100);
    } else {
      navigate(to);
    }
  };

  return (
    <header className="sticky top-0 z-40 w-full bg-white/90 backdrop-blur-md border-b border-slate-200/80">
      <div className="max-w-7xl mx-auto flex items-center justify-between md:grid md:grid-cols-[1fr_auto_1fr] gap-3 px-4 sm:px-8 h-16">
        {/* Brand */}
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

        {/* True-centered Desktop nav */}
        {!isMobile ? (
          <nav className="flex items-center gap-1 justify-self-center">
            {navLinks.map((link) => (
              <button
                key={link.to}
                onClick={() => handleNavClick(link.to)}
                className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                  isActive(link.to.split('?')[0]) && !link.to.startsWith('/#')
                    ? 'text-indigo-700 bg-indigo-50'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/70'
                }`}
              >
                {link.icon}
                {link.label}
              </button>
            ))}
          </nav>
        ) : (
          <div className="hidden md:block" />
        )}

        {/* Right actions */}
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

      {/* Mobile nav drawer */}
      {isMobile && mobileOpen && (
        <div className="bg-white border-t border-slate-200 px-4 py-3 space-y-1.5 shadow-lg">
          {navLinks.map((link) => (
            <button
              key={link.to}
              onClick={() => handleNavClick(link.to)}
              className={`w-full flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors cursor-pointer ${
                isActive(link.to.split('?')[0]) && !link.to.startsWith('/#')
                  ? 'text-indigo-700 bg-indigo-50'
                  : 'text-slate-700 hover:bg-slate-50'
              }`}
            >
              {link.icon}
              {link.label}
            </button>
          ))}

          {isAuthenticated ? (
            <>
              <button
                onClick={() => { setMobileOpen(false); navigate('/profile'); }}
                className="w-full flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                <User size={14} />
                Profile
              </button>
              <button
                onClick={() => { setMobileOpen(false); navigate('/settings'); }}
                className="w-full flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                <Settings size={14} />
                Settings
              </button>
              <button
                onClick={() => { setMobileOpen(false); logout(); navigate('/login'); }}
                className="w-full flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-sm font-semibold text-rose-600 hover:bg-rose-50 cursor-pointer"
              >
                <LogOut size={14} />
                Sign out
              </button>
            </>
          ) : (
            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100">
              <Link
                to="/login"
                onClick={() => setMobileOpen(false)}
                className="flex items-center justify-center py-2.5 rounded-xl border border-slate-200 text-sm font-semibold text-slate-800 hover:bg-slate-50"
              >
                Sign In
              </Link>
              <Link
                to="/register"
                onClick={() => setMobileOpen(false)}
                className="flex items-center justify-center py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-sm font-bold text-white"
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

import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { BorderBeam } from '@/components/ui/border-beam';
import LightPillar from '@/components/ui/LightPillar';
import { Eye, EyeOff, Mic, ArrowRight, ArrowLeft, AlertCircle } from 'lucide-react';

const LoginPage: React.FC = () => {
  const { login, isAuthenticated, user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const from = (location.state as any)?.from?.pathname || null;

  React.useEffect(() => {
    if (isAuthenticated && user) {
      const dest = from || '/home';
      navigate(dest, { replace: true });
    }
  }, [isAuthenticated, user, from, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      setError('Please fill in all fields.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      await login(email, password);
      const dest = from || '/home';
      navigate(dest, { replace: true });
    } catch (err: any) {
      const msg = err?.message || '';
      let detailMsg = msg || 'Login failed. Please try again.';
      const d = err?.response?.data?.detail;
      if (typeof d === 'string') detailMsg = d;
      else if (Array.isArray(d) && d.length > 0)
        detailMsg = d.map((i: any) => i.msg || i.message || JSON.stringify(i)).join(', ');
      setError(detailMsg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-white flex">
      {/* Left panel — pure black with interactive LightPillar WebGL backdrop */}
      <div className="hidden lg:flex lg:w-[45%] bg-black flex-col justify-between p-12 relative overflow-hidden">
        <div className="pointer-events-none absolute inset-0 opacity-85">
          <LightPillar
            topColor="#5227FF"
            bottomColor="#FF9FFC"
            intensity={0.95}
            glowAmount={0.002}
            bloom={0.5}
            pillarWidth={3}
            pillarHeight={0.4}
            pillarRotation={25}
            rotationSpeed={0.3}
            interactive
            clickPulse
            intro
            quality="high"
            mixBlendMode="screen"
            twist={0.4}
            detail={4}
            flow={1}
            noiseIntensity={0.5}
            fade={0}
            lightMode={false}
          />
        </div>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/70 via-black/25 to-black/45"
        />

        <div className="relative z-10">
          <Link to="/" className="inline-flex items-center gap-2.5 text-white hover:opacity-90 transition-opacity">
            <span className="w-9 h-9 rounded-lg bg-[#947AFC] text-white flex items-center justify-center shrink-0">
              <Mic size={17} />
            </span>
            <span className="font-semibold text-base tracking-tight">AI Voice Interview</span>
          </Link>
        </div>

        <div className="relative z-10 space-y-5">
          <h1 className="text-4xl font-normal !text-white leading-tight tracking-[-0.02em]">
            Practice the interview
            <br />
            <span className="text-[#BEB4FF]">before it counts.</span>
          </h1>
          <p className="text-white/60 text-[15px] leading-relaxed max-w-sm">
            Pick up where you left off — review your turn-cited scorecards, refine resume claims, or start a new live voice session.
          </p>
        </div>

        <p className="relative z-10 text-xs text-white/40 pt-4 border-t border-white/10">
          AI Voice Interview · © 2026
        </p>
      </div>

      {/* Right panel — form */}
      <div className="flex-1 flex flex-col justify-center px-6 sm:px-12 lg:px-16 py-10 bg-white">
        <div className="lg:hidden mb-8 flex items-center justify-between">
          <Link to="/" className="inline-flex items-center gap-2 text-black">
            <span className="w-8 h-8 rounded-lg bg-[#947AFC] text-white flex items-center justify-center shrink-0">
              <Mic size={15} />
            </span>
            <span className="font-semibold text-sm">AI Voice Interview</span>
          </Link>
          <Link
            to="/"
            className="inline-flex items-center gap-1 text-xs font-medium text-black/60 hover:text-black transition-colors"
          >
            <ArrowLeft size={14} />
            <span>Back</span>
          </Link>
        </div>

        <div className="max-w-md w-full mx-auto">
          <div className="hidden lg:block mb-5">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 -ml-3 rounded-full text-xs font-semibold text-[#52525B] hover:text-[#0A0A0A] hover:bg-[#F4F4F5] transition-colors"
            >
              <ArrowLeft size={14} />
              <span>Back to home</span>
            </Link>
          </div>
          <div className="relative overflow-hidden w-full rounded-2xl border border-[#EBEBEB] bg-white p-7 sm:p-8 shadow-[0_8px_30px_-18px_rgba(10,10,10,0.12)]">
          <BorderBeam duration={9} />
          <div className="mb-8">
            <h2 className="text-3xl font-normal tracking-[-0.02em] text-black mb-2">Welcome back</h2>
            <p className="text-black/60 text-sm">Sign in to continue your interview practice</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            {error && (
              <div className="flex items-center gap-2.5 px-4 py-3 rounded-xl bg-rose-50 border border-rose-200">
                <AlertCircle size={16} className="text-rose-600 shrink-0" />
                <p className="text-sm text-rose-700">{error}</p>
              </div>
            )}

            <div className="space-y-1.5">
              <label htmlFor="login-email" className="text-sm font-medium text-black">Email address</label>
              <input
                id="login-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                autoComplete="email"
                required
                className="w-full px-4 py-3 rounded-xl border border-black/15 text-sm text-black placeholder-black/35 bg-[#FAFAFA] focus:bg-white focus:outline-none focus:border-[#947AFC] focus:ring-2 focus:ring-[#947AFC]/20 transition-all"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label htmlFor="login-password" className="text-sm font-medium text-black">Password</label>
                <button
                  type="button"
                  onClick={() => alert('Password reset is handled through your account provider.')}
                  className="text-xs text-black/55 hover:text-black font-medium cursor-pointer transition-colors"
                >
                  Forgot password?
                </button>
              </div>
              <div className="relative">
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  required
                  className="w-full px-4 py-3 pr-12 rounded-xl border border-black/15 text-sm text-black placeholder-black/35 bg-[#FAFAFA] focus:bg-white focus:border-[#947AFC] focus:ring-2 focus:ring-[#947AFC]/20 transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 w-10 h-10 inline-flex items-center justify-center rounded-lg text-black/45 hover:text-black cursor-pointer"
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full h-12 flex items-center justify-center gap-2 px-6 rounded-full bg-black hover:bg-black/85 text-white font-medium text-sm disabled:opacity-60 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              {loading ? (
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <>
                  <span>Sign in</span>
                  <ArrowRight size={16} />
                </>
              )}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-black/60">
            Don't have an account?{' '}
            <Link to="/register" className="text-black font-medium underline underline-offset-4 hover:text-[#6D28D9]">
              Start free
            </Link>
          </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;

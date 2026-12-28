import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { Eye, EyeOff, Mic, ArrowRight, AlertCircle } from 'lucide-react';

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
    <div className="min-h-screen bg-[#F8FAFC] flex">
      {/* Left panel — AI Voice Studio Ocean brand */}
      <div className="hidden lg:flex lg:w-[45%] bg-gradient-to-br from-[#020817] via-[#041B3E] to-[#020817] flex-col justify-between p-12 relative overflow-hidden">
        <div className="absolute inset-0 opacity-15 pointer-events-none">
          {Array.from({ length: 6 }).map((_, i) => (
            <div
              key={i}
              className="absolute border border-sky-400 rounded-full"
              style={{
                width: `${(i + 1) * 140}px`,
                height: `${(i + 1) * 140}px`,
                top: '50%',
                left: '50%',
                transform: 'translate(-50%, -50%)',
              }}
            />
          ))}
        </div>

        <div className="relative z-10">
          <Link to="/" className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-md shrink-0">
              <Mic size={20} />
            </div>
            <div>
              <span className="text-white font-bold text-lg tracking-tight block leading-tight font-display">
                AI Voice Interview
              </span>
              <span className="text-cyan-400 font-semibold text-[11px] tracking-wider uppercase">
                Adaptive Voice Platform
              </span>
            </div>
          </Link>
        </div>

        <div className="relative z-10 space-y-6">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-cyan-400/30 bg-cyan-400/10">
            <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse" />
            <span className="text-cyan-300 text-xs font-semibold tracking-wider uppercase">
              Real-Time Voice Probing
            </span>
          </div>
          <h1 className="text-4xl font-bold text-white leading-tight font-display">
            Prepare smarter.
            <br />
            <span className="text-cyan-400">Interview with confidence.</span>
          </h1>
          <p className="text-slate-300 text-sm leading-relaxed max-w-sm">
            AI-driven adaptive mock interviews tailored to your resume, target role, and live technical depth.
          </p>
        </div>

        <div className="relative z-10 flex items-center gap-3 pt-4 border-t border-white/10">
          <div className="w-8 h-8 rounded-lg bg-white/10 text-cyan-400 flex items-center justify-center shrink-0">
            <Mic size={16} />
          </div>
          <div>
            <p className="text-white text-xs font-bold">AI Voice Interview</p>
            <p className="text-slate-400 text-[11px]">Evidence-grounded feedback &amp; resume verification</p>
          </div>
        </div>
      </div>

      {/* Right panel — form */}
      <div className="flex-1 flex flex-col justify-center px-6 sm:px-12 lg:px-16 py-12 bg-white">
        {/* Mobile brand */}
        <div className="lg:hidden mb-8">
          <Link to="/" className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-xs shrink-0">
              <Mic size={18} />
            </div>
            <div>
              <span className="text-slate-900 font-bold text-sm block leading-tight font-display">
                AI Voice Interview
              </span>
              <span className="text-indigo-600 font-semibold text-[10px] tracking-wider uppercase">
                Adaptive Voice Platform
              </span>
            </div>
          </Link>
        </div>

        <div className="max-w-sm w-full mx-auto">
          <div className="mb-8">
            <h2 className="text-3xl font-bold text-slate-900 mb-2 font-display">Welcome back</h2>
            <p className="text-slate-600 text-sm">Sign in to continue your interview practice</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            {error && (
              <div className="flex items-center gap-2.5 px-4 py-3 rounded-xl bg-rose-50 border border-rose-200">
                <AlertCircle size={16} className="text-rose-600 shrink-0" />
                <p className="text-sm text-rose-700">{error}</p>
              </div>
            )}

            <div className="space-y-1.5">
              <label className="text-sm font-semibold text-slate-900">Email address</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                autoComplete="email"
                required
                className="w-full px-4 py-3 rounded-xl border border-slate-200 text-sm text-slate-900 placeholder-slate-400 bg-slate-50/60 focus:bg-white focus:outline-none focus:border-indigo-600 focus:ring-2 focus:ring-indigo-500/15 transition-all"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-sm font-semibold text-slate-900">Password</label>
                <button
                  type="button"
                  onClick={() => alert('Password reset is handled through your account provider.')}
                  className="text-xs text-slate-600 hover:text-indigo-600 font-medium cursor-pointer transition-colors"
                >
                  Forgot password?
                </button>
              </div>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  required
                  className="w-full px-4 py-3 pr-11 rounded-xl border border-slate-200 text-sm text-slate-900 placeholder-slate-400 bg-slate-50/60 focus:bg-white focus:outline-none focus:border-indigo-600 focus:ring-2 focus:ring-indigo-500/15 transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-700 cursor-pointer"
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm disabled:opacity-60 disabled:cursor-not-allowed transition-all shadow-sm hover:shadow-[0_6px_20px_rgba(79,70,229,0.28)] cursor-pointer"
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

          <p className="mt-6 text-center text-sm text-slate-600">
            Don't have an account?{' '}
            <Link to="/register" className="text-indigo-600 font-semibold hover:text-indigo-700 hover:underline">
              Sign up free
            </Link>
          </p>

          <div className="mt-6 pt-5 border-t border-slate-100 text-center">
            <p className="text-xs text-slate-500">
              Sign in with your registered email and password to access your interview studio and saved scorecards.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;

import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { BorderBeam } from '@/components/ui/border-beam';
import LightPillar from '@/components/ui/LightPillar';
import { Eye, EyeOff, Mic, ArrowRight, ArrowLeft, AlertCircle } from 'lucide-react';

const RegisterPage: React.FC = () => {
  const { register, isAuthenticated, user } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  React.useEffect(() => {
    if (isAuthenticated && user) {
      navigate('/home', { replace: true });
    }
  }, [isAuthenticated, user, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !email || !password) {
      setError('Please fill in all fields.');
      return;
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      await register(email, password, name);
      navigate('/home', { replace: true });
    } catch (err: any) {
      let detailMsg = err?.message || 'Registration failed. Please try again.';
      const d = err?.response?.data?.detail;
      if (typeof d === 'string') {
        detailMsg = d;
      } else if (Array.isArray(d) && d.length > 0) {
        detailMsg = d.map((item: any) => item.msg || item.message || JSON.stringify(item)).join(', ');
      }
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
            pillarRotation={-22}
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
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-black/30 to-black/45"
        />

        <div className="relative z-10">
          <Link to="/" className="inline-flex items-center gap-2.5 text-white hover:opacity-90 transition-opacity">
            <span className="w-9 h-9 rounded-lg bg-[#947AFC] text-white flex items-center justify-center shrink-0">
              <Mic size={17} />
            </span>
            <span className="font-semibold text-base tracking-tight">AI Voice Interview</span>
          </Link>
        </div>

        <div className="relative z-10 space-y-6">
          <h1 className="text-4xl font-normal !text-white leading-tight tracking-[-0.02em]">
            Talk through your work.
            <br />
            <span className="text-[#BEB4FF]">Get asked why.</span>
          </h1>
          <ul className="space-y-3">
            {[
              'Upload your resume and pull out project claims',
              'Live voice follow-ups that dig past surface answers',
              'Turn-cited scorecards with a focused study plan',
            ].map((item) => (
              <li key={item} className="flex items-center gap-2.5 text-white/65 text-sm">
                <span className="w-1.5 h-1.5 rounded-full bg-[#947AFC] shrink-0" />
                {item}
              </li>
            ))}
          </ul>
        </div>

        <p className="relative z-10 text-xs text-white/40 pt-4 border-t border-white/10">
          AI Voice Interview · © 2026
        </p>
      </div>

      {/* Right panel */}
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
            <h2 className="text-3xl font-normal tracking-[-0.02em] text-black mb-2">Create account</h2>
            <p className="text-black/60 text-sm">Upload a resume and run your first mock interview</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            {error && (
              <div className="flex items-center gap-2.5 px-4 py-3 rounded-xl bg-rose-50 border border-rose-200">
                <AlertCircle size={16} className="text-rose-600 shrink-0" />
                <p className="text-sm text-rose-700">{error}</p>
              </div>
            )}

            <div className="space-y-1.5">
              <label htmlFor="register-name" className="text-sm font-medium text-black">Full name</label>
              <input
                id="register-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Alex Morgan"
                autoComplete="name"
                required
                className="w-full px-4 py-3 rounded-xl border border-black/15 text-sm text-black placeholder-black/35 bg-[#FAFAFA] focus:bg-white focus:outline-none focus:border-[#947AFC] focus:ring-2 focus:ring-[#947AFC]/20 transition-all"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="register-email" className="text-sm font-medium text-black">Email address</label>
              <input
                id="register-email"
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
              <label htmlFor="register-password" className="text-sm font-medium text-black">Password</label>
              <div className="relative">
                <input
                  id="register-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Min. 8 characters"
                  autoComplete="new-password"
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
                  <span>Start free</span>
                  <ArrowRight size={16} />
                </>
              )}
            </button>

            <p className="text-xs text-black/45 text-center">
              Sign up and start practicing right away.
            </p>
          </form>

          <p className="mt-6 text-center text-sm text-black/60">
            Already have an account?{' '}
            <Link to="/login" className="text-black font-medium underline underline-offset-4 hover:text-[#6D28D9]">
              Sign in
            </Link>
          </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RegisterPage;

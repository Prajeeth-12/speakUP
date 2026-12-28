import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { CandidateLayout } from '@/components/CandidateLayout';
import { InteractiveHoverButton } from '@/components/ui/interactive-hover-button';
import { SpotlightCard } from '@/components/ui/spotlight-card';
import { INTERVIEW_PRESETS, type PresetBrand } from '@/data/interviewPresets';
import { getScorecardHistory, ScorecardHistoryItem } from '@/services/api';
import { Mic, FileText, Loader2, Calendar, BarChart3, ArrowUpRight } from 'lucide-react';

const CompanyLogo: React.FC<{ brand: PresetBrand }> = ({ brand }) => {
  switch (brand) {
    case 'aws':
      return (
        <div className="w-10 h-10 rounded-xl bg-[#232F3E] text-white flex flex-col items-center justify-center shrink-0">
          <span className="text-[11px] font-bold tracking-tight leading-none">aws</span>
          <svg viewBox="0 0 36 10" className="w-6 h-2 mt-0.5" fill="none" aria-hidden="true">
            <path d="M2 2.5C9.5 8 23.5 8.5 32.5 3" stroke="#FF9900" strokeWidth="2.4" strokeLinecap="round" />
            <path d="M29.5 1.5L33.5 2.8L31.5 6.5" stroke="#FF9900" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
      );
    case 'openai':
      return (
        <div className="w-10 h-10 rounded-xl bg-[#0A0A0A] text-white flex items-center justify-center shrink-0">
          <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
            <path d="M12 3.2a4.2 4.2 0 0 1 3.7 2.2 4.2 4.2 0 0 1 4.4 5.9 4.2 4.2 0 0 1-1.9 5.5 4.2 4.2 0 0 1-6.2 3.9 4.2 4.2 0 0 1-5.8-2.2 4.2 4.2 0 0 1-2.3-5.9 4.2 4.2 0 0 1 3.7-6.1A4.2 4.2 0 0 1 12 3.2Z" />
            <circle cx="12" cy="12" r="2.4" />
          </svg>
        </div>
      );
    case 'palantir':
      return (
        <div className="w-10 h-10 rounded-xl bg-[#101113] text-white flex items-center justify-center shrink-0">
          <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <circle cx="12" cy="9" r="4.5" />
            <path d="M5.5 18.5L12 15.2L18.5 18.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
      );
    case 'stripe':
      return (
        <div className="w-10 h-10 rounded-xl bg-[#635BFF] text-white flex items-center justify-center shrink-0">
          <span className="text-lg font-extrabold tracking-tight leading-none">S</span>
        </div>
      );
  }
};

const CandidateHomePage: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [history, setHistory] = useState<ScorecardHistoryItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    let active = true;
    const loadHistory = async () => {
      try {
        const items = await getScorecardHistory(10);
        if (active) setHistory(Array.isArray(items) ? items : []);
      } catch (err) {
        console.error('Failed to load interview history:', err);
        if (active) setHistory([]);
      } finally {
        if (active) setLoading(false);
      }
    };

    loadHistory();
    return () => {
      active = false;
    };
  }, [user]);

  const firstName = user?.name?.split(' ')[0] || 'there';
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

  const latestScore = history.length > 0 ? Math.round(history[0].overall_score ?? 0) : null;
  const avgScore =
    history.length > 0
      ? Math.round(history.reduce((sum, h) => sum + Number(h.overall_score ?? 0), 0) / history.length)
      : null;

  return (
    <CandidateLayout>
      <div className="max-w-5xl mx-auto">
        {/* Top Welcome Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[#EBEBEB]">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-[#0A0A0A] tracking-[-0.5px]">
              {greeting}, <span className="text-[#6D28D9]">{firstName}</span>
            </h1>
            <p className="text-sm text-[#52525B] mt-1">
              Pick a ready-made interview track below or configure a custom voice mock interview.
            </p>
          </div>

          <InteractiveHoverButton
            type="button"
            text="Custom interview"
            variant="violet"
            onClick={() => navigate('/interview')}
            className="px-5 py-2.5 text-xs shrink-0"
          />
        </div>

        {/* Compact Summary Strip (only shown once user has completed interviews) */}
        {history.length > 0 && (
          <div className="mt-6 bg-white rounded-2xl border border-[#EBEBEB] grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-[#EBEBEB]">
            <div className="px-6 py-4">
              <p className="text-[11px] font-semibold text-[#71717A] uppercase tracking-wider">Completed Sessions</p>
              <p className="text-2xl font-bold text-[#0A0A0A] font-mono mt-1">{history.length}</p>
            </div>
            <div className="px-6 py-4">
              <p className="text-[11px] font-semibold text-[#71717A] uppercase tracking-wider">Latest Score</p>
              <p className="text-2xl font-bold text-[#0A0A0A] font-mono mt-1">
                {latestScore !== null ? `${latestScore}%` : '—'}
              </p>
            </div>
            <div className="px-6 py-4">
              <p className="text-[11px] font-semibold text-[#71717A] uppercase tracking-wider">Average Readiness</p>
              <p className="text-2xl font-bold text-[#15803D] font-mono mt-1">
                {avgScore !== null ? `${avgScore}%` : '—'}
              </p>
            </div>
          </div>
        )}

        {/* Ready-made role tracks (clean, minimal, company-branded) */}
        <section className="space-y-3 mt-8">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[#71717A]">
              Quick-start tracks
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {INTERVIEW_PRESETS.map((preset) => (
              <div
                key={preset.id}
                onClick={() => navigate(`/interview?preset=${preset.id}`)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    navigate(`/interview?preset=${preset.id}`);
                  }
                }}
                className="group bg-white rounded-2xl border border-[#EBEBEB] hover:border-[#947AFC]/60 p-4 flex items-center justify-between gap-4 transition-all hover:shadow-[0_6px_20px_-12px_rgba(109,40,217,0.22)] cursor-pointer"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <CompanyLogo brand={preset.brand} />
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-semibold text-[#0A0A0A] truncate">
                        {preset.title}
                      </h3>
                    </div>
                    <p className="text-xs text-[#52525B] truncate mt-0.5">
                      {preset.company} · <span className="font-mono text-[11px]">{preset.duration}m</span> · {preset.summary}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    navigate(`/interview?preset=${preset.id}&autoStart=true`);
                  }}
                  title={`Start ${preset.company} ${preset.title} interview`}
                  className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full bg-[#F4F4F5] group-hover:bg-[#6D28D9] text-[#0A0A0A] group-hover:text-white text-xs font-semibold transition-colors cursor-pointer shrink-0"
                >
                  <span>Start</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </section>

        {/* Recent Interviews & Scorecards (Full Width) */}
        <section className="space-y-4 mt-10">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <BarChart3 className="w-4 h-4 text-[#6D28D9]" />
              <h2 className="text-sm font-semibold text-[#0A0A0A]">Recent Interviews &amp; Scorecards</h2>
              <span className="text-[11px] font-semibold text-[#52525B] bg-[#F4F4F5] px-2.5 py-0.5 rounded-full">
                {history.length}
              </span>
            </div>
            {history.length > 0 && (
              <button
                type="button"
                onClick={() => navigate('/scorecards')}
                className="text-xs font-semibold text-[#6D28D9] hover:underline cursor-pointer"
              >
                View all
              </button>
            )}
          </div>

          <div className="space-y-3">
            {loading ? (
              <div className="p-12 text-center text-[#52525B] bg-white rounded-2xl border border-[#EBEBEB] flex items-center justify-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin text-[#6D28D9]" />
                <span className="text-xs font-medium">Loading interview history…</span>
              </div>
            ) : history.length === 0 ? (
              <SpotlightCard className="px-8 py-12">
                <div className="flex flex-col items-center justify-center text-center">
                  <div className="w-11 h-11 rounded-full bg-[#F3EFFE] flex items-center justify-center text-[#6D28D9] mb-3">
                    <Mic className="w-5 h-5" />
                  </div>
                  <h3 className="text-sm font-semibold text-[#0A0A0A]">No completed interviews yet</h3>
                  <p className="text-xs text-[#52525B] mt-1 max-w-md leading-relaxed">
                    Launch one of the default tracks above or upload your resume first so the interviewer probes your real projects.
                  </p>
                  <button
                    type="button"
                    onClick={() => navigate('/profile')}
                    className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white hover:bg-[#FAFAFA] text-[#0A0A0A] border border-[#EBEBEB] hover:border-[#947AFC]/50 text-xs font-semibold transition-colors cursor-pointer"
                  >
                    <FileText className="w-3.5 h-3.5 text-[#6D28D9]" />
                    <span>Upload resume</span>
                  </button>
                </div>
              </SpotlightCard>
            ) : (
              history.map((item) => {
                const score = Math.round(item.overall_score ?? 0);
                const dateStr = item.date
                  ? new Date(item.date).toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                    })
                  : 'Recent';

                return (
                  <SpotlightCard
                    key={item.session_id}
                    className="p-5"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-2xl bg-[#F3EFFE] text-[#6D28D9] flex flex-col items-center justify-center shrink-0">
                          <span className="text-sm font-bold leading-none font-mono">{score}%</span>
                          <span className="text-[9px] font-semibold uppercase text-[#52525B] mt-0.5">Score</span>
                        </div>
                        <div>
                          <div className="flex items-center gap-2 mb-1 flex-wrap">
                            <h3 className="text-sm font-semibold text-[#0A0A0A] leading-tight">
                              {item.role || 'Technical AI Interview'}
                            </h3>
                            {item.rubric_band && (
                              <span className="text-[11px] font-semibold text-[#6D28D9] bg-[#F3EFFE] px-2.5 py-0.5 rounded-full">
                                {item.rubric_band}
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-[#52525B] flex items-center gap-1.5">
                            <Calendar className="w-3 h-3 text-[#71717A]" />
                            <span>{dateStr}</span>
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => navigate('/scorecards')}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-black hover:bg-[#6D28D9] text-white text-xs font-semibold transition-colors cursor-pointer self-start sm:self-auto"
                      >
                        <span>View scorecard</span>
                      </button>
                    </div>
                  </SpotlightCard>
                );
              })
            )}
          </div>
        </section>
      </div>
    </CandidateLayout>
  );
};

export default CandidateHomePage;

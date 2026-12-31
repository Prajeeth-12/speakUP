import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { CandidateLayout } from '@/components/CandidateLayout';
import { NumberTicker } from '@/components/ui/motion/NumberTicker';
import { BlurFade } from '@/components/ui/motion/BlurFade';
import { BorderBeam } from '@/components/ui/motion/BorderBeam';
import { ScoreTrendChart } from '@/components/ui/motion/ScoreTrendChart';
import { InteractiveHoverButton } from '@/components/ui/interactive-hover-button';
import { SpotlightCard } from '@/components/ui/spotlight-card';
import { INTERVIEW_PRESETS } from '@/data/interviewPresets';
import { CompanyLogo } from '@/components/ui/company-logo';
import { getScorecardHistory, ScorecardHistoryItem } from '@/services/api';
import { Mic, FileText, Loader2, Calendar, BarChart3, ArrowUpRight } from 'lucide-react';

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
        const items = await getScorecardHistory(50);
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
          <BlurFade delay={0.05}>
            <div className="relative mt-6 bg-white rounded-2xl border border-[#EBEBEB] grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-[#EBEBEB] overflow-hidden">
              <BorderBeam duration={9} />
              <div className="px-6 py-4">
                <p className="text-[11px] font-semibold text-[#71717A] uppercase tracking-wider">Completed Sessions</p>
                <p className="text-2xl font-bold text-[#0A0A0A] font-mono mt-1">
                  <NumberTicker value={history.length} />
                </p>
              </div>
              <div className="px-6 py-4">
                <p className="text-[11px] font-semibold text-[#71717A] uppercase tracking-wider">Latest Score</p>
                <p className="text-2xl font-bold text-[#0A0A0A] font-mono mt-1">
                  {latestScore !== null ? <NumberTicker value={latestScore} suffix="%" /> : '—'}
                </p>
              </div>
              <div className="px-6 py-4">
                <p className="text-[11px] font-semibold text-[#71717A] uppercase tracking-wider">Average Readiness</p>
                <p className="text-2xl font-bold text-[#15803D] font-mono mt-1">
                  {avgScore !== null ? <NumberTicker value={avgScore} suffix="%" /> : '—'}
                </p>
              </div>
            </div>
            <ScoreTrendChart items={history} />
          </BlurFade>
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
                className="group relative bg-white rounded-2xl border border-[#EBEBEB] hover:border-[#947AFC]/60 p-4 flex items-center justify-between gap-4 transition-all hover:shadow-[0_6px_20px_-12px_rgba(109,40,217,0.22)]"
              >
                <button
                  type="button"
                  onClick={() => navigate(`/interview?preset=${preset.id}`)}
                  className="flex items-center gap-3.5 min-w-0 flex-1 text-left cursor-pointer after:absolute after:inset-0 after:rounded-2xl"
                >
                  <CompanyLogo brand={preset.brand} />
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-semibold text-[#0A0A0A] truncate">
                        {preset.title}
                      </h3>
                    </div>
                    <p className="text-xs text-[#52525B] line-clamp-2 mt-0.5 leading-snug">
                      {preset.company} · <span className="font-mono text-xs">{preset.duration}m</span> · {preset.summary}
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => navigate(`/interview?preset=${preset.id}&autoStart=true`)}
                  title={`Start ${preset.company} ${preset.title} interview`}
                  className="relative z-10 inline-flex items-center gap-1 px-4 py-2 min-h-[36px] rounded-full bg-[#F4F4F5] group-hover:bg-[#6D28D9] text-[#0A0A0A] group-hover:text-white text-xs font-semibold transition-all active:scale-95 cursor-pointer shrink-0"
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
              <div className="space-y-3" aria-busy="true" aria-label="Loading interview history">
                {[0, 1, 2].map((i) => (
                  <div
                    key={i}
                    className="bg-white rounded-2xl border border-[#EBEBEB] p-5 flex items-center justify-between gap-4 animate-pulse"
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-2xl bg-[#F4F4F5]" />
                      <div className="space-y-2">
                        <div className="h-3.5 w-40 rounded-full bg-[#F4F4F5]" />
                        <div className="h-3 w-24 rounded-full bg-[#F4F4F5]" />
                      </div>
                    </div>
                    <div className="h-8 w-28 rounded-full bg-[#F4F4F5]" />
                  </div>
                ))}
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
              history.slice(0, 10).map((item) => {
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

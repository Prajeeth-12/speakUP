import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { CandidateLayout } from '@/components/CandidateLayout';
import { InteractiveHoverButton } from '@/components/ui/interactive-hover-button';
import { SpotlightCard } from '@/components/ui/spotlight-card';
import { INTERVIEW_PRESETS } from '@/data/interviewPresets';
import { getScorecardHistory, ScorecardHistoryItem } from '@/services/api';
import { Mic, FileText, Loader2, Calendar, BarChart3, Clock, ArrowRight, Sparkles } from 'lucide-react';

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

        {/* Default Ready-Made Interview Tracks (AWS SDE Intern, AI/ML, FDE, Backend) */}
        <section className="space-y-4 mt-8">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#6D28D9]" />
              <h2 className="text-sm font-semibold text-[#0A0A0A]">Default Interview Tracks</h2>
              <span className="text-[11px] font-semibold text-[#6D28D9] bg-[#F3EFFE] px-2.5 py-0.5 rounded-full">
                Pre-calibrated
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {INTERVIEW_PRESETS.map((preset) => (
              <SpotlightCard key={preset.id} className="p-5 flex flex-col justify-between gap-4">
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="text-[15px] font-semibold text-[#0A0A0A] leading-tight">
                        {preset.title}
                      </h3>
                      <p className="text-[11px] text-[#71717A] mt-0.5">{preset.company}</p>
                    </div>
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#FAFAFA] border border-[#EBEBEB] text-[11px] font-medium text-[#52525B] font-mono shrink-0">
                      <Clock className="w-3 h-3 text-[#6D28D9]" />
                      {preset.duration}m · {preset.difficulty}
                    </span>
                  </div>

                  <p className="text-xs text-[#52525B] leading-relaxed">{preset.summary}</p>

                  <div className="flex flex-wrap gap-1.5 pt-0.5">
                    {preset.focusAreas.map((area) => (
                      <span
                        key={area}
                        className="px-2.5 py-0.5 rounded-full bg-[#FAF7FF] border border-[#947AFC]/25 text-[11px] font-medium text-[#6D28D9]"
                      >
                        {area}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-2 border-t border-[#EBEBEB]">
                  <button
                    type="button"
                    onClick={() => navigate(`/interview?preset=${preset.id}&autoStart=true`)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#6D28D9] hover:bg-black text-white text-xs font-semibold transition-colors cursor-pointer"
                  >
                    <Mic className="w-3.5 h-3.5" />
                    <span>Start now</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate(`/interview?preset=${preset.id}`)}
                    className="inline-flex items-center gap-1 px-3.5 py-2 rounded-full bg-white hover:bg-[#F4F4F5] text-[#0A0A0A] border border-[#EBEBEB] text-xs font-semibold transition-colors cursor-pointer"
                  >
                    <span>Customize</span>
                    <ArrowRight className="w-3 h-3 text-[#71717A]" />
                  </button>
                </div>
              </SpotlightCard>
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

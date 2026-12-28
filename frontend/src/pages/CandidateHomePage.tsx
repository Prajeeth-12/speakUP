import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { CandidateLayout } from '@/components/CandidateLayout';
import { InteractiveHoverButton } from '@/components/ui/interactive-hover-button';
import { SpotlightCard } from '@/components/ui/spotlight-card';
import GradientWaves from '@/components/ui/GradientWaves';
import { getScorecardHistory, ScorecardHistoryItem } from '@/services/api';
import { Mic, FileText, Loader2, Calendar, BarChart3 } from 'lucide-react';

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
              Practice live voice interviews grounded in your resume and review past scorecards.
            </p>
          </div>

          {history.length > 0 && (
            <InteractiveHoverButton
              type="button"
              text="Start interview"
              variant="violet"
              onClick={() => navigate('/interview')}
              className="px-5 py-2.5 text-xs shrink-0"
            />
          )}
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

        {/* Recent Interviews & Scorecards (Full Width) */}
        <section className="space-y-4 mt-8">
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
                onClick={() => navigate('/profile?tab=history')}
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
              <div className="relative overflow-hidden rounded-2xl border border-[#1F1F1F] bg-[#0A0A0C] px-8 py-16 flex flex-col items-center justify-center text-center shadow-[0_20px_50px_-24px_rgba(82,39,255,0.35)]">
                <div className="absolute inset-0 opacity-80">
                  <GradientWaves
                    horizonColor="#5227FF"
                    waveColor="#FF9FFC"
                    crestColor="#FFFFFF"
                    speed={0.4}
                    amplitude={2.5}
                    relief={1}
                    lightAngle={120}
                    mouseInteraction
                    swellOnClick
                    lightMode={false}
                    waveScale={0.6}
                    waveRatio={0.9}
                    swell={35}
                    turbulence={20}
                    tilt={64}
                    zoom={1}
                    height={5.5}
                    fogDepth={15}
                    sheen={0}
                    brightness={0.95}
                    opacity={1}
                    grain={0.2}
                    quality="medium"
                    intro
                    parallaxStrength={0.5}
                    mouseStrength={0.6}
                    paused={false}
                  />
                </div>
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/50 via-black/35 to-black/70"
                />
                <div className="relative z-10 flex flex-col items-center">
                  <div className="w-12 h-12 rounded-full bg-white/10 backdrop-blur-md border border-white/15 flex items-center justify-center text-white mb-4">
                    <Mic className="w-5 h-5" />
                  </div>
                  <h3 className="text-lg font-semibold !text-white">No completed interviews yet</h3>
                  <p className="text-xs text-white/75 mt-1.5 max-w-md leading-relaxed">
                    Upload your resume so the interviewer can probe your real projects, or jump straight into a live voice mock interview.
                  </p>
                  <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                    <InteractiveHoverButton
                      type="button"
                      text="Start first interview"
                      variant="light"
                      onClick={() => navigate('/interview')}
                      className="px-5 py-2.5 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => navigate('/profile?tab=resume')}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-white/10 hover:bg-white/20 backdrop-blur-md text-white border border-white/20 text-xs font-semibold transition-colors cursor-pointer"
                    >
                      <FileText className="w-3.5 h-3.5 text-[#FF9FFC]" />
                      <span>Upload resume</span>
                    </button>
                  </div>
                </div>
              </div>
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
                    className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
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
                      onClick={() => navigate('/profile?tab=history')}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-black hover:bg-[#6D28D9] text-white text-xs font-semibold transition-colors cursor-pointer self-start sm:self-auto"
                    >
                      <span>View scorecard</span>
                    </button>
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

import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { CandidateLayout } from '@/components/CandidateLayout';
import { getScorecardHistory, ScorecardHistoryItem } from '@/services/api';
import { Mic, Sparkles, FileText, Loader2, ArrowRight, Settings, Calendar, BarChart3, Award, TrendingUp } from 'lucide-react';

const CandidateHomePage: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [history, setHistory] = useState<ScorecardHistoryItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadHistory = async () => {
      try {
        const items = await getScorecardHistory(10);
        setHistory(Array.isArray(items) ? items : []);
      } catch (err) {
        console.error('Failed to load interview history:', err);
        setHistory([]);
      } finally {
        setLoading(false);
      }
    };

    loadHistory();
  }, []);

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
      {/* Top Welcome Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-200/80">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight font-display">
            {greeting}, <span className="text-indigo-600">{firstName}</span>
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Launch a real-time AI voice mock interview, update your resume claims, or review past scorecards.
          </p>
        </div>

        <button
          onClick={() => navigate('/interview')}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition-all shadow-xs hover:shadow-[0_6px_18px_rgba(79,70,229,0.25)] cursor-pointer shrink-0"
        >
          <Mic className="w-4 h-4" />
          <span>Start AI Interview</span>
        </button>
      </div>

      {/* Overview Stats Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-6">
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-2xs flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
            <BarChart3 className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Completed Sessions</p>
            <p className="text-xl font-bold text-slate-900 font-mono">{history.length}</p>
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-2xs flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-cyan-50 text-cyan-700 flex items-center justify-center shrink-0">
            <Award className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Latest Score</p>
            <p className="text-xl font-bold text-slate-900 font-mono">{latestScore !== null ? `${latestScore}%` : '—'}</p>
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-2xs flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
            <TrendingUp className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Average Readiness</p>
            <p className="text-xl font-bold text-slate-900 font-mono">{avgScore !== null ? `${avgScore}%` : '—'}</p>
          </div>
        </div>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mt-8">
        <section className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <BarChart3 className="w-4 h-4 text-indigo-600" />
              <h2 className="text-sm font-bold text-slate-900 font-display">Recent Interviews &amp; Scorecards</h2>
              <span className="text-[11px] font-bold text-slate-600 bg-slate-100 px-2 py-0.5 rounded-full">
                {history.length}
              </span>
            </div>
            {history.length > 0 && (
              <button
                onClick={() => navigate('/profile?tab=history')}
                className="text-xs font-semibold text-indigo-600 hover:underline cursor-pointer"
              >
                View all
              </button>
            )}
          </div>

          <div className="space-y-3.5">
            {loading ? (
              <div className="p-12 text-center text-slate-500 bg-white rounded-2xl border border-slate-200/80 flex items-center justify-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin text-indigo-600" />
                <span className="text-xs font-medium">Loading interview history…</span>
              </div>
            ) : history.length === 0 ? (
              <div className="bg-white rounded-2xl border border-slate-200/80 p-10 flex flex-col items-center justify-center text-center shadow-2xs min-h-[240px]">
                <div className="w-14 h-14 rounded-2xl bg-indigo-50 flex items-center justify-center text-indigo-600 mb-4">
                  <Mic className="w-6 h-6" />
                </div>
                <h3 className="text-sm font-bold text-slate-900 font-display">No completed interviews yet</h3>
                <p className="text-xs text-slate-500 mt-1.5 max-w-sm leading-relaxed">
                  Configure your target role, upload a resume, and run your first live AI voice mock interview to see scorecards here.
                </p>
                <button
                  onClick={() => navigate('/interview')}
                  className="mt-5 inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition-all cursor-pointer"
                >
                  <Mic className="w-3.5 h-3.5" />
                  <span>Launch First Interview</span>
                </button>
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
                  <div
                    key={item.session_id}
                    className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-2xs hover:shadow-md hover:border-indigo-200/80 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-2xl bg-indigo-50 border border-indigo-100 text-indigo-700 flex flex-col items-center justify-center shrink-0">
                        <span className="text-sm font-bold leading-none font-mono">{score}%</span>
                        <span className="text-[9px] font-semibold uppercase text-slate-500 mt-0.5">Score</span>
                      </div>
                      <div>
                        <div className="flex items-center gap-2 mb-1 flex-wrap">
                          <h3 className="text-sm font-bold text-slate-900 leading-tight">
                            {item.role || 'Technical AI Interview'}
                          </h3>
                          {item.rubric_band && (
                            <span className="text-[10px] font-semibold text-cyan-800 bg-cyan-50 border border-cyan-200/80 px-2 py-0.5 rounded-full">
                              {item.rubric_band}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-500 flex items-center gap-1.5">
                          <Calendar className="w-3 h-3 text-slate-400" />
                          <span>{dateStr}</span>
                        </p>
                      </div>
                    </div>

                    <button
                      onClick={() => navigate('/profile?tab=history')}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 hover:bg-indigo-600 text-white text-xs font-bold transition-colors cursor-pointer self-start sm:self-auto"
                    >
                      <span>View Scorecard</span>
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </section>

        {/* Right Column: Quick Setup */}
        <section className="space-y-4">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-cyan-600" />
            <h2 className="text-sm font-bold text-slate-900 font-display">Quick Setup</h2>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 space-y-3 shadow-2xs">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Custom Voice Interview</h3>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                Pick your role, difficulty, duration, job description, and resume before starting.
              </p>
            </div>
            <button
              onClick={() => navigate('/interview')}
              className="w-full flex items-center justify-between px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition-colors cursor-pointer"
            >
              <span>Configure Interview Session</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => navigate('/profile?tab=resume')}
              className="w-full flex items-center justify-between px-4 py-2.5 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-800 text-xs font-semibold border border-slate-200/80 transition-colors cursor-pointer"
            >
              <span className="flex items-center gap-2">
                <FileText className="w-3.5 h-3.5 text-indigo-600" />
                Upload &amp; Parse Resume
              </span>
              <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
            </button>
            <button
              onClick={() => navigate('/settings')}
              className="w-full flex items-center justify-between px-4 py-2.5 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-800 text-xs font-semibold border border-slate-200/80 transition-colors cursor-pointer"
            >
              <span className="flex items-center gap-2">
                <Settings className="w-3.5 h-3.5 text-cyan-600" />
                Voice &amp; Default Preferences
              </span>
              <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
            </button>
          </div>
        </section>
      </div>
    </CandidateLayout>
  );
};

export default CandidateHomePage;

import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { CandidateLayout } from '@/components/CandidateLayout';
import { getScorecardHistory, ScorecardHistoryItem } from '@/services/api';
import { Mic, Sparkles, FileText, Loader2, ArrowRight, Settings, Calendar, BarChart3 } from 'lucide-react';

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

  return (
    <CandidateLayout>
      {/* Top Welcome Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-gray-100">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 tracking-tight">
            {greeting},{' '}
            <span className="text-[#dc2626] font-black">{firstName}</span>
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            Start a real-time AI voice mock interview, upload your resume for claim verification, or review past scorecards.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={() => navigate('/interview')}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#dc2626] hover:bg-[#b91c1c] text-white text-xs font-bold transition-all shadow-sm hover:shadow-[0_4px_12px_rgba(220,38,38,0.25)] cursor-pointer"
          >
            <Mic className="w-4 h-4" />
            <span>Start AI Interview</span>
          </button>
        </div>
      </div>

      {/* Main 2-Column Grid: Recent Interviews + Quick Setup */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mt-8">
        <section className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <BarChart3 className="w-4 h-4 text-[#dc2626]" />
              <h2 className="text-sm font-bold text-gray-900">Recent Interviews & Scorecards</h2>
              <span className="text-[10px] font-bold text-gray-600 bg-gray-100 px-2 py-0.5 rounded-full">
                {history.length}
              </span>
            </div>
            {history.length > 0 && (
              <button
                onClick={() => navigate('/profile?tab=history')}
                className="text-xs font-semibold text-[#dc2626] hover:underline cursor-pointer"
              >
                View all
              </button>
            )}
          </div>

          <div className="space-y-3.5">
            {loading ? (
              <div className="p-12 text-center text-gray-400 bg-white rounded-2xl border border-gray-100 flex items-center justify-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin text-[#dc2626]" />
                <span className="text-xs">Loading interview history…</span>
              </div>
            ) : history.length === 0 ? (
              <div className="bg-white rounded-2xl border border-gray-100 p-10 flex flex-col items-center justify-center text-center shadow-xs min-h-[240px]">
                <div className="w-14 h-14 rounded-full bg-red-50 flex items-center justify-center text-[#dc2626] mb-3.5">
                  <Mic className="w-6 h-6" />
                </div>
                <h3 className="text-sm font-bold text-gray-800">No completed interviews yet</h3>
                <p className="text-xs text-gray-400 mt-1 max-w-sm leading-relaxed">
                  Configure your target role, upload a resume, and run your first live AI voice mock interview to see detailed scorecards here.
                </p>
                <button
                  onClick={() => navigate('/interview')}
                  className="mt-4 flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#dc2626] hover:bg-[#b91c1c] text-white text-xs font-bold transition-all cursor-pointer"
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
                    className="bg-white rounded-2xl border border-gray-100/90 p-5 shadow-xs hover:shadow-md transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-2xl bg-red-50 border border-red-100 text-[#dc2626] flex flex-col items-center justify-center shrink-0">
                        <span className="text-sm font-black leading-none">{score}%</span>
                        <span className="text-[9px] font-bold uppercase text-gray-400 mt-0.5">Score</span>
                      </div>
                      <div>
                        <div className="flex items-center gap-2 mb-1 flex-wrap">
                          <h3 className="text-sm font-bold text-gray-900 leading-tight">
                            {item.role || 'Technical AI Interview'}
                          </h3>
                          {item.rubric_band && (
                            <span className="text-[10px] font-semibold text-amber-700 bg-amber-50 border border-amber-200/60 px-2 py-0.5 rounded-full">
                              {item.rubric_band}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-gray-500 flex items-center gap-1.5">
                          <Calendar className="w-3 h-3 text-gray-400" />
                          <span>{dateStr}</span>
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => navigate('/profile?tab=history')}
                        className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition-all cursor-pointer"
                      >
                        <span>View Scorecard</span>
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </section>

        {/* Right Column: Quick Actions & Setup */}
        <section className="space-y-4">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#EAB308]" />
            <h2 className="text-sm font-bold text-gray-900">Quick Setup</h2>
          </div>

          <div className="bg-white rounded-2xl border border-gray-100 p-5 space-y-3 shadow-xs">
            <div>
              <h3 className="text-sm font-bold text-gray-900">Custom Voice Interview</h3>
              <p className="text-xs text-gray-500 mt-1">
                Pick your role, difficulty, duration, job description, and resume before starting.
              </p>
            </div>
            <button
              onClick={() => navigate('/interview')}
              className="w-full flex items-center justify-between px-4 py-2.5 rounded-xl bg-gray-900 hover:bg-black text-white text-xs font-bold transition-all cursor-pointer"
            >
              <span>Configure Interview Session</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => navigate('/profile?tab=resume')}
              className="w-full flex items-center justify-between px-4 py-2.5 rounded-xl bg-gray-50 hover:bg-gray-100 text-gray-800 text-xs font-semibold border border-gray-200/80 transition-all cursor-pointer"
            >
              <span className="flex items-center gap-2">
                <FileText className="w-3.5 h-3.5 text-[#dc2626]" />
                Upload & Parse Resume
              </span>
              <ArrowRight className="w-3.5 h-3.5 text-gray-400" />
            </button>
            <button
              onClick={() => navigate('/settings')}
              className="w-full flex items-center justify-between px-4 py-2.5 rounded-xl bg-gray-50 hover:bg-gray-100 text-gray-800 text-xs font-semibold border border-gray-200/80 transition-all cursor-pointer"
            >
              <span className="flex items-center gap-2">
                <Settings className="w-3.5 h-3.5 text-gray-600" />
                Voice & Default Preferences
              </span>
              <ArrowRight className="w-3.5 h-3.5 text-gray-400" />
            </button>
          </div>
        </section>
      </div>
    </CandidateLayout>
  );
};

export default CandidateHomePage;

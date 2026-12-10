import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { CandidateLayout } from '@/components/CandidateLayout';
import { Mic, Sparkles, FileText, Loader2, ArrowRight } from 'lucide-react';

const API =
  (import.meta as any).env?.VITE_API_BASE_URL !== undefined && (import.meta as any).env.VITE_API_BASE_URL !== ""
    ? (import.meta as any).env.VITE_API_BASE_URL
    : typeof window !== "undefined" && (window.location.port === "5173" || window.location.port === "3000")
    ? ""
    : "http://localhost:8000";

interface AssignedInterview {
  id: string;
  drive_id?: string;
  role: string;
  company?: string;
  style: string;
  duration_minutes: number;
  status: 'pending' | 'completed';
  score?: number | null;
}

const CandidateHomePage: React.FC = () => {
  const { user, getToken } = useAuth();
  const navigate = useNavigate();

  const [interviews, setInterviews] = useState<AssignedInterview[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAssignments = async () => {
      try {
        const token = getToken();
        const r = await fetch(`${API}/me/assignments`, {
          headers: { Authorization: token ? `Bearer ${token}` : '' },
        });
        if (r.ok) {
          const data = await r.json();
          const mappedInterviews: AssignedInterview[] = (data.interviews || []).map((i: any) => ({
            id: i.id,
            drive_id: i.drive_id,
            role: i.target_role || i.title || 'Software Engineer',
            company: i.company || 'Campus Placement',
            style: i.interview_style || 'Technical',
            duration_minutes: i.duration_minutes || 30,
            status: i.status || 'pending',
            score: i.overall_score ?? i.score,
          }));
          setInterviews(mappedInterviews);
        }
      } catch (err) {
        console.error('Failed to load candidate assignments:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchAssignments();
  }, [getToken]);

  const firstName = user?.name?.split(' ')[0] || 'candidate';
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  const pendingInterviews = interviews.filter(i => i.status === 'pending').length;

  return (
    <CandidateLayout>
      {/* Top Welcome Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-gray-100">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 tracking-tight">
            {greeting},{' '}
            <span className="text-[#dc2626] font-black">{firstName}</span>
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            {pendingInterviews > 0
              ? `You have ${pendingInterviews} pending placement interview${pendingInterviews > 1 ? 's' : ''} scheduled.`
              : 'All scheduled placement interviews completed. Start a self-practice session or review your scorecards.'}
          </p>
        </div>

        <div>
          <button
            onClick={() => navigate('/interview?autoStart=true&role=Software%20Engineer')}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#dc2626] hover:bg-[#b91c1c] text-white text-xs font-bold transition-all shadow-sm hover:shadow-[0_4px_12px_rgba(220,38,38,0.25)] cursor-pointer"
          >
            <Mic className="w-4 h-4" />
            <span>Practice Voice Interview</span>
          </button>
        </div>
      </div>

      {/* Main 2-Column Grid: Assigned Placement Interviews + Self-Practice Quick Launch */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mt-8">
        <section className="lg:col-span-2 space-y-4">
          <div className="flex items-center gap-2.5">
            <Mic className="w-4 h-4 text-[#dc2626]" />
            <h2 className="text-sm font-bold text-gray-900">Assigned Placement Interviews</h2>
            <span className="text-[10px] font-bold text-[#dc2626] bg-red-50 border border-red-100 px-2 py-0.5 rounded-full">
              {pendingInterviews} pending
            </span>
          </div>

          <div className="space-y-3.5">
            {loading ? (
              <div className="p-12 text-center text-gray-400 bg-white rounded-2xl border border-gray-100 flex items-center justify-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin text-[#dc2626]" />
                <span className="text-xs">Loading interviews…</span>
              </div>
            ) : interviews.length === 0 ? (
              <div className="bg-white rounded-2xl border border-gray-100 p-10 flex flex-col items-center justify-center text-center shadow-xs min-h-[220px]">
                <div className="w-14 h-14 rounded-full bg-gray-100/80 flex items-center justify-center text-gray-400 mb-3.5">
                  <Mic className="w-6 h-6 text-gray-400" />
                </div>
                <h3 className="text-sm font-bold text-gray-800">No placement interviews assigned yet</h3>
                <p className="text-xs text-gray-400 mt-1 max-w-xs leading-relaxed">
                  Drives scheduled by your college placement cell will appear here.
                </p>
              </div>
            ) : (
              interviews.map(interview => (
                <div
                  key={interview.id}
                  className="bg-white rounded-2xl border border-gray-100/90 p-5 shadow-xs hover:shadow-md transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div>
                    <div className="flex items-center gap-2 mb-2 flex-wrap">
                      <span className="text-[10px] font-bold text-[#dc2626] bg-red-50 border border-red-100/60 px-2.5 py-0.5 rounded-full">
                        {interview.company || 'Campus Placement'}
                      </span>
                      <span className="text-[10px] font-semibold text-gray-600 bg-gray-100 px-2.5 py-0.5 rounded-full capitalize">
                        {interview.style}
                      </span>
                      <span className="text-[10px] font-semibold text-amber-700 bg-amber-50 border border-amber-200/60 px-2 py-0.5 rounded-full capitalize">
                        {interview.status}
                      </span>
                    </div>
                    <h3 className="text-base font-bold text-gray-900 leading-tight">{interview.role}</h3>
                    <p className="text-xs text-gray-500 mt-1">{interview.duration_minutes} min • AI Voice Interview</p>
                  </div>

                  <div className="flex items-center gap-2">
                    {interview.status === 'completed' ? (
                      <button
                        onClick={() => navigate('/profile?tab=history')}
                        className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition-all cursor-pointer"
                      >
                        <span>View Scorecard</span>
                      </button>
                    ) : (
                      <button
                        onClick={() =>
                          navigate(
                            `/interview?autoStart=true&role=${encodeURIComponent(interview.role)}&style=${encodeURIComponent(interview.style)}&duration=${interview.duration_minutes}`
                          )
                        }
                        className="flex items-center gap-1.5 px-5 py-2 rounded-xl bg-[#dc2626] hover:bg-[#b91c1c] text-white text-xs font-bold transition-all shadow-xs hover:shadow-sm cursor-pointer"
                      >
                        <Mic className="w-3.5 h-3.5" />
                        <span>Start</span>
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </section>

        {/* Right Column: Quick Self-Practice & Readiness */}
        <section className="space-y-4">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#EAB308]" />
            <h2 className="text-sm font-bold text-gray-900">Self-Practice & Prep</h2>
          </div>

          <div className="bg-white rounded-2xl border border-gray-100 p-5 space-y-4 shadow-xs">
            <div>
              <h3 className="text-sm font-bold text-gray-900">Custom Voice Mock</h3>
              <p className="text-xs text-gray-500 mt-1">
                Configure role, resume, and interviewer style for an untimed or timed practice session.
              </p>
            </div>
            <button
              onClick={() => navigate('/interview')}
              className="w-full flex items-center justify-between px-4 py-2.5 rounded-xl bg-gray-900 hover:bg-black text-white text-xs font-bold transition-all cursor-pointer"
            >
              <span>Configure Practice Session</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => navigate('/profile?tab=resume')}
              className="w-full flex items-center justify-between px-4 py-2.5 rounded-xl bg-gray-50 hover:bg-gray-100 text-gray-800 text-xs font-semibold border border-gray-200/80 transition-all cursor-pointer"
            >
              <span className="flex items-center gap-2">
                <FileText className="w-3.5 h-3.5 text-[#dc2626]" />
                Update Resume & Claims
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

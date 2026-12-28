import React, { useState, useEffect, lazy, Suspense } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { CandidateLayout } from '@/components/CandidateLayout';
import { useAuth } from '@/contexts/AuthContext';
import {
  User,
  FileText,
  History,
  UploadCloud,
  CheckCircle2,
  ArrowLeft,
  Eye,
  Calendar,
  Clock,
  Loader2,
  Mail,
  Sparkles,
  Check,
  Settings,
} from 'lucide-react';
import { api, getScorecardHistory, ScorecardHistoryItem } from '@/services/api';
import { useToast } from '@/hooks/use-toast';
import type { EvaluationData } from '@/components/team_b/ScorecardView';

const ScorecardView = lazy(() =>
  import('@/components/team_b/ScorecardView').then((m) => ({
    default: m.default ?? m.ScorecardView,
  }))
);

type Tab = 'account' | 'resume' | 'history';

// Helper to convert history item to ScorecardView evaluation data
function mapHistoryItemToEvaluationData(item: ScorecardHistoryItem): EvaluationData {
  const dims = (item.dimension_scores || {}) as Record<string, any>;
  const rawScore = Number(item.overall_score ?? 0);
  return {
    overallScore: Math.round(rawScore),
    correctness: Number(dims.correctness ?? dims.technical_depth ?? (rawScore > 0 ? Number((rawScore / 10).toFixed(1)) : 0)),
    complexity: Number(dims.complexity ?? dims.problem_solving ?? 0),
    systemDesign: Number(dims.systemDesign ?? dims.architecture ?? 0),
    communication: Number(dims.communication ?? 0),
    veracity: Number(dims.veracity ?? dims.truthfulness ?? 0),
    summary:
      dims.summary ||
      (rawScore > 0
        ? `Evaluation completed with an overall assessed score of ${rawScore}/100.`
        : 'Assessment finalized with 0 score. No test cases or answers met criteria.'),
    strengths:
      Array.isArray(dims.strengths) && dims.strengths.length > 0
        ? dims.strengths
        : (rawScore > 0 ? ['Completed required examination components.'] : []),
    weaknesses:
      Array.isArray(dims.weaknesses) && dims.weaknesses.length > 0
        ? dims.weaknesses
        : (rawScore === 0 ? ['Did not pass evaluation test cases.'] : []),
    roadmap:
      Array.isArray(dims.roadmap) && dims.roadmap.length > 0
        ? dims.roadmap
        : [],
    sessionDate: item.date ? new Date(item.date).toLocaleDateString() : undefined,
    role: item.role || 'Technical Assessment',
  };
}

const API_BASE =
  (import.meta as any).env?.VITE_API_BASE_URL !== undefined && (import.meta as any).env.VITE_API_BASE_URL !== ''
    ? (import.meta as any).env.VITE_API_BASE_URL
    : typeof window !== 'undefined' && (window.location.port === '5173' || window.location.port === '3000')
    ? ''
    : 'http://localhost:8000';

const ProfilePage: React.FC = () => {
  const { user, getToken } = useAuth();
  const { toast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  // Normalize incoming tab parameter
  const tabParam = searchParams.get('tab');
  const initialTab: Tab =
    tabParam === 'resume'
      ? 'resume'
      : tabParam === 'history' || tabParam === 'scorecard'
      ? 'history'
      : 'account';

  const [tab, setTab] = useState<Tab>(initialTab);
  const [selectedTest, setSelectedTest] = useState<ScorecardHistoryItem | null>(null);

  // Sync tab with URL
  useEffect(() => {
    if (tabParam === 'resume') {
      setTab('resume');
    } else if (tabParam === 'history' || tabParam === 'scorecard') {
      setTab('history');
    } else if (tabParam === 'account') {
      setTab('account');
    }
  }, [tabParam]);

  // Resume state
  const [resumeUploading, setResumeUploading] = useState(false);
  const [resumeLoaded, setResumeLoaded] = useState(false);
  const [resumeFileName, setResumeFileName] = useState('');
  const [resumeSkills, setResumeSkills] = useState<string[]>([]);
  const [resumeProjects, setResumeProjects] = useState<string[]>([]);
  const [resumeClaims, setResumeClaims] = useState<string[]>([]);

  // History state
  const [historyItems, setHistoryItems] = useState<ScorecardHistoryItem[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  const loadSavedResume = async () => {
    if (!user?.id) return;
    try {
      const token = getToken();
      const res = await fetch(`${API_BASE}/resumes/${encodeURIComponent(user.id)}`, {
        headers: { Authorization: token ? `Bearer ${token}` : '' },
      });
      if (res.ok) {
        const data = await res.json();
        setResumeLoaded(true);
        setResumeFileName((prev) => prev || 'Saved Resume Profile');
        setResumeSkills(Array.isArray(data.skills) ? data.skills : []);
        setResumeProjects(Array.isArray(data.projects) ? data.projects : []);
        setResumeClaims(Array.isArray(data.claims) ? data.claims : []);
      } else {
        setResumeLoaded(false);
      }
    } catch {
      setResumeLoaded(false);
    }
  };

  useEffect(() => {
    loadSavedResume();
  }, [user?.id]);

  useEffect(() => {
    if (tab !== 'history') return;
    setHistoryLoading(true);
    getScorecardHistory(50)
      .then((items) => {
        setHistoryItems(Array.isArray(items) ? items : []);
      })
      .catch(() => {
        setHistoryItems([]);
      })
      .finally(() => setHistoryLoading(false));
  }, [tab]);

  const handleTabChange = (newTab: Tab) => {
    setTab(newTab);
    setSelectedTest(null); // Reset single test report view when switching tabs
    setSearchParams({ tab: newTab });
  };

  const handleResumeUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setResumeUploading(true);
    try {
      await api.uploadResumeFile(file);
      setResumeLoaded(true);
      setResumeFileName(file.name);
      await loadSavedResume();
      toast({
        title: 'Resume uploaded successfully',
        description: 'Skills and technical claims calibrated for AI interviews.',
      });
    } catch {
      toast({
        title: 'Upload failed',
        description: 'Could not parse resume file. Please ensure it is a valid PDF or DOCX.',
        variant: 'destructive',
      });
    } finally {
      setResumeUploading(false);
      e.target.value = '';
    }
  };

  const getScoreBand = (score: number) => {
    if (score >= 85) return { label: 'Elite Candidate', color: 'text-emerald-700 bg-emerald-50 border-emerald-200' };
    if (score >= 75) return { label: 'Ready for Placement', color: 'text-amber-700 bg-amber-50 border-amber-200' };
    if (score >= 60) return { label: 'Developing Competence', color: 'text-blue-700 bg-blue-50 border-blue-200' };
    return { label: 'Needs Improvement', color: 'text-rose-700 bg-rose-50 border-rose-200' };
  };

  const tabs: { id: Tab; label: string; icon: React.ReactNode }[] = [
    { id: 'account', label: 'Account', icon: <User size={15} /> },
    { id: 'resume', label: 'Resume', icon: <FileText size={15} /> },
    { id: 'history', label: 'Interview History', icon: <History size={15} /> },
  ];

  const content = (
    <div className="space-y-6">
      {/* Top Profile Header Banner */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-2xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-indigo-600 text-white font-bold text-lg flex items-center justify-center shadow-xs shrink-0">
            {user?.name ? user.name.slice(0, 2).toUpperCase() : 'U'}
          </div>
          <div>
            <h1 className="text-lg font-bold text-slate-900 leading-tight font-display">
              {user?.name || 'User Profile'}
            </h1>
            <p className="text-xs text-slate-600 mt-0.5 flex items-center gap-2">
              <Mail className="w-3.5 h-3.5 text-slate-400" />
              <span>{user?.email || '—'}</span>
            </p>
            <div className="flex items-center gap-2 mt-2">
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                <Check className="w-3 h-3" /> Active Account
              </span>
            </div>
          </div>
        </div>

        <Link
          to="/settings"
          className="flex items-center gap-2 text-xs font-semibold text-slate-700 hover:text-indigo-600 bg-slate-50 px-3.5 py-2 rounded-xl border border-slate-200/80 self-stretch sm:self-auto justify-center transition-colors"
        >
          <Settings className="w-4 h-4 text-indigo-600" />
          <span>Interview Defaults</span>
        </Link>
      </div>

      {/* Primary Tab Switcher */}
      <div className="flex items-center gap-2 border-b border-slate-200/80 pb-3 overflow-x-auto whitespace-nowrap">
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() => handleTabChange(t.id)}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
              tab === t.id
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/80'
            }`}
          >
            {t.icon}
            <span>{t.label}</span>
          </button>
        ))}
      </div>

      {/* ================= ACCOUNT TAB ================= */}
      {tab === 'account' && (
        <div className="space-y-6 max-w-3xl">
          <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-2xs">
            <h2 className="text-sm font-bold text-slate-900 mb-1 flex items-center gap-2 font-display">
              <User className="w-4 h-4 text-indigo-600" />
              <span>Account Information</span>
            </h2>
            <p className="text-xs text-slate-500 mb-5">
              Your registered workspace credentials and interview profile.
            </p>

            <div className="divide-y divide-slate-100 text-xs">
              {[
                { label: 'Full Name', value: user?.name || 'User' },
                { label: 'Email Address', value: user?.email || '—' },
                { label: 'Account ID', value: user?.id || '—' },
                { label: 'Resume Status', value: resumeLoaded ? 'Uploaded & Parsed' : 'Not Uploaded' },
              ].map(({ label, value }) => (
                <div key={label} className="flex flex-col sm:flex-row sm:items-center justify-between py-3.5 gap-1">
                  <span className="text-slate-500 font-medium">{label}</span>
                  <span className="font-bold text-slate-900">{value}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="text-xs font-bold text-slate-900">Customize default voice &amp; interview preferences</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Configure your preferred AI voice, target role, difficulty, and interview style.
              </p>
            </div>
            <Link
              to="/settings"
              className="px-4 py-2 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white transition-colors self-start sm:self-auto"
            >
              Open Settings
            </Link>
          </div>
        </div>
      )}

      {/* ================= RESUME TAB ================= */}
      {tab === 'resume' && (
        <div className="space-y-6 max-w-3xl">
          <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-2xs">
            <h2 className="text-sm font-bold text-slate-900 mb-1 flex items-center gap-2 font-display">
              <FileText className="w-4 h-4 text-indigo-600" />
              <span>Resume &amp; Verifiable Claims</span>
            </h2>
            <p className="text-xs text-slate-500 mb-5 leading-relaxed">
              Upload your latest resume. The Candidate Intelligence engine extracts skills, projects, and verifiable technical claims for adaptive voice probing.
            </p>

            {resumeLoaded ? (
              <div className="space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-xl bg-emerald-50/60 border border-emerald-200/80">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
                      <CheckCircle2 className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-emerald-950">{resumeFileName}</h4>
                      <p className="text-[11px] text-emerald-700 mt-0.5">
                        Parsed &amp; Indexed • Ready for Claim-Grounded Voice Interviews
                      </p>
                    </div>
                  </div>

                  <label className="flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-white text-emerald-800 border border-emerald-200 hover:bg-emerald-50 cursor-pointer transition-all shadow-2xs shrink-0">
                    <UploadCloud className="w-3.5 h-3.5" />
                    <span>{resumeUploading ? 'Uploading...' : 'Replace Resume'}</span>
                    <input
                      type="file"
                      accept=".pdf,.docx,.txt"
                      className="hidden"
                      onChange={handleResumeUpload}
                      disabled={resumeUploading}
                    />
                  </label>
                </div>

                {resumeSkills.length > 0 && (
                  <div className="p-4 rounded-xl bg-slate-50/80 border border-slate-200/70 space-y-2.5">
                    <span className="text-[11px] font-bold text-slate-600 uppercase tracking-wider flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-cyan-600" />
                      Extracted Skills ({resumeSkills.length})
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {resumeSkills.map((skill) => (
                        <span
                          key={skill}
                          className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-white border border-slate-200 text-slate-800"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {(resumeProjects.length > 0 || resumeClaims.length > 0) && (
                  <div className="p-4 rounded-xl bg-slate-50/80 border border-slate-200/70 space-y-2">
                    <span className="text-[11px] font-bold text-slate-600 uppercase tracking-wider block">
                      Extracted Claims &amp; Projects ({resumeClaims.length})
                    </span>
                    <ul className="space-y-1.5 text-xs text-slate-700 list-disc pl-4">
                      {resumeClaims.slice(0, 8).map((claim, idx) => (
                        <li key={idx}>{claim}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            ) : (
              <label className="flex flex-col items-center gap-3 border-2 border-dashed border-slate-300 rounded-2xl p-10 cursor-pointer hover:border-indigo-400 hover:bg-indigo-50/30 transition-all text-center">
                {resumeUploading ? (
                  <Loader2 className="w-8 h-8 text-indigo-600 animate-spin" />
                ) : (
                  <UploadCloud size={36} className="text-indigo-600" />
                )}
                <div>
                  <p className="text-xs font-bold text-slate-800">
                    {resumeUploading ? 'Analyzing and parsing resume…' : 'Click or drop to upload your resume (PDF / DOCX / TXT)'}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-1">Maximum file size: 5MB</p>
                </div>
                <input
                  type="file"
                  accept=".pdf,.docx,.txt"
                  className="hidden"
                  onChange={handleResumeUpload}
                  disabled={resumeUploading}
                />
              </label>
            )}
          </div>
        </div>
      )}

      {/* ================= TEST HISTORY TAB ================= */}
      {tab === 'history' && (
        <div className="space-y-6">
          {selectedTest ? (
            /* Specific Test Report View */
            <div className="space-y-6">
              <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <button
                  onClick={() => setSelectedTest(null)}
                  className="flex items-center gap-2 text-xs font-bold text-slate-700 hover:text-indigo-600 bg-slate-50 hover:bg-indigo-50 border border-slate-200/80 px-3.5 py-2 rounded-xl transition-all cursor-pointer w-fit"
                >
                  <ArrowLeft className="w-4 h-4 text-slate-500" />
                  <span>Back to History</span>
                </button>

                <div className="flex items-center gap-3">
                  <span className="text-xs text-slate-500">Viewing Report for:</span>
                  <span className="text-xs font-bold text-slate-900 bg-slate-50 px-3 py-1 rounded-lg border border-slate-200">
                    {selectedTest.role || 'Technical Evaluation'}
                  </span>
                </div>
              </div>

              {/* Render the full scorecard view for this specific test */}
              <Suspense
                fallback={
                  <div className="bg-white rounded-2xl border border-slate-200/80 p-12 text-center text-xs text-slate-500 flex items-center justify-center gap-2">
                    <Loader2 className="w-5 h-5 animate-spin text-indigo-600" />
                    <span>Loading assessment scorecard report…</span>
                  </div>
                }
              >
                <ScorecardView
                  data={mapHistoryItemToEvaluationData(selectedTest)}
                  sessionId={selectedTest.session_id}
                />
              </Suspense>
            </div>
          ) : (
            /* Test History List View */
            <div className="space-y-4 max-w-4xl">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2 font-display">
                    <History className="w-4 h-4 text-indigo-600" />
                    <span>Past Interviews &amp; Scorecards</span>
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Review your performance scorecards and individualized 4-week study plans.
                  </p>
                </div>
                <div className="text-xs font-semibold text-slate-600 bg-white border border-slate-200 px-3 py-1.5 rounded-xl shadow-2xs w-fit">
                  Total Sessions: <span className="font-bold text-slate-900 font-mono">{historyItems.length}</span>
                </div>
              </div>

              {historyLoading ? (
                <div className="bg-white rounded-2xl border border-slate-200/80 p-12 text-center text-xs text-slate-500 flex items-center justify-center gap-2">
                  <Loader2 className="w-5 h-5 animate-spin text-indigo-600" />
                  <span>Loading past interviews…</span>
                </div>
              ) : historyItems.length === 0 ? (
                <div className="bg-white rounded-2xl border border-slate-200/80 p-12 text-center">
                  <History className="w-10 h-10 text-slate-300 mx-auto mb-3" />
                  <p className="text-sm font-bold text-slate-800">No past evaluations recorded yet</p>
                  <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
                    Complete your first live AI voice interview to view scorecards and turn-grounded feedback here.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {historyItems.map((item, idx) => {
                    const score = Math.round(item.overall_score ?? 0);
                    const band = getScoreBand(score);
                    const dateStr = item.date
                      ? new Date(item.date).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                        })
                      : 'Recent';

                    return (
                      <div
                        key={item.session_id || idx}
                        className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-2xs hover:border-indigo-200 hover:shadow-sm transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                      >
                        <div className="flex items-center gap-4">
                          <div className="w-13 h-13 rounded-2xl bg-indigo-50 text-indigo-700 border border-indigo-100 flex flex-col items-center justify-center shrink-0">
                            <span className="text-base font-bold leading-none font-mono">{score}%</span>
                            <span className="text-[9px] font-bold uppercase tracking-tight text-slate-500 mt-0.5">
                              Score
                            </span>
                          </div>

                          <div className="space-y-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              <h3 className="text-xs font-bold text-slate-900">
                                {item.role || 'Technical Evaluation'}
                              </h3>
                              <span
                                className={`text-[10px] font-bold px-2 py-0.5 rounded-md border ${band.color}`}
                              >
                                {band.label}
                              </span>
                            </div>

                            <div className="flex items-center gap-3 text-[11px] text-slate-500">
                              <span className="flex items-center gap-1">
                                <Calendar className="w-3 h-3 text-slate-400" />
                                {dateStr}
                              </span>
                              <span>•</span>
                              <span className="flex items-center gap-1">
                                <Clock className="w-3 h-3 text-slate-400" />
                                Completed
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 self-end sm:self-auto">
                          <button
                            onClick={() => setSelectedTest(item)}
                            className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-slate-900 text-white hover:bg-indigo-600 transition-colors shadow-2xs cursor-pointer shrink-0"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>View</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );

  return <CandidateLayout>{content}</CandidateLayout>;
};

export default ProfilePage;

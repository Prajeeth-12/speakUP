import React, { useState, useEffect, lazy, Suspense } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { API_BASE_URL } from '@/config/api';
import { CandidateLayout } from '@/components/CandidateLayout';
import { ProgressiveFluxLoader } from '@/components/ui/progressive-flux-loader';
import { FileUpload } from '@/components/ui/file-upload';
import { useAuth } from '@/contexts/AuthContext';
import {
  History,
  UploadCloud,
  CheckCircle2,
  ArrowLeft,
  ArrowRight,
  Eye,
  Calendar,
  Clock,
  Loader2,
  Sparkles,
  FolderGit2,
  MessageSquareText,
  Trash2,
  ClipboardPaste,
} from 'lucide-react';
import { api, getScorecardHistory, ScorecardHistoryItem } from '@/services/api';
import { useToast } from '@/hooks/use-toast';
import type { EvaluationData } from '@/components/team_b/ScorecardView';

const ScorecardView = lazy(() =>
  import('@/components/team_b/ScorecardView').then((m) => ({
    default: m.default ?? m.ScorecardView,
  }))
);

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
        : 'Assessment finalized with 0 score. No answers met criteria.'),
    strengths:
      Array.isArray(dims.strengths) && dims.strengths.length > 0
        ? dims.strengths
        : rawScore > 0
        ? ['Completed required interview components.']
        : [],
    weaknesses:
      Array.isArray(dims.weaknesses) && dims.weaknesses.length > 0
        ? dims.weaknesses
        : rawScore === 0
        ? ['Did not meet evaluation criteria.']
        : [],
    roadmap: Array.isArray(dims.roadmap) && dims.roadmap.length > 0 ? dims.roadmap : [],
    qaEvaluations: Array.isArray(dims.qa_evaluations) ? dims.qa_evaluations : [],
    sessionDate: item.date ? new Date(item.date).toLocaleDateString() : undefined,
    role: item.role || 'Technical Assessment',
  };
}

const API_BASE = API_BASE_URL;

interface ExtractedSkillItem {
  name: string;
  category?: string;
}

interface ExtractedProjectItem {
  id?: string;
  name: string;
  description?: string;
  technologies?: string[];
}

interface ExtractedClaimItem {
  id?: string;
  claim_text: string;
  technologies?: string[];
  metrics?: string[];
  verification_questions?: string[];
  verification_status?: string;
}

const CLAIM_STATUS_STYLE: Record<string, { label: string; cls: string }> = {
  verified: { label: 'Verified', cls: 'bg-[#DCFCE7] text-[#15803D] border-[#15803D]/25' },
  surface_level: { label: 'Surface-level', cls: 'bg-[#FEF3C7] text-[#B45309] border-[#B45309]/25' },
  challenged: { label: 'Challenged', cls: 'bg-[#FEE2E2] text-[#B91C1C] border-[#B91C1C]/25' },
  untested: { label: 'Untested', cls: 'bg-[#F4F4F5] text-[#52525B] border-[#EBEBEB]' },
};

const ProfilePage: React.FC = () => {
  const { user, getToken } = useAuth();
  const { toast } = useToast();
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  // Dedicated view per sidebar route: /scorecards (or ?tab=history/scorecard) vs /profile (Resume)
  const tabParam = searchParams.get('tab');
  const isScorecardsView =
    location.pathname.startsWith('/scorecards') ||
    tabParam === 'history' ||
    tabParam === 'scorecard';

  const [selectedTest, setSelectedTest] = useState<ScorecardHistoryItem | null>(null);

  // Resume state
  const [resumeLoading, setResumeLoading] = useState(false);
  const [resumeUploading, setResumeUploading] = useState(false);
  const [resumeLoaded, setResumeLoaded] = useState(false);
  const [resumeFileName, setResumeFileName] = useState('');
  const [resumeSkills, setResumeSkills] = useState<ExtractedSkillItem[]>([]);
  const [resumeProjects, setResumeProjects] = useState<ExtractedProjectItem[]>([]);
  const [resumeClaims, setResumeClaims] = useState<ExtractedClaimItem[]>([]);
  const [showPasteBox, setShowPasteBox] = useState(false);
  const [pastedText, setPastedText] = useState('');

  // History state
  const [historyItems, setHistoryItems] = useState<ScorecardHistoryItem[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  useEffect(() => {
    setSelectedTest(null);
  }, [isScorecardsView]);

  const applyResumePayload = (data: any, fallbackFileName?: string) => {
    setResumeLoaded(true);
    setResumeFileName((prev) => fallbackFileName || prev || 'Saved Resume');

    const skillItems: ExtractedSkillItem[] =
      Array.isArray(data.skill_items) && data.skill_items.length > 0
        ? data.skill_items
        : Array.isArray(data.skills)
        ? data.skills.map((name: string) => ({ name }))
        : [];

    const projectItems: ExtractedProjectItem[] =
      Array.isArray(data.project_items) && data.project_items.length > 0
        ? data.project_items
        : Array.isArray(data.projects)
        ? data.projects.map((name: string) => ({ name }))
        : [];

    const claimItems: ExtractedClaimItem[] =
      Array.isArray(data.claim_items) && data.claim_items.length > 0
        ? data.claim_items
        : Array.isArray(data.claims)
        ? data.claims.map((claim_text: string) => ({ claim_text, verification_status: 'untested' }))
        : [];

    setResumeSkills(skillItems);
    setResumeProjects(projectItems);
    setResumeClaims(claimItems);
  };

  const loadSavedResume = async () => {
    if (!user?.id) return;
    setResumeLoading(true);
    try {
      const token = getToken();
      const res = await fetch(`${API_BASE}/resumes/${encodeURIComponent(user.id)}`, {
        headers: { Authorization: token ? `Bearer ${token}` : '' },
      });
      if (res.ok) {
        const data = await res.json();
        applyResumePayload(data);
      } else {
        setResumeLoaded(false);
      }
    } catch {
      setResumeLoaded(false);
    } finally {
      setResumeLoading(false);
    }
  };

  useEffect(() => {
    if (!isScorecardsView) {
      loadSavedResume();
    }
  }, [user?.id, isScorecardsView]);

  useEffect(() => {
    if (!isScorecardsView) return;
    setHistoryLoading(true);
    getScorecardHistory(50)
      .then((items) => setHistoryItems(Array.isArray(items) ? items : []))
      .catch(() => setHistoryItems([]))
      .finally(() => setHistoryLoading(false));
  }, [isScorecardsView]);

  const parseAndSaveText = async (resumeText: string, fileName: string) => {
    if (!user?.id) return;
    const token = getToken();
    const res = await fetch(`${API_BASE}/resumes/parse`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: token ? `Bearer ${token}` : '',
      },
      body: JSON.stringify({ user_id: user.id, resume_text: resumeText }),
    });
    if (!res.ok) throw new Error('Failed to parse resume');
    const data = await res.json();
    applyResumePayload(data, fileName);
    setShowPasteBox(false);
    setPastedText('');
    toast({
      title: 'Resume saved',
      description: 'Skills, projects, and interview claims are ready and will auto-attach to interviews.',
    });
  };

  const uploadResumeFile = async (file: File) => {
    setResumeUploading(true);
    try {
      let text = '';
      if (file.type === 'text/plain' || file.name.toLowerCase().endsWith('.txt')) {
        text = await file.text();
      } else {
        const extracted = await api.uploadResumeFile(file);
        text = extracted.resume_text || '';
      }
      if (!text.trim()) throw new Error('No text extracted from file');
      await parseAndSaveText(text, file.name);
    } catch {
      toast({
        title: 'Upload failed',
        description: 'Could not parse resume file. Please ensure it is a valid PDF, DOCX, or TXT.',
        variant: 'destructive',
      });
    } finally {
      setResumeUploading(false);
    }
  };

  const handlePasteSubmit = async () => {
    if (!pastedText.trim()) return;
    setResumeUploading(true);
    try {
      await parseAndSaveText(pastedText.trim(), 'Pasted Resume');
    } catch {
      toast({
        title: 'Could not save resume',
        description: 'Please try again.',
        variant: 'destructive',
      });
    } finally {
      setResumeUploading(false);
    }
  };

  const handleRemoveResume = async () => {
    if (!user?.id) return;
    try {
      const token = getToken();
      await fetch(`${API_BASE}/resumes/${encodeURIComponent(user.id)}`, {
        method: 'DELETE',
        headers: { Authorization: token ? `Bearer ${token}` : '' },
      });
      setResumeLoaded(false);
      setResumeFileName('');
      setResumeSkills([]);
      setResumeProjects([]);
      setResumeClaims([]);
      toast({ title: 'Resume removed' });
    } catch {
      toast({ title: 'Could not remove resume', variant: 'destructive' });
    }
  };

  const handleResumeUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    await uploadResumeFile(file);
    e.target.value = '';
  };

  const getScoreBand = (score: number) => {
    if (score >= 85) return { label: 'Strong Ready', color: 'text-[#15803D] bg-[#DCFCE7] border-[#15803D]/20' };
    if (score >= 75) return { label: 'Ready', color: 'text-[#B45309] bg-[#FEF3C7] border-[#B45309]/20' };
    if (score >= 60) return { label: 'Developing', color: 'text-[#6D28D9] bg-[#F3EFFE] border-[#947AFC]/30' };
    return { label: 'Needs Improvement', color: 'text-[#B91C1C] bg-[#FEE2E2] border-[#B91C1C]/20' };
  };

  return (
    <CandidateLayout>
      {isScorecardsView ? (
        /* ================= DEDICATED SCORECARDS VIEW ================= */
        <div className="max-w-5xl mx-auto space-y-6">
          {selectedTest ? (
            <div className="space-y-6">
              <div className="bg-white rounded-2xl border border-[#EBEBEB] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => setSelectedTest(null)}
                  className="flex items-center gap-2 text-xs font-semibold text-[#0A0A0A] hover:text-[#6D28D9] bg-[#FAFAFA] hover:bg-[#F3EFFE] border border-[#EBEBEB] px-4 py-2 rounded-full transition-colors cursor-pointer w-fit"
                >
                  <ArrowLeft className="w-4 h-4 text-[#52525B]" />
                  <span>Back to Scorecards</span>
                </button>

                <div className="flex items-center gap-3">
                  <span className="text-xs text-[#52525B]">Viewing Report for:</span>
                  <span className="text-xs font-semibold text-[#0A0A0A] bg-[#FAFAFA] px-3 py-1 rounded-full border border-[#EBEBEB]">
                    {selectedTest.role || 'Technical Evaluation'}
                  </span>
                </div>
              </div>

              <Suspense
                fallback={
                  <div className="bg-white rounded-2xl border border-[#EBEBEB] p-12 text-center text-xs text-[#52525B] flex items-center justify-center gap-2">
                    <Loader2 className="w-5 h-5 animate-spin text-[#6D28D9]" />
                    <span>Loading scorecard report…</span>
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
            <>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-6 border-b border-[#EBEBEB]">
                <div>
                  <h1 className="text-2xl font-bold text-[#0A0A0A] tracking-[-0.4px]">Scorecards</h1>
                  <p className="text-sm text-[#52525B] mt-1">
                    Review your past voice interviews, turn-grounded feedback, and study plans.
                  </p>
                </div>
                <div className="text-xs font-semibold text-[#52525B] bg-white border border-[#EBEBEB] px-3.5 py-1.5 rounded-full w-fit">
                  Total Sessions: <span className="font-bold text-[#0A0A0A] font-mono">{historyItems.length}</span>
                </div>
              </div>

              {historyLoading ? (
                <div className="space-y-3" aria-busy="true" aria-label="Loading scorecards">
                  {[0, 1, 2].map((i) => (
                    <div
                      key={i}
                      className="bg-white rounded-2xl border border-[#EBEBEB] p-5 flex items-center justify-between gap-4 animate-pulse"
                    >
                      <div className="flex items-center gap-4">
                        <div className="w-13 h-13 rounded-2xl bg-[#F4F4F5]" />
                        <div className="space-y-2">
                          <div className="h-3.5 w-44 rounded-full bg-[#F4F4F5]" />
                          <div className="h-3 w-28 rounded-full bg-[#F4F4F5]" />
                        </div>
                      </div>
                      <div className="h-9 w-20 rounded-full bg-[#F4F4F5]" />
                    </div>
                  ))}
                </div>
              ) : historyItems.length === 0 ? (
                <div className="bg-white rounded-2xl border border-[#EBEBEB] p-12 text-center">
                  <History className="w-10 h-10 text-[#EBEBEB] mx-auto mb-3" />
                  <p className="text-sm font-semibold text-[#0A0A0A]">No past evaluations recorded yet</p>
                  <p className="text-xs text-[#52525B] mt-1 max-w-md mx-auto">
                    Complete your first live AI voice interview to view scorecards and turn-grounded feedback here.
                  </p>
                  <button
                    type="button"
                    onClick={() => navigate('/interview')}
                    className="mt-5 inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#6D28D9] hover:bg-black text-white text-xs font-semibold transition-colors cursor-pointer"
                  >
                    <span>Start an Interview</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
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
                        className="bg-white rounded-2xl border border-[#EBEBEB] p-5 hover:border-[#947AFC]/50 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                      >
                        <div className="flex items-center gap-4">
                          <div className="w-13 h-13 rounded-2xl bg-[#F3EFFE] text-[#6D28D9] flex flex-col items-center justify-center shrink-0">
                            <span className="text-base font-bold leading-none font-mono">{score}%</span>
                            <span className="text-[9px] font-semibold uppercase tracking-tight text-[#52525B] mt-0.5">
                              Score
                            </span>
                          </div>

                          <div className="space-y-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              <h3 className="text-sm font-semibold text-[#0A0A0A]">
                                {item.role || 'Technical Evaluation'}
                              </h3>
                              <span
                                className={`text-[10px] font-semibold px-2.5 py-0.5 rounded-full border ${band.color}`}
                              >
                                {band.label}
                              </span>
                            </div>

                            <div className="flex items-center gap-3 text-[11px] text-[#52525B]">
                              <span className="flex items-center gap-1">
                                <Calendar className="w-3 h-3 text-[#71717A]" />
                                {dateStr}
                              </span>
                              <span>•</span>
                              <span className="flex items-center gap-1">
                                <Clock className="w-3 h-3 text-[#71717A]" />
                                Completed
                              </span>
                            </div>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => setSelectedTest(item)}
                          className="flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold bg-black text-white hover:bg-[#6D28D9] transition-colors cursor-pointer shrink-0 self-end sm:self-auto"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>View</span>
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </div>
      ) : (
        /* ================= RESUME INTELLIGENCE & CLAIM PREP ================= */
        <div className="max-w-4xl mx-auto space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#EBEBEB]">
            <div>
              <h1 className="text-2xl font-bold text-[#0A0A0A] tracking-[-0.4px]">Resume &amp; Claims</h1>
              <p className="text-sm text-[#52525B] mt-1">
                Upload once—automatically attached to every interview so the AI probes your real projects.
              </p>
            </div>
            {resumeLoaded && (
              <button
                type="button"
                onClick={() => navigate('/interview')}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#6D28D9] hover:bg-black text-white text-xs font-semibold transition-colors cursor-pointer shrink-0 w-fit"
              >
                <span>Practice Resume Deep-Dive</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {resumeLoading ? (
            <div className="bg-white rounded-2xl border border-[#EBEBEB] p-6 space-y-3 animate-pulse">
              <div className="h-4 w-48 rounded-full bg-[#F4F4F5]" />
              <div className="h-3 w-72 rounded-full bg-[#F4F4F5]" />
            </div>
          ) : resumeUploading ? (
            <div className="bg-white rounded-2xl border border-[#EBEBEB] p-8">
              <ProgressiveFluxLoader
                label="Extracting skills, projects & interview claims…"
                sublabel="Preparing targeted follow-up questions from your resume."
              />
            </div>
          ) : resumeLoaded ? (
            <div className="space-y-5">
              {/* Compact Active Resume Bar */}
              <div className="bg-white rounded-2xl border border-[#EBEBEB] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full bg-[#DCFCE7] text-[#15803D] flex items-center justify-center shrink-0">
                    <CheckCircle2 className="w-4.5 h-4.5" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-[#0A0A0A]">{resumeFileName}</p>
                    <p className="text-xs text-[#15803D]">
                      Saved · Auto-attached to all interviews
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold bg-white text-[#0A0A0A] border border-[#EBEBEB] hover:border-[#947AFC]/60 cursor-pointer transition-colors">
                    <UploadCloud className="w-3.5 h-3.5 text-[#6D28D9]" />
                    <span>Replace</span>
                    <input
                      type="file"
                      accept=".pdf,.docx,.txt"
                      className="hidden"
                      onChange={handleResumeUpload}
                      disabled={resumeUploading}
                    />
                  </label>
                  <button
                    type="button"
                    onClick={handleRemoveResume}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold text-[#52525B] hover:text-[#B91C1C] hover:bg-[#FEE2E2]/50 border border-[#EBEBEB] transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Remove</span>
                  </button>
                </div>
              </div>

              {/* 2-Column Extracted Skills & Projects */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="bg-white rounded-2xl border border-[#EBEBEB] p-5 space-y-3">
                  <h2 className="text-xs font-semibold text-[#52525B] uppercase tracking-wider flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-[#6D28D9]" />
                    <span>Skills ({resumeSkills.length})</span>
                  </h2>
                  {resumeSkills.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5">
                      {resumeSkills.map((skill) => (
                        <span
                          key={skill.name}
                          className="px-2.5 py-1 rounded-full text-xs font-medium bg-[#FAFAFA] border border-[#EBEBEB] text-[#18181B]"
                        >
                          {skill.name}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-[#71717A]">No skills detected yet.</p>
                  )}
                </div>

                <div className="bg-white rounded-2xl border border-[#EBEBEB] p-5 space-y-3">
                  <h2 className="text-xs font-semibold text-[#52525B] uppercase tracking-wider flex items-center gap-1.5">
                    <FolderGit2 className="w-3.5 h-3.5 text-[#6D28D9]" />
                    <span>Projects ({resumeProjects.length})</span>
                  </h2>
                  {resumeProjects.length > 0 ? (
                    <ul className="space-y-2.5">
                      {resumeProjects.slice(0, 5).map((proj, idx) => (
                        <li key={proj.id || idx} className="text-xs">
                          <p className="font-semibold text-[#0A0A0A]">{proj.name}</p>
                          {proj.technologies && proj.technologies.length > 0 && (
                            <p className="text-[11px] text-[#71717A] mt-0.5">
                              {proj.technologies.slice(0, 5).join(' · ')}
                            </p>
                          )}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-xs text-[#71717A]">No named projects detected yet.</p>
                  )}
                </div>
              </div>

              {/* Verifiable Claims & Likely Follow-up Questions */}
              <div className="bg-white rounded-2xl border border-[#EBEBEB] p-5 sm:p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-xs font-semibold text-[#52525B] uppercase tracking-wider flex items-center gap-1.5">
                    <MessageSquareText className="w-3.5 h-3.5 text-[#6D28D9]" />
                    <span>Claims the AI Will Probe ({resumeClaims.length})</span>
                  </h2>
                  <span className="text-[11px] text-[#71717A]">Status updates after each interview</span>
                </div>

                {resumeClaims.length > 0 ? (
                  <div className="divide-y divide-[#EBEBEB]">
                    {resumeClaims.slice(0, 6).map((claim, idx) => {
                      const st = CLAIM_STATUS_STYLE[claim.verification_status || 'untested'] || CLAIM_STATUS_STYLE.untested;
                      const questions = claim.verification_questions?.slice(0, 2) || [];
                      return (
                        <div key={claim.id || idx} className="py-3.5 first:pt-0 last:pb-0 space-y-2">
                          <div className="flex items-start justify-between gap-3">
                            <p className="text-sm font-medium text-[#0A0A0A] leading-snug">
                              {claim.claim_text}
                            </p>
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border shrink-0 ${st.cls}`}
                            >
                              {st.label}
                            </span>
                          </div>
                          {questions.length > 0 && (
                            <div className="pl-3 border-l-2 border-[#947AFC]/40 space-y-1">
                              {questions.map((q, qIdx) => (
                                <p key={qIdx} className="text-xs text-[#52525B]">
                                  Likely follow-up: <span className="text-[#18181B]">"{q}"</span>
                                </p>
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-xs text-[#71717A]">
                    No specific technical claims extracted. Add bullet points with concrete technologies or metrics.
                  </p>
                )}
              </div>
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-[#EBEBEB] p-6 space-y-4">
              <FileUpload
                onFileSelect={uploadResumeFile}
                uploading={resumeUploading}
                title="Upload your resume"
                subtitle="PDF, DOCX, or TXT (max 5MB) — saved & auto-attached to interviews"
              />

              <div className="pt-2 border-t border-[#EBEBEB]">
                <button
                  type="button"
                  onClick={() => setShowPasteBox((v) => !v)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#52525B] hover:text-[#6D28D9] transition-colors cursor-pointer"
                >
                  <ClipboardPaste className="w-3.5 h-3.5" />
                  <span>{showPasteBox ? 'Hide paste box' : 'Or paste resume text directly'}</span>
                </button>

                {showPasteBox && (
                  <div className="mt-3 space-y-3">
                    <textarea
                      value={pastedText}
                      onChange={(e) => setPastedText(e.target.value)}
                      rows={6}
                      placeholder="Paste your resume text (skills, projects, impact bullets)..."
                      className="w-full rounded-xl border border-[#EBEBEB] bg-[#FAFAFA] focus:bg-white p-3.5 text-sm text-[#0A0A0A] placeholder:text-[#A1A1AA] focus:outline-none focus:border-[#6D28D9]"
                    />
                    <button
                      type="button"
                      onClick={handlePasteSubmit}
                      disabled={!pastedText.trim() || resumeUploading}
                      className="px-5 py-2.5 rounded-full bg-black hover:bg-[#6D28D9] text-white text-xs font-semibold transition-colors disabled:opacity-40 cursor-pointer"
                    >
                      Analyze &amp; Save Resume
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </CandidateLayout>
  );
};

export default ProfilePage;

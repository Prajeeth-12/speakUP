import React, { useState, useEffect, lazy, Suspense } from 'react';
import { useLocation, useSearchParams } from 'react-router-dom';
import { CandidateLayout } from '@/components/CandidateLayout';
import { ProgressiveFluxLoader } from '@/components/ui/progressive-flux-loader';
import { FileUpload } from '@/components/ui/file-upload';
import { useAuth } from '@/contexts/AuthContext';
import {
  FileText,
  History,
  UploadCloud,
  CheckCircle2,
  ArrowLeft,
  Eye,
  Calendar,
  Clock,
  Loader2,
  Sparkles,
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
  const location = useLocation();
  const [searchParams] = useSearchParams();

  // Dedicated view per sidebar route: /scorecards (or ?tab=history/scorecard) vs /profile (Resume)
  const tabParam = searchParams.get('tab');
  const isScorecardsView =
    location.pathname.startsWith('/scorecards') ||
    tabParam === 'history' ||
    tabParam === 'scorecard';

  const [selectedTest, setSelectedTest] = useState<ScorecardHistoryItem | null>(null);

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

  useEffect(() => {
    setSelectedTest(null);
  }, [isScorecardsView]);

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

  const uploadResumeFile = async (file: File) => {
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
        /* ================= DEDICATED RESUME WORKSPACE ================= */
        <div className="max-w-3xl space-y-6">
          <div className="pb-6 border-b border-[#EBEBEB]">
            <h1 className="text-2xl font-bold text-[#0A0A0A] tracking-[-0.4px]">Resume &amp; Claims</h1>
            <p className="text-sm text-[#52525B] mt-1">
              Upload your latest resume so the AI interviewer can extract skills, projects, and verifiable claims.
            </p>
          </div>

          <div className="bg-white rounded-2xl border border-[#EBEBEB] p-6">
            <h2 className="text-sm font-semibold text-[#0A0A0A] mb-1 flex items-center gap-2">
              <FileText className="w-4 h-4 text-[#6D28D9]" />
              <span>Uploaded Resume</span>
            </h2>
            <p className="text-xs text-[#52525B] mb-5 leading-relaxed">
              Supported formats: PDF, DOCX, or TXT (max 5MB).
            </p>

            {resumeUploading ? (
              <div className="py-6">
                <ProgressiveFluxLoader
                  label="Extracting skills, projects & verifiable claims…"
                  sublabel="Parsing your resume so the AI interviewer can ask targeted follow-up questions."
                />
              </div>
            ) : resumeLoaded ? (
              <div className="space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-2xl bg-[#DCFCE7]/50 border border-[#15803D]/25">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-[#15803D] text-white flex items-center justify-center shrink-0">
                      <CheckCircle2 className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="text-xs font-semibold text-[#0A0A0A]">{resumeFileName}</h4>
                      <p className="text-[11px] text-[#15803D] mt-0.5">
                        Parsed &amp; Indexed • Ready for Claim-Grounded Voice Interviews
                      </p>
                    </div>
                  </div>

                  <label className="flex items-center justify-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold bg-white text-[#0A0A0A] border border-[#EBEBEB] hover:border-[#947AFC]/50 cursor-pointer transition-colors shrink-0">
                    <UploadCloud className="w-3.5 h-3.5 text-[#6D28D9]" />
                    <span>Replace Resume</span>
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
                  <div className="p-4 rounded-2xl bg-[#FAFAFA] border border-[#EBEBEB] space-y-2.5">
                    <span className="text-[11px] font-semibold text-[#52525B] uppercase tracking-wider flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-[#6D28D9]" />
                      Extracted Skills ({resumeSkills.length})
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {resumeSkills.map((skill) => (
                        <span
                          key={skill}
                          className="px-2.5 py-1 rounded-full text-[11px] font-medium bg-white border border-[#EBEBEB] text-[#18181B]"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {(resumeProjects.length > 0 || resumeClaims.length > 0) && (
                  <div className="p-4 rounded-2xl bg-[#FAFAFA] border border-[#EBEBEB] space-y-2">
                    <span className="text-[11px] font-semibold text-[#52525B] uppercase tracking-wider block">
                      Extracted Claims &amp; Projects ({resumeClaims.length})
                    </span>
                    <ul className="space-y-1.5 text-xs text-[#18181B] list-disc pl-4">
                      {resumeClaims.slice(0, 8).map((claim, idx) => (
                        <li key={idx}>{claim}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            ) : (
              <FileUpload
                onFileSelect={uploadResumeFile}
                uploading={resumeUploading}
                title="Upload your resume"
                subtitle="Drag and drop PDF, DOCX, or TXT (max 5MB), or click to browse"
              />
            )}
          </div>
        </div>
      )}
    </CandidateLayout>
  );
};

export default ProfilePage;

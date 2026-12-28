import React, { useState, useRef, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useInterviewSession } from '@/hooks/useInterviewSession';
import Header from '@/components/Header';
import { CandidateLayout } from '@/components/CandidateLayout';
import InterviewSession from '@/components/InterviewSession';
import AgentStageBackground from '@/components/AgentStageBackground';
import PostInterviewReport from '@/components/PostInterviewReport';
import BackendDownNotification from '@/components/BackendDownNotification';

import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { BentoGrid, BentoCard } from '@/components/ui/bento-grid';
import { InteractiveHoverButton } from '@/components/ui/interactive-hover-button';
import { FileUpload } from '@/components/ui/file-upload';
import { CompanyLogo } from '@/components/ui/company-logo';
import {
  BarChart3, Building2, FileText, UploadCloud,
  ArrowLeft, ArrowRight, Target, CheckCircle,
  Clock, MessageSquare,
  ScrollText,
  Code2, Server, Palette, Layers, LineChart, BrainCircuit, CloudCog, Briefcase
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { fetchUserPreferences } from '@/types/preferences';
import { INTERVIEW_PRESETS, getInterviewPresetById, type InterviewPreset } from '@/data/interviewPresets';
import { InterviewStartRequest, api } from '@/services/api';
import { useToast } from "@/hooks/use-toast";

const Index = () => {
  const {
    state,
    messages,
    isLoading,
    results,
    postInterviewState,
    selectedVoice,
    coachFeedbackStates,
    sessionId,
    showSessionWarning,
    sessionTimeRemaining,
    actions
  } = useInterviewSession();

  const { user, getToken } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const autoStartedRef = useRef(false);
  const [isAutoStarting, setIsAutoStarting] = useState(false);

  const [isBackendDown, setIsBackendDown] = useState(false);
  const [showBackendNotification, setShowBackendNotification] = useState(false);
  const [hasCheckedBackend, setHasCheckedBackend] = useState(false);

  const [jobRole, setJobRole] = useState('');
  const [jobDescription, setJobDescription] = useState('');
  const [resumeContent, setResumeContent] = useState('');
  const [resumeFromProfile, setResumeFromProfile] = useState(false);
  const [style, setStyle] = useState<'formal' | 'casual' | 'aggressive' | 'technical'>('formal');
  const [difficulty, setDifficulty] = useState<'easy' | 'medium' | 'hard'>('medium');
  const [interviewDuration, setInterviewDuration] = useState(10);
  const [company, setCompany] = useState('');
  const [activePresetId, setActivePresetId] = useState<string | null>(null);
  const [showCustomForm, setShowCustomForm] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [showRequiredError, setShowRequiredError] = useState(false);

  const configSectionRef = useRef<HTMLDivElement>(null);
  const jobRoleSectionRef = useRef<HTMLDivElement>(null);

  const checkBackendHealth = async () => {
    if (hasCheckedBackend) return;
    try {
      setHasCheckedBackend(true);
      await api.checkHealth();
      setIsBackendDown(false);
    } catch (error) {
      setIsBackendDown(true);
      setShowBackendNotification(true);
    }
  };

  const applyPreset = (preset: InterviewPreset) => {
    setActivePresetId(preset.id);
    setShowCustomForm(false);
    setJobRole(preset.title);
    setCompany(preset.company);
    setStyle(preset.style);
    setDifficulty(preset.difficulty);
    setInterviewDuration(preset.duration);
    setJobDescription(preset.jobDescription);
  };

  useEffect(() => {
    let active = true;
    if (!user?.id) return;
    const token = getToken();
    const apiBase =
      (import.meta as any).env?.VITE_API_BASE_URL !== undefined && (import.meta as any).env.VITE_API_BASE_URL !== ''
        ? (import.meta as any).env.VITE_API_BASE_URL
        : typeof window !== 'undefined' && (window.location.port === '5173' || window.location.port === '3000')
        ? ''
        : 'http://localhost:8000';
    fetch(`${apiBase}/resumes/${encodeURIComponent(user.id)}`, {
      headers: { Authorization: token ? `Bearer ${token}` : '' },
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data?.raw_text) return;
        setResumeContent((prev) => {
          if (prev) return prev;
          setResumeFromProfile(true);
          return data.raw_text;
        });
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [user?.id, getToken]);

  useEffect(() => {
    let active = true;
    if (searchParams.get('preset')) return;
    fetchUserPreferences(getToken()).then((prefs) => {
      if (!active) return;
      if (!searchParams.get('role') && prefs.targetRole) setJobRole((prev) => prev || prefs.targetRole);
      if (!searchParams.get('company') && prefs.company) setCompany((prev) => prev || prefs.company);
      if (!searchParams.get('style') && prefs.interviewStyle) setStyle(prefs.interviewStyle);
      if (prefs.difficulty) setDifficulty(prefs.difficulty);
      if (!searchParams.get('duration') && prefs.duration) setInterviewDuration(prefs.duration);
    });
    return () => {
      active = false;
    };
  }, [getToken, searchParams]);

  useEffect(() => {
    checkBackendHealth();

    const presetParam = searchParams.get('preset');
    const matchedPreset = getInterviewPresetById(presetParam);
    const autoStartParam = searchParams.get('autoStart');
    const roleParam = searchParams.get('role');
    const styleParam = searchParams.get('style');
    const durationParam = searchParams.get('duration');
    const companyParam = searchParams.get('company');

    if (matchedPreset) {
      applyPreset(matchedPreset);
    }
    if (roleParam) setJobRole(roleParam);
    if (styleParam && ['formal', 'casual', 'aggressive', 'technical'].includes(styleParam)) {
      setStyle(styleParam as any);
    }
    if (durationParam) {
      const dur = parseInt(durationParam, 10);
      if (!isNaN(dur) && dur > 0) setInterviewDuration(dur);
    }
    if (companyParam) setCompany(companyParam);

    if (autoStartParam === 'true' && !autoStartedRef.current && state === 'configuring') {
      autoStartedRef.current = true;
      setIsAutoStarting(true);
      const targetRole = matchedPreset?.title || roleParam || 'Software Engineer';
      const targetStyle = matchedPreset?.style || (styleParam as any) || 'formal';
      const targetDifficulty = matchedPreset?.difficulty || 'medium';
      const targetDuration =
        matchedPreset?.duration || (durationParam ? parseInt(durationParam, 10) : 15);
      const targetCompany = matchedPreset?.company || companyParam || undefined;

      const config: InterviewStartRequest = {
        job_role: targetRole,
        job_description: matchedPreset?.jobDescription,
        style: targetStyle,
        difficulty: targetDifficulty,
        interview_duration_minutes: targetDuration,
        company_name: targetCompany,
        use_time_based_interview: true,
      };

      actions.startInterview(config).finally(() => setIsAutoStarting(false));
      return;
    }

    if (roleParam || styleParam || durationParam || matchedPreset) {
      setTimeout(() => configSectionRef.current?.scrollIntoView({ behavior: 'smooth' }), 200);
    }
  }, [searchParams, state]);

  useEffect(() => {
    if (jobRole.trim() && showRequiredError) setShowRequiredError(false);
  }, [jobRole, showRequiredError]);

  const popularRoles = [
    { title: 'Software Engineer', icon: Code2 },
    { title: 'Backend Developer', icon: Server },
    { title: 'Frontend Developer', icon: Palette },
    { title: 'Full Stack Developer', icon: Layers },
    { title: 'Data Scientist', icon: LineChart },
    { title: 'ML Engineer', icon: BrainCircuit },
    { title: 'DevOps Engineer', icon: CloudCog },
    { title: 'Product Manager', icon: Briefcase },
  ];

  const interviewStyles = [
    { value: 'formal', label: 'Professional', description: 'Traditional corporate interview style', color: 'blue' },
    { value: 'casual', label: 'Conversational', description: 'Relaxed and friendly approach', color: 'green' },
    { value: 'technical', label: 'Technical Deep-dive', description: 'Focus on technical skills and problem-solving', color: 'purple' },
    { value: 'aggressive', label: 'Challenging', description: 'High-pressure scenario simulation', color: 'red' },
  ];

  const difficultyLevels = [
    { value: 'easy', label: 'Beginner', description: 'Basic questions, gentle pace', bars: 1, color: 'green' },
    { value: 'medium', label: 'Intermediate', description: 'Standard interview complexity', bars: 2, color: 'orange' },
    { value: 'hard', label: 'Advanced', description: 'Complex scenarios and follow-ups', bars: 3, color: 'red' },
  ];

  const processResumeFile = async (file: File) => {
    const validTypes = [
      'text/plain',
      'application/pdf',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    ];
    if (!validTypes.includes(file.type)) {
      toast({ title: 'Unsupported File Type', description: 'Please upload a .txt, .pdf, or .docx file.', variant: 'destructive' });
      return;
    }

    if (file.type === 'text/plain') {
      const reader = new FileReader();
      reader.onload = (event) => {
        if (event.target?.result) {
          setResumeContent(event.target.result as string);
          toast({ title: 'Success', description: 'Resume content loaded successfully.' });
        }
      };
      reader.readAsText(file);
    } else {
      setIsUploading(true);
      try {
        const response = await api.uploadResumeFile(file);
        if (response.resume_text) {
          setResumeContent(response.resume_text);
          toast({ title: 'Resume Processed', description: `${response.filename} content extracted successfully.` });
        }
      } catch (error) {
        const errorMsg = error instanceof Error ? error.message : 'Failed to upload resume.';
        toast({ title: 'Upload Error', description: errorMsg, variant: 'destructive' });
      } finally {
        setIsUploading(false);
      }
    }
  };

  const handleStartInterview = () => {
    if (!jobRole.trim()) {
      setShowRequiredError(true);
      setTimeout(() => jobRoleSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 100);
      toast({ title: 'Required Field Missing', description: 'Please enter a job role to start your interview practice.', variant: 'destructive' });
      setTimeout(() => setShowRequiredError(false), 5000);
      return;
    }

    const config: InterviewStartRequest = {
      job_role: jobRole,
      job_description: jobDescription || undefined,
      resume_content: resumeContent || undefined,
      style,
      difficulty,
      company_name: company || undefined,
      interview_duration_minutes: interviewDuration,
      use_time_based_interview: true,
    };

    actions.startInterview(config);
  };

  const activePreset = getInterviewPresetById(activePresetId);

  // ── Focused Preset Briefing View (when a default track is selected) ──
  const renderPresetBriefing = (preset: InterviewPreset) => {
    const rubricLines = preset.jobDescription
      .split('\n')
      .map((l) => l.trim())
      .filter((l) => /^\d+\./.test(l));

    return (
      <div className="max-w-3xl mx-auto space-y-6">
        <div>
          <button
            type="button"
            onClick={() => navigate('/home')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 -ml-3 rounded-full text-xs font-semibold text-[#52525B] hover:text-[#0A0A0A] hover:bg-[#F4F4F5] transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Home</span>
          </button>
        </div>

        <div className="pb-6 border-b border-[#EBEBEB] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-4">
            <CompanyLogo brand={preset.brand} className="mt-1" />
            <div>
              <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                <span className="px-2.5 py-0.5 rounded-full bg-[#F3EFFE] text-[#6D28D9] text-[11px] font-semibold">
                  {preset.company}
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-[#FAFAFA] border border-[#EBEBEB] text-[#52525B] text-[11px] font-mono">
                  {preset.duration} min · {preset.difficulty} · {preset.style}
                </span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold text-[#0A0A0A] tracking-[-0.5px]">
                {preset.title}
              </h1>
              <p className="text-sm text-[#52525B] mt-1">{preset.summary}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowCustomForm(true)}
            className="text-xs font-semibold text-[#52525B] hover:text-[#6D28D9] underline underline-offset-4 cursor-pointer self-start sm:self-center shrink-0"
          >
            Customize settings
          </button>
        </div>

        {/* Preset Switcher Pills */}
        <div className="flex flex-wrap items-center gap-2">
          {INTERVIEW_PRESETS.map((p) => {
            const selected = p.id === preset.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => applyPreset(p)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
                  selected
                    ? 'bg-[#6D28D9] text-white border-[#6D28D9]'
                    : 'bg-white text-[#18181B] border-[#EBEBEB] hover:border-[#947AFC]/60 hover:bg-[#FAF7FF]'
                }`}
              >
                {p.shortLabel}
              </button>
            );
          })}
        </div>

        {/* Focus Tags & Evaluation Areas */}
        <div className="bg-white rounded-2xl border border-[#EBEBEB] p-6 space-y-5">
          <div className="space-y-2.5">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#71717A]">
              Focus areas
            </span>
            <div className="flex flex-wrap gap-2">
              {preset.focusAreas.map((area) => (
                <span
                  key={area}
                  className="px-3 py-1 rounded-full bg-[#FAF7FF] border border-[#947AFC]/30 text-xs font-semibold text-[#6D28D9]"
                >
                  {area}
                </span>
              ))}
            </div>
          </div>

          {rubricLines.length > 0 && (
            <div className="space-y-2.5 pt-4 border-t border-[#EBEBEB]">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#71717A]">
                What this round probes
              </span>
              <ul className="space-y-2 text-xs text-[#52525B] leading-relaxed">
                {rubricLines.map((line, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#6D28D9] mt-1.5 shrink-0" />
                    <span>{line.replace(/^\d+\.\s*/, '')}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* Optional Resume Attachment */}
        <div className="bg-white rounded-2xl border border-[#EBEBEB] p-6 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-[#0A0A0A]">Attach Resume (Optional)</span>
            <span className="text-[11px] text-[#71717A]">Probes your real projects</span>
          </div>
          {resumeContent ? (
            <div className="flex items-center justify-between gap-3 rounded-2xl border border-[#15803D]/30 bg-[#DCFCE7]/30 px-4 py-3">
              <div className="flex items-center gap-2.5">
                <CheckCircle className="w-5 h-5 text-[#15803D] shrink-0" />
                <span className="text-xs font-semibold text-[#0A0A0A]">
                  {resumeFromProfile
                    ? 'Saved profile resume auto-attached · Ready for claim probing'
                    : 'Resume attached and ready for claim probing'}
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setResumeContent('');
                  setResumeFromProfile(false);
                }}
                className="text-xs font-semibold text-[#6D28D9] hover:underline cursor-pointer"
              >
                Replace
              </button>
            </div>
          ) : (
            <FileUpload
              onFileSelect={processResumeFile}
              uploading={isUploading}
              title="Drop your resume here"
              subtitle="PDF, DOCX, or TXT — optional"
              className="p-5 sm:p-6"
            />
          )}
        </div>

        {/* Single Launch Action */}
        <div className="flex items-center justify-center pt-2 pb-6">
          {isLoading ? (
            <button
              type="button"
              disabled
              className="inline-flex items-center justify-center gap-2 text-sm py-3.5 px-10 rounded-full bg-[#6D28D9] text-white font-semibold opacity-60 cursor-not-allowed"
            >
              <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              <span>Initializing Voice Session...</span>
            </button>
          ) : (
            <InteractiveHoverButton
              type="button"
              text={`Start ${preset.company} Interview`}
              variant="violet"
              onClick={handleStartInterview}
              className="py-3.5 px-10 text-sm"
            />
          )}
        </div>
      </div>
    );
  };

  // ── Config Form ──
  const renderConfigurationForm = () => (
    <div ref={configSectionRef} id="config-section" className="relative">
      <div className="max-w-5xl mx-auto">
        <div className="mb-4">
          <button
            type="button"
            onClick={() => {
              if (activePreset && showCustomForm) {
                setShowCustomForm(false);
              } else {
                navigate('/home');
              }
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 -ml-3 rounded-full text-xs font-semibold text-[#52525B] hover:text-[#0A0A0A] hover:bg-[#F4F4F5] transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>
              {activePreset && showCustomForm
                ? `Back to ${activePreset.company} briefing`
                : 'Back to Home'}
            </span>
          </button>
        </div>

        {/* Clean Page Header */}
        <div className="pb-6 mb-6 border-b border-[#EBEBEB] space-y-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-[#0A0A0A] tracking-[-0.5px]">
              Configure Your Mock Interview
            </h1>
            <p className="text-[#52525B] text-sm mt-1">
              Load a pre-calibrated role preset below or customize your own target role, style, difficulty, and resume.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#71717A] mr-1">
              Presets:
            </span>
            {INTERVIEW_PRESETS.map((preset) => {
              const selected = activePresetId === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => applyPreset(preset)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
                    selected
                      ? 'bg-[#6D28D9] text-white border-[#6D28D9]'
                      : 'bg-white text-[#18181B] border-[#EBEBEB] hover:border-[#947AFC]/60 hover:bg-[#FAF7FF]'
                  }`}
                >
                  {preset.shortLabel}
                </button>
              );
            })}
          </div>
        </div>

        {/* Bento Grid */}
        <BentoGrid className="mb-6">
          {/* Job Role */}
          <BentoCard
            ref={jobRoleSectionRef}
            className={`lg:col-span-8 flex flex-col justify-between ${
              showRequiredError ? 'border-rose-400 ring-2 ring-rose-500/15' : ''
            }`}
          >
            <div>
              <div className="flex items-center gap-3 mb-5">
                <div className={`w-9 h-9 rounded-full flex items-center justify-center text-white ${showRequiredError ? 'bg-rose-600' : 'bg-[#161618] text-[#947AFC]'}`}>
                  <Target className="w-4 h-4" />
                </div>
                <div className="flex-1">
                  <h3 className={`text-base font-semibold ${showRequiredError ? 'text-rose-700' : 'text-[#0A0A0A]'}`}>
                    Target Role
                  </h3>
                  <p className="text-[#52525B] text-xs">What role are you practicing for?</p>
                </div>
                <span className="px-2.5 py-0.5 rounded-full font-semibold text-xs bg-[#F3EFFE] text-[#6D28D9]">
                  Required
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mb-4">
                {popularRoles.map((role) => {
                  const RoleIcon = role.icon;
                  const selected = jobRole === role.title;
                  return (
                    <button
                      key={role.title}
                      type="button"
                      onClick={() => setJobRole(role.title)}
                      className={`relative px-3.5 py-2.5 rounded-xl border text-left transition-all duration-200 flex items-center justify-between gap-2 cursor-pointer ${
                        selected
                          ? 'border-[#6D28D9] bg-[#F3EFFE] text-[#0A0A0A] font-semibold'
                          : 'border-[#EBEBEB] bg-white hover:border-[#947AFC]/50 hover:bg-[#FAFAFA] text-[#18181B]'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                            selected ? 'bg-[#6D28D9] text-white' : 'bg-[#F4F4F5] text-[#52525B]'
                          }`}
                        >
                          <RoleIcon className="w-3.5 h-3.5" />
                        </span>
                        <span className="text-[13px] font-medium whitespace-nowrap">{role.title}</span>
                      </div>
                      {selected && <CheckCircle className="w-4 h-4 text-[#6D28D9] shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>

            <Input
              placeholder="Or enter custom role (e.g., Cloud Architect, AI Systems Engineer)..."
              value={jobRole}
              onChange={(e) => setJobRole(e.target.value)}
              className={`bg-[#FAFAFA] text-[#0A0A0A] placeholder-[#71717A] border rounded-xl px-4 py-3 text-sm focus:bg-white focus:border-[#947AFC] ${
                showRequiredError && !jobRole.trim() ? 'border-rose-400' : 'border-[#EBEBEB]'
              }`}
            />
          </BentoCard>

            {/* Right column */}
            <div className="lg:col-span-4 space-y-6 flex flex-col justify-between">
              {/* Company */}
              <BentoCard>
                <div className="flex items-center gap-2.5 mb-3">
                  <div className="w-8 h-8 rounded-full bg-[#F3EFFE] text-[#6D28D9] flex items-center justify-center">
                    <Building2 className="w-4 h-4" />
                  </div>
                  <h3 className="text-sm font-semibold text-[#0A0A0A]">Target Company</h3>
                  <span className="ml-auto px-2.5 py-0.5 rounded-full font-medium text-[10px] bg-[#F4F4F5] text-[#52525B]">
                    Optional
                  </span>
                </div>
                <Input
                  placeholder="e.g. Stripe, Google, Amazon..."
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                  className="bg-[#FAFAFA] border-[#EBEBEB] text-[#0A0A0A] placeholder-[#71717A] rounded-xl focus:bg-white focus:border-[#947AFC] text-xs"
                />
              </BentoCard>

              {/* Duration */}
              <BentoCard>
                <div className="flex items-center gap-2.5 mb-3">
                  <div className="w-8 h-8 rounded-full bg-[#F3EFFE] text-[#6D28D9] flex items-center justify-center">
                    <Clock className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-[#0A0A0A]">Interview Duration</h3>
                    <p className="text-xs font-semibold text-[#6D28D9] font-mono">{interviewDuration} minutes</p>
                  </div>
                </div>
                <div className="space-y-2 pt-2">
                  <input
                    type="range"
                    min="5"
                    max="30"
                    value={interviewDuration}
                    onChange={(e) => setInterviewDuration(parseInt(e.target.value, 10))}
                    className="w-full h-2 bg-[#EBEBEB] rounded-lg appearance-none cursor-pointer accent-[#6D28D9]"
                  />
                  <div className="flex justify-between text-[11px] text-[#52525B] font-medium">
                    <span>5m • Quick</span>
                    <span>15m • Standard</span>
                    <span>30m • Deep</span>
                  </div>
                </div>
              </BentoCard>
            </div>
          </BentoGrid>

          {/* Style + Difficulty */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
            {/* Interview Style */}
            <div className="bg-white border border-[#EBEBEB] rounded-2xl p-6 hover:border-[#947AFC]/40 transition-colors">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-8 h-8 rounded-full bg-[#F3EFFE] text-[#6D28D9] flex items-center justify-center">
                  <MessageSquare className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm sm:text-base font-semibold text-[#0A0A0A]">Interview Style</h3>
                  <p className="text-[#52525B] text-xs">Choose the interviewer persona</p>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {interviewStyles.map((s) => (
                  <button
                    key={s.value}
                    type="button"
                    onClick={() => setStyle(s.value as any)}
                    className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                      style === s.value
                        ? 'border-[#6D28D9] bg-[#F3EFFE] text-[#0A0A0A] font-semibold'
                        : 'border-[#EBEBEB] bg-white hover:border-[#947AFC]/50 hover:bg-[#FAFAFA] text-[#18181B]'
                    }`}
                  >
                    <div className="text-xs font-semibold mb-0.5">{s.label}</div>
                    <div className="text-[11px] text-[#52525B] leading-relaxed font-normal">{s.description}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* Difficulty */}
            <div className="bg-white border border-[#EBEBEB] rounded-2xl p-6 hover:border-[#947AFC]/40 transition-colors">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-8 h-8 rounded-full bg-[#F3EFFE] text-[#6D28D9] flex items-center justify-center">
                  <BarChart3 className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm sm:text-base font-semibold text-[#0A0A0A]">Difficulty Level</h3>
                  <p className="text-[#52525B] text-xs">Adjust starting complexity and probing depth</p>
                </div>
              </div>
              <div className="space-y-2.5">
                {difficultyLevels.map((level) => (
                  <button
                    key={level.value}
                    type="button"
                    onClick={() => setDifficulty(level.value as any)}
                    className={`w-full p-3.5 rounded-xl border text-left transition-all flex items-center justify-between cursor-pointer ${
                      difficulty === level.value
                        ? 'border-[#6D28D9] bg-[#F3EFFE] text-[#0A0A0A] font-semibold'
                        : 'border-[#EBEBEB] bg-white hover:border-[#947AFC]/50 hover:bg-[#FAFAFA] text-[#18181B]'
                    }`}
                  >
                    <div>
                      <div className="text-xs font-semibold">{level.label}</div>
                      <div className="text-[11px] text-[#52525B] mt-0.5 font-normal">{level.description}</div>
                    </div>
                    <div className="flex space-x-1">
                      {[...Array(3)].map((_, i) => (
                        <div
                          key={i}
                          className={`w-1.5 h-4 rounded-full ${
                            i < level.bars
                              ? difficulty === level.value
                                ? 'bg-[#6D28D9]'
                                : 'bg-[#947AFC]'
                              : 'bg-[#EBEBEB]'
                          }`}
                        />
                      ))}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Job Description + Resume Upload */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
            <div className="bg-white border border-[#EBEBEB] rounded-2xl p-6 hover:border-[#947AFC]/40 transition-colors">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-8 h-8 rounded-full bg-[#F3EFFE] text-[#6D28D9] flex items-center justify-center">
                  <ScrollText className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm sm:text-base font-semibold text-[#0A0A0A]">Job Description</h3>
                  <p className="text-[#52525B] text-xs">Optional: paste target role requirements for gap probing</p>
                </div>
              </div>
              <Textarea
                placeholder="Paste the job description or key requirements here to focus interview questions..."
                value={jobDescription}
                onChange={(e) => setJobDescription(e.target.value)}
                rows={6}
                className="w-full bg-[#FAFAFA] border-[#EBEBEB] text-[#0A0A0A] placeholder-[#71717A] rounded-xl focus:bg-white focus:border-[#947AFC] text-xs leading-relaxed"
              />
            </div>

            {/* Resume Upload */}
            <div className="bg-white border border-[#EBEBEB] rounded-2xl p-6 hover:border-[#947AFC]/40 transition-colors flex flex-col">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-8 h-8 rounded-full bg-[#F3EFFE] text-[#6D28D9] flex items-center justify-center">
                  <FileText className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm sm:text-base font-semibold text-[#0A0A0A]">Resume Upload</h3>
                  <p className="text-[#52525B] text-xs">Attach resume for dynamic claim verification</p>
                </div>
                <span className="ml-auto px-2.5 py-0.5 rounded-full font-medium text-[10px] bg-[#F4F4F5] text-[#52525B]">
                  Optional
                </span>
              </div>

              {resumeContent ? (
                <div className="flex-1 flex flex-col items-center justify-center border-2 border-dashed border-[#15803D]/40 bg-[#DCFCE7]/30 rounded-2xl p-5 text-center space-y-2">
                  <CheckCircle className="w-8 h-8 text-[#15803D] mx-auto" />
                  <p className="text-[#0A0A0A] font-semibold text-xs">Resume extracted successfully!</p>
                  <p className="text-[#52525B] text-[11px]">
                    AI agent will probe claims based on your projects and stack.
                  </p>
                  <button
                    type="button"
                    onClick={() => setResumeContent('')}
                    className="text-[#6D28D9] hover:text-black text-xs font-semibold underline cursor-pointer"
                  >
                    Upload a different resume
                  </button>
                </div>
              ) : (
                <FileUpload
                  onFileSelect={processResumeFile}
                  uploading={isUploading}
                  title="Attach your resume"
                  subtitle="Drag & drop PDF, DOCX, or TXT for dynamic claim probing"
                  className="flex-1 p-5 sm:p-6"
                />
              )}
            </div>
          </div>

          {/* Launch Button */}
          <div className="text-center pt-4 pb-6">
            {isLoading ? (
              <button
                type="button"
                disabled
                className="inline-flex items-center justify-center gap-2 text-sm py-3.5 px-10 rounded-full bg-[#6D28D9] text-white font-semibold opacity-60 cursor-not-allowed"
              >
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                <span>Initializing Voice Session...</span>
              </button>
            ) : (
              <InteractiveHoverButton
                type="button"
                text="Start AI Voice Interview"
                variant="violet"
                onClick={handleStartInterview}
                className="py-3.5 px-10 text-sm"
              />
            )}
            {!jobRole.trim() && (
              <p className="mt-2.5 text-xs text-rose-600 font-medium">
                * Please select or enter a target role above to begin.
              </p>
            )}
          </div>
      </div>
    </div>
  );

  if (state === 'configuring' && !isAutoStarting) {
    return (
      <CandidateLayout>
        {activePreset && !showCustomForm
          ? renderPresetBriefing(activePreset)
          : renderConfigurationForm()}
        <BackendDownNotification isOpen={showBackendNotification} onClose={() => setShowBackendNotification(false)} />
      </CandidateLayout>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#0A0A0A] relative overflow-hidden font-sans">
      {state !== 'interviewing' && state !== 'post_interview' && (
        <Header showReset={state === 'completed'} onReset={actions.resetInterview} />
      )}

      <main className="flex-1 flex flex-col">
        {isAutoStarting && (
          <div className="flex-1 flex flex-col items-center justify-center min-h-[60vh] text-center p-6">
            <AgentStageBackground
              mode="thinking"
              showBadge
              className="w-56 h-60 rounded-3xl mb-5 shadow-[0_20px_50px_rgba(2,6,23,0.25)] border border-white/10"
            />
            <h2 className="text-xl font-bold text-[#0A0A0A] mb-2">Preparing Voice Interview Session</h2>
            <p className="text-sm text-[#52525B] max-w-md">
              Initializing AI interviewer audio session &amp; loading interview context...
            </p>
          </div>
        )}

        {state === 'interviewing' && (
          <InterviewSession
            interviewDurationMinutes={interviewDuration}
            messages={messages}
            isLoading={isLoading}
            onSendMessage={actions.sendMessage}
            onEndInterview={actions.endInterview}
            onVoiceSelect={actions.setSelectedVoice}
            coachFeedbackStates={coachFeedbackStates}
            sessionId={sessionId}
            showSessionWarning={showSessionWarning}
            sessionTimeRemaining={sessionTimeRemaining}
            onExtendSession={actions.extendSession}
            onSessionTimeout={actions.handleSessionTimeout}
          />
        )}

        {state === 'post_interview' && postInterviewState && (
          <PostInterviewReport
            perTurnFeedback={postInterviewState.perTurnFeedback}
            finalSummary={postInterviewState.finalSummary}
            resources={postInterviewState.resources}
            onStartNewInterview={actions.resetInterview}
            onGoHome={actions.resetInterview}
          />
        )}
      </main>

      <BackendDownNotification isOpen={showBackendNotification} onClose={() => setShowBackendNotification(false)} />

      <style dangerouslySetInnerHTML={{
        __html: `
          .scrollbar-hide { -ms-overflow-style: none; scrollbar-width: none; }
          .scrollbar-hide::-webkit-scrollbar { display: none; }
          @keyframes gentle-shake {
            0%, 100% { transform: translateX(0); }
            25% { transform: translateX(-5px); }
            75% { transform: translateX(5px); }
          }
          .animate-gentle-shake { animation: gentle-shake 0.5s ease-in-out; }
        `
      }} />
    </div>
  );
};

export default Index;

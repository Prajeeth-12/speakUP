import React, { useState, useRef, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useInterviewSession } from '@/hooks/useInterviewSession';
import Header from '@/components/Header';
import InterviewSession from '@/components/InterviewSession';
import AgentStageBackground from '@/components/AgentStageBackground';
import PostInterviewReport from '@/components/PostInterviewReport';
import BackendDownNotification from '@/components/BackendDownNotification';

import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
  Sparkles, BarChart3, Building2, FileText, UploadCloud,
  Settings, ArrowRight, Target, CheckCircle,
  Clock, MessageSquare,
  Mic, ScrollText,
  Code2, Server, Palette, Layers, LineChart, BrainCircuit, CloudCog, Briefcase
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { fetchUserPreferences } from '@/types/preferences';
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

  const { getToken } = useAuth();
  const { toast } = useToast();
  const [searchParams] = useSearchParams();

  const autoStartedRef = useRef(false);
  const [isAutoStarting, setIsAutoStarting] = useState(false);

  const [isBackendDown, setIsBackendDown] = useState(false);
  const [showBackendNotification, setShowBackendNotification] = useState(false);
  const [hasCheckedBackend, setHasCheckedBackend] = useState(false);

  const [jobRole, setJobRole] = useState('');
  const [jobDescription, setJobDescription] = useState('');
  const [resumeContent, setResumeContent] = useState('');
  const [style, setStyle] = useState<'formal' | 'casual' | 'aggressive' | 'technical'>('formal');
  const [difficulty, setDifficulty] = useState<'easy' | 'medium' | 'hard'>('medium');
  const [interviewDuration, setInterviewDuration] = useState(10);
  const [company, setCompany] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [showRequiredError, setShowRequiredError] = useState(false);

  const heroRef = useRef<HTMLDivElement>(null);
  const configSectionRef = useRef<HTMLDivElement>(null);
  const jobRoleSectionRef = useRef<HTMLDivElement>(null);
  const featuresSectionRef = useRef<HTMLDivElement>(null);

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

  useEffect(() => {
    let active = true;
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

    const autoStartParam = searchParams.get('autoStart');
    const roleParam = searchParams.get('role');
    const styleParam = searchParams.get('style');
    const durationParam = searchParams.get('duration');
    const companyParam = searchParams.get('company');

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
      const targetRole = roleParam || 'Software Engineer';
      const targetStyle = (styleParam as any) || 'formal';
      const targetDuration = durationParam ? parseInt(durationParam, 10) : 15;

      const config: InterviewStartRequest = {
        job_role: targetRole,
        style: targetStyle,
        difficulty: 'medium',
        interview_duration_minutes: targetDuration,
        company_name: companyParam || undefined,
        use_time_based_interview: true,
      };

      actions.startInterview(config).finally(() => setIsAutoStarting(false));
      return;
    }

    if (roleParam || styleParam || durationParam) {
      setTimeout(() => configSectionRef.current?.scrollIntoView({ behavior: 'smooth' }), 200);
    }
  }, [searchParams, state]);

  useEffect(() => {
    if (jobRole.trim() && showRequiredError) setShowRequiredError(false);
  }, [jobRole, showRequiredError]);

  const scrollToConfig = () => configSectionRef.current?.scrollIntoView({ behavior: 'smooth' });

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

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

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
    e.target.value = '';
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

  // ── Hero ──
  const renderHeroSection = () => (
    <section
      id="hero-section"
      ref={heroRef}
      className="relative text-center pt-12 pb-12 sm:pt-14 sm:pb-14 px-4 sm:px-10 bg-gradient-to-b from-slate-50 via-indigo-50/35 to-white border-b border-slate-200/80"
    >
      <div className="container mx-auto max-w-4xl relative z-10">
        <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-indigo-50 border border-indigo-200/80 text-xs font-semibold text-indigo-700 mb-4">
          <Sparkles className="w-3.5 h-3.5 text-cyan-600" />
          <span>AI Voice Interview · Setup Studio</span>
        </div>

        <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-slate-900 leading-[1.16] mb-3 tracking-tight font-display">
          AI Voice Interview Practice
        </h1>

        <p className="text-sm sm:text-base text-slate-600 max-w-2xl mx-auto mb-6 leading-relaxed">
          Live conversational mock interview with adaptive technical depth, resume claim probing, and evidence-grounded feedback.
        </p>

        <div className="flex items-center justify-center gap-3">
          <button
            onClick={scrollToConfig}
            className="btn-theme-primary text-sm sm:text-base font-bold px-6 py-2.5 cursor-pointer"
          >
            Configure &amp; Launch
          </button>
        </div>
      </div>
    </section>
  );

  // ── Config Form ──
  const renderConfigurationForm = () => (
    <div ref={configSectionRef} id="config-section" className="py-12 sm:py-16 bg-[#F8FAFC] relative overflow-hidden">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="max-w-6xl mx-auto">

          {/* Section Header */}
          <div className="text-center mb-10 sm:mb-12">
            <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-white border border-slate-200 shadow-2xs mb-3">
              <Settings className="w-3.5 h-3.5 text-indigo-600" />
              <span className="text-xs font-bold text-slate-700 tracking-wider uppercase">
                Interview Configuration
              </span>
            </div>
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-slate-900 mb-2 tracking-tight font-display">
              Configure Your Mock Interview
            </h2>
            <p className="text-slate-600 text-xs sm:text-sm lg:text-base max-w-2xl mx-auto leading-relaxed">
              Customize target role, difficulty, interviewer style, job description, and resume before starting your voice session.
            </p>
          </div>

          {/* Bento Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-6">
            {/* Job Role */}
            <div
              ref={jobRoleSectionRef}
              className={`lg:col-span-8 bg-white border rounded-2xl p-6 lg:p-7 shadow-2xs transition-all duration-300 flex flex-col justify-between ${
                showRequiredError ? 'border-rose-400 ring-2 ring-rose-500/15' : 'border-slate-200/80 hover:border-indigo-200'
              }`}
            >
              <div>
                <div className="flex items-center gap-3 mb-5">
                  <div className={`p-2.5 rounded-xl text-white ${showRequiredError ? 'bg-rose-600' : 'bg-indigo-600'}`}>
                    <Target className="w-5 h-5 text-white" />
                  </div>
                  <div className="flex-1">
                    <h3 className={`text-lg font-bold font-display ${showRequiredError ? 'text-rose-700' : 'text-slate-900'}`}>
                      Target Role
                    </h3>
                    <p className="text-slate-500 text-xs">What role are you practicing for?</p>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full font-semibold text-xs bg-indigo-50 text-indigo-700 border border-indigo-200/80">
                    Required
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 mb-4">
                  {popularRoles.map((role) => {
                    const RoleIcon = role.icon;
                    const selected = jobRole === role.title;
                    return (
                      <button
                        key={role.title}
                        type="button"
                        onClick={() => setJobRole(role.title)}
                        className={`relative p-3 rounded-xl border text-left transition-all duration-200 flex items-center justify-between gap-2 cursor-pointer ${
                          selected
                            ? 'border-indigo-600 bg-indigo-50/75 text-indigo-950 font-bold ring-1 ring-indigo-600/20'
                            : 'border-slate-200 bg-white hover:border-indigo-300 hover:bg-slate-50 text-slate-800'
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                              selected ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            <RoleIcon className="w-3.5 h-3.5" />
                          </span>
                          <span className="text-xs font-semibold truncate">{role.title}</span>
                        </div>
                        {selected && <CheckCircle className="w-3.5 h-3.5 text-indigo-600 shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              <Input
                placeholder="Or enter custom role (e.g., Cloud Architect, AI Systems Engineer)..."
                value={jobRole}
                onChange={(e) => setJobRole(e.target.value)}
                className={`bg-slate-50/60 text-slate-900 placeholder-slate-400 border rounded-xl px-4 py-3 text-sm focus:bg-white focus:border-indigo-600 ${
                  showRequiredError && !jobRole.trim() ? 'border-rose-400' : 'border-slate-200'
                }`}
              />
            </div>

            {/* Right column */}
            <div className="lg:col-span-4 space-y-6 flex flex-col justify-between">
              {/* Company */}
              <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-2xs hover:border-indigo-200 transition-all">
                <div className="flex items-center gap-2.5 mb-3">
                  <div className="p-2 rounded-xl bg-indigo-50 text-indigo-600">
                    <Building2 className="w-4 h-4" />
                  </div>
                  <h3 className="text-sm font-bold text-slate-900 font-display">Target Company</h3>
                  <span className="ml-auto px-2 py-0.5 rounded-full font-medium text-[10px] bg-slate-100 text-slate-600">
                    Optional
                  </span>
                </div>
                <Input
                  placeholder="e.g. Stripe, Google, Amazon..."
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                  className="bg-slate-50/60 border-slate-200 text-slate-900 rounded-xl focus:bg-white focus:border-indigo-600 text-xs"
                />
              </div>

              {/* Duration */}
              <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-2xs hover:border-indigo-200 transition-all">
                <div className="flex items-center gap-2.5 mb-3">
                  <div className="p-2 rounded-xl bg-cyan-50 text-cyan-700">
                    <Clock className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 font-display">Interview Duration</h3>
                    <p className="text-xs font-bold text-indigo-600 font-mono">{interviewDuration} minutes</p>
                  </div>
                </div>
                <div className="space-y-2 pt-2">
                  <input
                    type="range"
                    min="5"
                    max="30"
                    value={interviewDuration}
                    onChange={(e) => setInterviewDuration(parseInt(e.target.value, 10))}
                    className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-indigo-600"
                  />
                  <div className="flex justify-between text-[11px] text-slate-500 font-medium">
                    <span>5m • Quick</span>
                    <span>15m • Standard</span>
                    <span>30m • Deep</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Style + Difficulty */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
            {/* Interview Style */}
            <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-2xs hover:border-indigo-200 transition-all">
              <div className="flex items-center gap-3 mb-4">
                <div className="p-2 rounded-xl bg-indigo-50 text-indigo-600">
                  <MessageSquare className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm sm:text-base font-bold text-slate-900 font-display">Interview Style</h3>
                  <p className="text-slate-500 text-xs">Choose the interviewer persona</p>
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
                        ? 'border-indigo-600 bg-indigo-50/75 text-indigo-950 font-bold ring-1 ring-indigo-600/20'
                        : 'border-slate-200 bg-white hover:border-indigo-300 hover:bg-slate-50 text-slate-800'
                    }`}
                  >
                    <div className="text-xs font-bold mb-0.5">{s.label}</div>
                    <div className="text-[11px] text-slate-500 leading-relaxed font-normal">{s.description}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* Difficulty */}
            <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-2xs hover:border-indigo-200 transition-all">
              <div className="flex items-center gap-3 mb-4">
                <div className="p-2 rounded-xl bg-cyan-50 text-cyan-700">
                  <BarChart3 className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm sm:text-base font-bold text-slate-900 font-display">Difficulty Level</h3>
                  <p className="text-slate-500 text-xs">Adjust starting complexity and probing depth</p>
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
                        ? 'border-indigo-600 bg-indigo-50/75 text-indigo-950 font-bold ring-1 ring-indigo-600/20'
                        : 'border-slate-200 bg-white hover:border-indigo-300 hover:bg-slate-50 text-slate-800'
                    }`}
                  >
                    <div>
                      <div className="text-xs font-bold">{level.label}</div>
                      <div className="text-[11px] text-slate-500 mt-0.5 font-normal">{level.description}</div>
                    </div>
                    <div className="flex space-x-1">
                      {[...Array(3)].map((_, i) => (
                        <div
                          key={i}
                          className={`w-1.5 h-4 rounded-full ${
                            i < level.bars
                              ? difficulty === level.value
                                ? 'bg-indigo-600'
                                : 'bg-cyan-600'
                              : 'bg-slate-200'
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
            <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-2xs hover:border-indigo-200 transition-all">
              <div className="flex items-center gap-3 mb-4">
                <div className="p-2 rounded-xl bg-indigo-50 text-indigo-600">
                  <ScrollText className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm sm:text-base font-bold text-slate-900 font-display">Job Description</h3>
                  <p className="text-slate-500 text-xs">Optional: paste target role requirements for gap probing</p>
                </div>
              </div>
              <Textarea
                placeholder="Paste the job description or key requirements here to focus interview questions..."
                value={jobDescription}
                onChange={(e) => setJobDescription(e.target.value)}
                rows={6}
                className="w-full bg-slate-50/60 border-slate-200 text-slate-900 placeholder-slate-400 rounded-xl focus:bg-white focus:border-indigo-600 text-xs leading-relaxed"
              />
            </div>

            {/* Resume Upload */}
            <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-2xs hover:border-indigo-200 transition-all flex flex-col">
              <div className="flex items-center gap-3 mb-4">
                <div className="p-2 rounded-xl bg-cyan-50 text-cyan-700">
                  <FileText className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm sm:text-base font-bold text-slate-900 font-display">Resume Upload</h3>
                  <p className="text-slate-500 text-xs">Attach resume for dynamic claim verification</p>
                </div>
                <span className="ml-auto px-2 py-0.5 rounded-full font-medium text-[10px] bg-slate-100 text-slate-600">
                  Optional
                </span>
              </div>

              <div
                className={`flex-1 flex flex-col items-center justify-center border-2 border-dashed rounded-2xl p-5 text-center transition-all ${
                  resumeContent
                    ? 'border-emerald-400 bg-emerald-50/40'
                    : 'border-slate-300 bg-slate-50/60 hover:border-indigo-300 hover:bg-indigo-50/25'
                }`}
              >
                {resumeContent ? (
                  <div className="space-y-2">
                    <CheckCircle className="w-8 h-8 text-emerald-600 mx-auto" />
                    <p className="text-emerald-900 font-bold text-xs">Resume extracted successfully!</p>
                    <p className="text-slate-600 text-[11px]">
                      AI agent will probe claims based on your projects and stack.
                    </p>
                    <button
                      type="button"
                      onClick={() => setResumeContent('')}
                      className="text-indigo-600 hover:text-indigo-700 text-xs font-semibold underline cursor-pointer"
                    >
                      Upload a different resume
                    </button>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    <UploadCloud className="w-8 h-8 text-indigo-600 mx-auto" />
                    <div>
                      <p className="text-slate-900 font-semibold text-xs">Drag &amp; drop resume or click to browse</p>
                      <p className="text-slate-500 text-[11px] mt-0.5">Supports PDF, DOCX, and TXT files</p>
                    </div>
                    <input
                      type="file"
                      accept=".txt,.pdf,.docx"
                      onChange={handleFileUpload}
                      className="hidden"
                      id="resume-upload"
                      disabled={isUploading}
                    />
                    <label
                      htmlFor="resume-upload"
                      className="inline-flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs py-2 px-4 rounded-xl cursor-pointer shadow-xs transition-colors"
                    >
                      {isUploading ? (
                        <>
                          <div className="w-3 h-3 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                          <span>Processing...</span>
                        </>
                      ) : (
                        <>
                          <UploadCloud className="w-3.5 h-3.5" />
                          <span>Choose File</span>
                        </>
                      )}
                    </label>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Launch Button */}
          <div className="text-center pt-2">
            <button
              onClick={handleStartInterview}
              disabled={isLoading}
              className={`btn-theme-primary text-sm sm:text-base py-3.5 px-10 rounded-xl shadow-md transition-all duration-200 font-bold cursor-pointer ${
                isLoading ? 'opacity-60 cursor-not-allowed' : ''
              }`}
            >
              <div className="flex items-center justify-center space-x-2">
                {isLoading ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    <span>Initializing Voice Session...</span>
                  </>
                ) : (
                  <>
                    <span>Start AI Voice Interview</span>
                    <ArrowRight className="w-4 h-4 ml-1" />
                  </>
                )}
              </div>
            </button>
            {!jobRole.trim() && (
              <p className="mt-2.5 text-xs text-rose-600 font-medium">
                * Please select or enter a target role above to begin.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );

  // ── Footer ──
  const renderFooter = () => {
    if (state !== 'configuring') return null;
    return (
      <footer className="w-full mt-auto bg-slate-950 text-slate-400 border-t border-slate-800/80 py-6 px-6 text-center text-xs">
        <p className="font-semibold text-slate-200 mb-1">
          AI Voice Interview · Adaptive Mock Interview &amp; Claim Verification
        </p>
        <span>&copy; 2026 AI Voice Interview Platform. All rights reserved.</span>
      </footer>
    );
  };

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#111827] relative overflow-hidden font-sans">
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
            <h2 className="text-xl font-bold text-slate-900 mb-2 font-display">Preparing Voice Interview Session</h2>
            <p className="text-sm text-slate-600 max-w-md">
              Initializing AI interviewer audio session &amp; loading interview context...
            </p>
          </div>
        )}

        {state === 'configuring' && !isAutoStarting && (
          <>
            {renderHeroSection()}
            {renderConfigurationForm()}
            {renderFooter()}
          </>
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

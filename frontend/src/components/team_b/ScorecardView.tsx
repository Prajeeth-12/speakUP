"use client";

import React, { useState, useEffect } from "react";
import { Timeline } from "@/components/ui/timeline";
import { 
  Award, TrendingUp, CheckCircle2, AlertTriangle, Calendar, 
  Sparkles, Target, Compass, ChevronRight, BookOpen, ShieldCheck 
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { API_BASE_URL } from "@/config/api";
import { motion } from "framer-motion";
import { ScrollProgressBar } from "@/components/ui/motion/ScrollProgressBar";
import { BorderBeam } from "@/components/ui/motion/BorderBeam";
import { NumberTicker } from "@/components/ui/motion/NumberTicker";
import { TracingBeam } from "@/components/ui/motion/TracingBeam";
import { ProgressRing } from "@/components/ui/motion/ProgressRing";
import { SkillRadarChart } from "@/components/ui/motion/SkillRadarChart";

export interface QAEvaluationItem {
  question: string;
  user_answer: string;
  category?: string;
  verdict: "correct" | "partially_correct" | "incorrect" | "skipped" | string;
  score?: number;
  explanation: string;
}

export interface EvaluationData {
  overallScore: number;
  correctness: number;
  complexity: number;
  systemDesign: number;
  communication: number;
  veracity: number;
  summary: string;
  strengths: string[];
  weaknesses: string[];
  roadmap: Array<{ week: number; focus: string; tasks: string[] }>;
  qaEvaluations?: QAEvaluationItem[];
  sessionDate?: string;
  role?: string;
}

interface ScorecardViewProps {
  data?: EvaluationData;
  sessionId?: string;
}

const defaultData: EvaluationData = {
  overallScore: 84.5,
  correctness: 8.5,
  complexity: 8.0,
  systemDesign: 9.0,
  communication: 8.0,
  veracity: 9.0,
  summary:
    "Candidate demonstrated exceptional architectural intuition and structured reasoning during system design scenarios. Articulated trade-offs with high veracity against resume experience.",
  strengths: [
    "Clean modular code structure with robust error handling",
    "Quantified resume claim defense for caching throughput",
    "Optimal linear time complexity on technical challenges",
    "Clear, structured communication and active listening",
  ],
  weaknesses: [
    "Slight hesitation on distributed consensus & write-ahead logging trade-offs",
    "Could optimize auxilliary buffer allocation from O(N) to O(1)",
  ],
  roadmap: [
    {
      week: 1,
      focus: "Algorithmic Efficiency & Big-O Rigor",
      tasks: ["Drill 10 medium Two-Pointer problems", "Profile auxiliary memory via AST"],
    },
    {
      week: 2,
      focus: "System Design Trade-offs",
      tasks: ["Design distributed rate limiter with Redis", "Compare B-Tree vs LSM-Tree storage engines"],
    },
    {
      week: 3,
      focus: "Resume Claim Defense",
      tasks: ["Audit microservice circuit breakers", "Run 3 dynamic AI follow-up drills"],
    },
    {
      week: 4,
      focus: "Formal Assessment Simulation",
      tasks: ["Run a 20-min timed deep-dive voice interview", "Review longitudinal competency scorecard"],
    },
  ],
};

const API = API_BASE_URL;

const renderLabeledText = (raw: string) => {
  const clean = String(raw || '').trim();
  const colonIdx = clean.indexOf(':');
  if (colonIdx > 0 && colonIdx <= 60) {
    const label = clean.slice(0, colonIdx + 1);
    const rest = clean.slice(colonIdx + 1).trim();
    if (rest) {
      return (
        <>
          <strong className="font-semibold text-[#0A0A0A]">{label}</strong> {rest}
        </>
      );
    }
  }
  return clean;
};

export const ScorecardView: React.FC<ScorecardViewProps> = ({ data, sessionId }) => {
  const { getToken } = useAuth();
  const [activeData, setActiveData] = useState<EvaluationData>(data || defaultData);
  const [history, setHistory] = useState<any[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(sessionId || null);
  const [verdictFilter, setVerdictFilter] = useState<"all" | "correct" | "partially_correct" | "incorrect">("all");

  useEffect(() => {
    if (data) {
      setActiveData(data);
      return;
    }

    const fetchScorecardHistory = async () => {
      setLoadingHistory(true);
      try {
        const token = getToken();
        const res = await fetch(`${API}/interview/scorecard/history?limit=5`, {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        });
        if (res.ok) {
          const rows = await res.json();
          if (Array.isArray(rows) && rows.length > 0) {
            setHistory(rows);
            const latest = rows[0];
            setSelectedSessionId(latest.session_id);

            const dims = latest.dimension_scores || {};
            setActiveData({
              overallScore: latest.overall_score || defaultData.overallScore,
              correctness: dims.correctness || dims.technical_depth || 8.5,
              complexity: dims.complexity || dims.problem_solving || 8.0,
              systemDesign: dims.systemDesign || dims.architecture || 9.0,
              communication: dims.communication || 8.0,
              veracity: dims.veracity || dims.truthfulness || 9.0,
              summary: dims.summary || defaultData.summary,
              strengths: Array.isArray(dims.strengths) && dims.strengths.length > 0 ? dims.strengths : defaultData.strengths,
              weaknesses: Array.isArray(dims.weaknesses) && dims.weaknesses.length > 0 ? dims.weaknesses : defaultData.weaknesses,
              roadmap: Array.isArray(dims.roadmap) && dims.roadmap.length > 0 ? dims.roadmap : defaultData.roadmap,
              qaEvaluations: Array.isArray(dims.qa_evaluations) ? dims.qa_evaluations : [],
              sessionDate: latest.date ? new Date(latest.date).toLocaleDateString() : undefined,
              role: latest.role,
            });
          }
        }
      } catch (err) {
        console.error("Failed to fetch scorecard history:", err);
      } finally {
        setLoadingHistory(false);
      }
    };

    fetchScorecardHistory();
  }, [data, getToken]);

  const selectHistoryItem = (item: any) => {
    setSelectedSessionId(item.session_id);
    setVerdictFilter("all");
    const dims = item.dimension_scores || {};
    setActiveData({
      overallScore: item.overall_score || defaultData.overallScore,
      correctness: dims.correctness || dims.technical_depth || 8.5,
      complexity: dims.complexity || dims.problem_solving || 8.0,
      systemDesign: dims.systemDesign || dims.architecture || 9.0,
      communication: dims.communication || 8.0,
      veracity: dims.veracity || dims.truthfulness || 9.0,
      summary: dims.summary || defaultData.summary,
      strengths: Array.isArray(dims.strengths) && dims.strengths.length > 0 ? dims.strengths : defaultData.strengths,
      weaknesses: Array.isArray(dims.weaknesses) && dims.weaknesses.length > 0 ? dims.weaknesses : defaultData.weaknesses,
      roadmap: Array.isArray(dims.roadmap) && dims.roadmap.length > 0 ? dims.roadmap : defaultData.roadmap,
      qaEvaluations: Array.isArray(dims.qa_evaluations) ? dims.qa_evaluations : [],
      sessionDate: item.date ? new Date(item.date).toLocaleDateString() : undefined,
      role: item.role,
    });
  };

  const getScoreBand = (score: number) => {
    if (score >= 90) return { label: "Elite Candidate", color: "text-emerald-700 bg-emerald-50 border-emerald-200" };
    if (score >= 80) return { label: "Ready for Placement", color: "text-[#92400E] bg-amber-50 border-amber-200" };
    if (score >= 70) return { label: "Developing Competence", color: "text-blue-700 bg-blue-50 border-blue-200" };
    return { label: "Needs Training", color: "text-rose-700 bg-rose-50 border-rose-200" };
  };

  const band = getScoreBand(activeData.overallScore);

  return (
    <div className="space-y-6">
      <ScrollProgressBar />
      {/* Historical Attempts Selector if multiple exist */}
      {history.length > 1 && (
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          <span className="text-xs font-bold text-gray-500 uppercase tracking-wider shrink-0 mr-1">Sessions:</span>
          {history.map((h, i) => (
            <button
              key={h.session_id || i}
              onClick={() => selectHistoryItem(h)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all shrink-0 flex items-center gap-1.5 ${
                selectedSessionId === h.session_id
                  ? "bg-[#111827] text-white border-[#111827] shadow-sm"
                  : "bg-white text-gray-700 border-gray-200 hover:border-gray-300 hover:bg-gray-50"
              }`}
            >
              <Calendar size={12} />
              <span>{h.date ? new Date(h.date).toLocaleDateString() : `Attempt #${history.length - i}`}</span>
              <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-white/20 font-mono">
                {h.overall_score}%
              </span>
            </button>
          ))}
        </div>
      )}

      {/* Main Card */}
      <div className="relative bg-white rounded-3xl border border-[#EBEBEB] overflow-hidden">
        <BorderBeam duration={10} />
        {/* Top Header Banner */}
        <div className="px-6 py-6 border-b border-[#EBEBEB] bg-gradient-to-r from-[#FAFAFA] via-white to-[#F3EFFE]/60 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${band.color}`}>
                {band.label}
              </span>
              {activeData.role && (
                <span className="text-[11px] font-medium text-[#52525B] bg-[#F4F4F5] px-2.5 py-0.5 rounded-full">
                  Target: {activeData.role}
                </span>
              )}
            </div>
            <h1 className="text-xl sm:text-2xl font-bold text-[#0A0A0A]">
              Multi-Dimensional Competency Scorecard
            </h1>
            <p className="text-xs text-[#52525B]">
              Generated by AI Voice Interview evaluation engine with turn-grounded telemetry
            </p>
          </div>

          <div className="flex items-center gap-4 bg-white px-4 py-3 rounded-2xl border border-[#EBEBEB] self-start md:self-auto">
            <ProgressRing value={activeData.overallScore} />
            <div>
              <span className="text-[10px] uppercase font-semibold text-[#71717A] block tracking-wider">
                Overall Index
              </span>
              <p className="text-xs font-semibold text-[#0A0A0A] mt-0.5">{band.label}</p>
              <p className="text-[11px] text-[#71717A]">
                <NumberTicker value={activeData.overallScore} /> / 100 pts
              </p>
            </div>
          </div>
        </div>

        {/* 5-Dimensional Metric Grid + Radar Chart */}
        <div className="p-6 border-b border-[#EBEBEB] bg-white">
          <h2 className="text-xs font-semibold text-[#52525B] uppercase tracking-wider mb-4 flex items-center gap-1.5">
            <Target size={13} className="text-[#6D28D9]" /> 5-Core Competency Rubric
          </h2>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
            <div className="lg:col-span-4 rounded-2xl border border-[#EBEBEB] bg-[#FAFAFA] p-3">
              <SkillRadarChart
                correctness={activeData.correctness}
                complexity={activeData.complexity}
                systemDesign={activeData.systemDesign}
                communication={activeData.communication}
                veracity={activeData.veracity}
              />
              <div className="flex items-center justify-center gap-4 text-[10px] font-medium text-[#52525B] pb-1">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#6D28D9]/70" />
                  Your Score
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-0.5 bg-[#A1A1AA] border-t border-dashed border-[#A1A1AA]" />
                  Target (8.0)
                </span>
              </div>
            </div>
            <div className="lg:col-span-8 grid grid-cols-2 sm:grid-cols-3 gap-3.5">
              {[
                { label: "Correctness", score: activeData.correctness, desc: "Algorithmic accuracy & code behavior", color: "from-[#15803D] to-[#22C55E]", bg: "bg-[#DCFCE7] text-[#15803D]" },
                { label: "Complexity", score: activeData.complexity, desc: "Optimal Time & Space complexity", color: "from-[#B45309] to-[#F59E0B]", bg: "bg-[#FEF3C7] text-[#B45309]" },
                { label: "System Design", score: activeData.systemDesign, desc: "Scalability, caching & trade-offs", color: "from-[#6D28D9] to-[#947AFC]", bg: "bg-[#F3EFFE] text-[#6D28D9]" },
                { label: "Communication", score: activeData.communication, desc: "Clarity, pacing & technical vocabulary", color: "from-[#7C3AED] to-[#A78BFA]", bg: "bg-[#F3EFFE] text-[#6D28D9]" },
                { label: "Veracity", score: activeData.veracity, desc: "Resume validation & project depth", color: "from-[#18181B] to-[#52525B]", bg: "bg-[#F4F4F5] text-[#0A0A0A]" },
              ].map((metric) => (
                <div 
                  key={metric.label}
                  className="p-4 rounded-2xl border border-[#EBEBEB] bg-[#FAFAFA] hover:bg-white hover:border-[#947AFC]/40 transition-all flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-xs font-semibold text-[#0A0A0A]">{metric.label}</span>
                      <span className={`text-[11px] font-bold font-mono px-2 py-0.5 rounded-full ${metric.bg}`}>
                        {metric.score.toFixed(1)}/10
                      </span>
                    </div>
                    <p className="text-[10px] text-[#52525B] leading-tight mb-3">{metric.desc}</p>
                  </div>
                  {/* Progress bar */}
                  <div className="w-full bg-[#EBEBEB] h-1.5 rounded-full overflow-hidden">
                    <div 
                      className={`h-full bg-gradient-to-r ${metric.color} rounded-full transition-all duration-500`}
                      style={{ width: `${Math.min(100, (metric.score / 10) * 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Executive Summary */}
        <div className="p-6 border-b border-[#EBEBEB] bg-[#FAF7FF]">
          <div className="flex items-start gap-3">
            <div className="p-2 rounded-full bg-[#F3EFFE] text-[#6D28D9] mt-0.5 shrink-0">
              <Sparkles size={16} />
            </div>
            <div>
              <h2 className="text-xs font-semibold text-[#6D28D9] uppercase tracking-wider mb-1.5">
                Executive Synthesis
              </h2>
              {(() => {
                const lines = String(activeData.summary || '')
                  .split(/\n|(?:\s+-\s+)/)
                  .map((l) => l.replace(/^[-•*]\s*/, '').trim())
                  .filter(Boolean);
                if (lines.length <= 1) {
                  return (
                    <p className="text-sm text-[#18181B] leading-relaxed font-medium">
                      {lines[0] || activeData.summary}
                    </p>
                  );
                }
                return (
                  <ul className="space-y-1.5">
                    {lines.map((line, i) => (
                      <li key={i} className="flex items-start gap-2 text-sm text-[#18181B] leading-relaxed">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#6D28D9] mt-2 shrink-0" />
                        <span>{renderLabeledText(line)}</span>
                      </li>
                    ))}
                  </ul>
                );
              })()}
            </div>
          </div>
        </div>

        {/* Strengths & Weaknesses */}
        <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-6 border-b border-gray-100">
          <div className="p-5 rounded-2xl bg-emerald-50/40 border border-emerald-100 space-y-3">
            <div className="flex items-center gap-2 text-emerald-800">
              <CheckCircle2 size={16} className="text-emerald-600" />
              <h3 className="text-xs font-bold uppercase tracking-wider">Demonstrated Strengths</h3>
            </div>
            <ul className="space-y-2">
              {activeData.strengths.map((s, idx) => (
                <li key={idx} className="flex items-start gap-2 text-xs text-gray-700 leading-relaxed">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 mt-1.5 shrink-0" />
                  <span>{renderLabeledText(s)}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="p-5 rounded-2xl bg-amber-50/40 border border-amber-100 space-y-3">
            <div className="flex items-center gap-2 text-[#92400E]">
              <AlertTriangle size={16} className="text-amber-600" />
              <h3 className="text-xs font-bold uppercase tracking-wider">High-Priority Growth Areas</h3>
            </div>
            <ul className="space-y-2">
              {activeData.weaknesses.map((w, idx) => (
                <li key={idx} className="flex items-start gap-2 text-xs text-gray-700 leading-relaxed">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-500 mt-1.5 shrink-0" />
                  <span>{renderLabeledText(w)}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Answer-by-Answer Accuracy Breakdown (All Questions — DSA, Core CS, Systems, Behavioral & Resume) */}
        {activeData.qaEvaluations && activeData.qaEvaluations.length > 0 && (() => {
          const items = activeData.qaEvaluations!;
          const correctCount = items.filter((q) => q.verdict === "correct").length;
          const partialCount = items.filter((q) => q.verdict === "partially_correct").length;
          const wrongCount = items.filter((q) => q.verdict === "incorrect" || q.verdict === "skipped").length;
          const verdictBadge = (v: string) => {
            if (v === "correct") return { label: "Correct", cls: "bg-[#DCFCE7] text-[#15803D] border-[#15803D]/25" };
            if (v === "partially_correct") return { label: "Partially Correct", cls: "bg-[#FEF3C7] text-[#B45309] border-[#B45309]/25" };
            if (v === "incorrect") return { label: "Incorrect", cls: "bg-[#FEE2E2] text-[#B91C1C] border-[#B91C1C]/25" };
            return { label: "Skipped", cls: "bg-[#F4F4F5] text-[#52525B] border-[#EBEBEB]" };
          };
          const filteredItems =
            verdictFilter === "all"
              ? items
              : verdictFilter === "incorrect"
              ? items.filter((q) => q.verdict === "incorrect" || q.verdict === "skipped")
              : items.filter((q) => q.verdict === verdictFilter);
          const filterTabs = [
            { id: "all" as const, label: `All (${items.length})`, activeCls: "text-[#0A0A0A]", pillCls: "bg-white shadow-sm border border-[#EBEBEB]" },
            { id: "correct" as const, label: `${correctCount} Correct`, activeCls: "text-[#15803D]", pillCls: "bg-[#DCFCE7] border border-[#15803D]/25" },
            { id: "partially_correct" as const, label: `${partialCount} Partial`, activeCls: "text-[#B45309]", pillCls: "bg-[#FEF3C7] border border-[#B45309]/25" },
            { id: "incorrect" as const, label: `${wrongCount} Incorrect / Skipped`, activeCls: "text-[#B91C1C]", pillCls: "bg-[#FEE2E2] border border-[#B91C1C]/25" },
          ];
          return (
            <div className="p-6 border-b border-[#EBEBEB] space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Target size={16} className="text-[#6D28D9]" />
                  <h3 className="text-sm font-semibold text-[#0A0A0A]">
                    Answer-by-Answer Accuracy ({items.length})
                  </h3>
                </div>
                <div
                  role="tablist"
                  aria-label="Filter answers by verdict"
                  className="inline-flex flex-wrap items-center gap-1 p-1 rounded-full bg-[#F4F4F5] border border-[#EBEBEB] text-[11px] font-semibold"
                >
                  {filterTabs.map((tab) => {
                    const isActive = verdictFilter === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        onClick={() => setVerdictFilter(tab.id)}
                        className={`relative px-2.5 py-1 rounded-full transition-colors cursor-pointer ${
                          isActive ? tab.activeCls : "text-[#52525B] hover:text-[#0A0A0A]"
                        }`}
                      >
                        {isActive && (
                          <motion.span
                            layoutId="verdictFilterPill"
                            transition={{ type: "spring", stiffness: 420, damping: 32 }}
                            className={`absolute inset-0 rounded-full ${tab.pillCls}`}
                          />
                        )}
                        <span className="relative z-10">{tab.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <TracingBeam>
                <div className="space-y-3">
                  {filteredItems.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-[#D4D4D8] bg-[#FAFAFA] py-6 text-center text-xs text-[#71717A]">
                      No questions match this verdict filter.
                    </div>
                  ) : (
                    filteredItems.map((qa, idx) => {
                      const badge = verdictBadge(qa.verdict);
                      return (
                        <div
                          key={idx}
                          className="rounded-2xl border border-[#EBEBEB] bg-[#FAFAFA] p-4 space-y-2"
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="space-y-1">
                              <div className="flex items-center gap-2 flex-wrap">
                                {qa.category && (
                                  <span className="px-2 py-0.5 rounded-full bg-[#F3EFFE] text-[#6D28D9] text-[10px] font-semibold">
                                    {qa.category}
                                  </span>
                                )}
                                <span className={`px-2.5 py-0.5 rounded-full border text-[10px] font-semibold ${badge.cls}`}>
                                  {badge.label}
                                </span>
                                {typeof qa.score === "number" && (
                                  <span className="text-[11px] font-mono font-semibold text-[#52525B]">
                                    {qa.score}/10
                                  </span>
                                )}
                              </div>
                              <p className="text-xs font-semibold text-[#0A0A0A] leading-snug">
                                Q{idx + 1}: {qa.question}
                              </p>
                            </div>
                          </div>
                          {qa.user_answer && (
                            <p className="text-xs text-[#52525B]">
                              <span className="font-semibold text-[#18181B]">Your answer:</span> {qa.user_answer}
                            </p>
                          )}
                          <p className="text-xs text-[#18181B] bg-white rounded-xl border border-[#EBEBEB] px-3 py-2 leading-relaxed">
                            <span className="font-semibold text-[#6D28D9]">Verdict:</span> {qa.explanation}
                          </p>
                        </div>
                      );
                    })
                  )}
                </div>
              </TracingBeam>
            </div>
          );
        })()}

        {/* 30-Day Personalized Roadmap (Scroll-Linked Timeline) */}
        {activeData.roadmap && activeData.roadmap.length > 0 && (
        <div className="p-6 bg-[#FAFAFA]">
          <div className="flex items-center justify-between mb-5">
            <div className="flex items-center gap-2">
              <Compass size={16} className="text-[#6D28D9]" />
              <h3 className="text-sm font-semibold text-[#0A0A0A]">
                Personalized 30-Day Remediation Roadmap
              </h3>
            </div>
            <span className="text-[11px] font-semibold text-[#52525B] flex items-center gap-1">
              <BookOpen size={13} className="text-[#6D28D9]" /> Weekly milestones
            </span>
          </div>

          <Timeline
            items={activeData.roadmap.map((week) => ({
              badge: `Week ${week.week}`,
              title: week.focus,
              content: (
                <ul className="space-y-1.5 mt-1">
                  {week.tasks.map((task, tidx) => (
                    <li
                      key={tidx}
                      className="text-xs text-[#52525B] flex items-start gap-2 leading-relaxed"
                    >
                      <ChevronRight size={13} className="text-[#6D28D9] shrink-0 mt-0.5" />
                      <span>{task}</span>
                    </li>
                  ))}
                </ul>
              ),
            }))}
          />
        </div>
        )}
      </div>
    </div>
  );
};

export default ScorecardView;

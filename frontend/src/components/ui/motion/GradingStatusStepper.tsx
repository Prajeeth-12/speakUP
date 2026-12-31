import React, { useEffect, useState } from 'react';
import { CheckCircle2, Loader2 } from 'lucide-react';

const STEPS = [
  'Consolidating interview transcript',
  'Auditing resume claims against your turns',
  'Scoring 5-core competency rubric',
  'Curating targeted study resources',
];

/** Multi-step animated checklist loader during post-interview evaluation (T4). */
export const GradingStatusStepper: React.FC = () => {
  const [step, setStep] = useState(0);

  useEffect(() => {
    const id = setInterval(() => {
      setStep((s) => (s < STEPS.length - 1 ? s + 1 : s));
    }, 2200);
    return () => clearInterval(id);
  }, []);

  return (
    <div className="max-w-sm mx-auto bg-white rounded-2xl border border-[#EBEBEB] p-5 space-y-3 text-left">
      {STEPS.map((label, idx) => {
        const done = idx < step;
        const active = idx === step;
        return (
          <div key={label} className="flex items-center gap-3 text-xs">
            {done ? (
              <CheckCircle2 className="w-4 h-4 text-[#15803D] shrink-0" />
            ) : active ? (
              <Loader2 className="w-4 h-4 text-[#6D28D9] animate-spin shrink-0" />
            ) : (
              <span className="w-4 h-4 rounded-full border border-[#D4D4D8] shrink-0" />
            )}
            <span
              className={
                done
                  ? 'text-[#15803D] font-medium'
                  : active
                  ? 'text-[#0A0A0A] font-semibold'
                  : 'text-[#71717A]'
              }
            >
              {label}
            </span>
          </div>
        );
      })}
    </div>
  );
};

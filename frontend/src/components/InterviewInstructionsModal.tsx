import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ProgressIndicator } from '@/components/ui/progress-indicator';
import { Mic, Headphones, CheckCircle, ArrowRight } from 'lucide-react';

interface InterviewInstructionsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const BRIEFING_STEPS = [
  {
    title: 'Natural Voice Turns',
    body: 'Speak naturally when it is your turn, or press Finish Answer (Tab / Space) when done responding.',
    icon: Mic,
  },
  {
    title: 'Best Audio Performance',
    body: 'Use headphones or earphones in a quiet room for clear streaming transcription.',
    icon: Headphones,
  },
  {
    title: 'Timing & Clarity',
    body: 'Pause briefly after finishing your explanation so the interviewer receives your complete thought.',
    icon: CheckCircle,
  },
];

const InterviewInstructionsModal: React.FC<InterviewInstructionsModalProps> = ({
  isOpen,
  onClose,
}) => {
  const [step, setStep] = useState(0);

  if (!isOpen) return null;

  const current = BRIEFING_STEPS[step];
  const Icon = current.icon;
  const isLast = step === BRIEFING_STEPS.length - 1;

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="max-w-lg w-full">
        <Card className="bg-white border border-[#EBEBEB] shadow-2xl rounded-2xl overflow-hidden">
          <CardHeader className="text-center bg-[#FAFAFA] border-b border-[#EBEBEB] pb-4 pt-5">
            <span className="inline-block mx-auto px-3 py-0.5 rounded-full text-[11px] font-semibold uppercase tracking-wider bg-[#F3EFFE] text-[#6D28D9] mb-2">
              Voice Briefing
            </span>
            <CardTitle className="text-xl font-bold text-[#0A0A0A]">
              Interview Instructions
            </CardTitle>
          </CardHeader>

          <CardContent className="p-6 space-y-6 bg-white">
            <ProgressIndicator
              totalSteps={BRIEFING_STEPS.length}
              currentStep={step}
              labels={BRIEFING_STEPS.map((s) => s.title)}
              onStepClick={setStep}
            />

            <AnimatePresence mode="wait">
              <motion.div
                key={step}
                initial={{ opacity: 0, x: 14 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -14 }}
                transition={{ duration: 0.18 }}
                className="flex items-start gap-4 rounded-2xl border border-[#EBEBEB] bg-[#FAFAFA] p-5 min-h-[112px]"
              >
                <div className="w-10 h-10 rounded-full bg-[#F3EFFE] text-[#6D28D9] flex items-center justify-center shrink-0 mt-0.5">
                  <Icon className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-semibold text-[#0A0A0A] text-sm mb-1">{current.title}</h3>
                  <p className="text-[#52525B] text-sm leading-relaxed">{current.body}</p>
                </div>
              </motion.div>
            </AnimatePresence>

            <div className="flex items-center justify-between gap-3 pt-1">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 rounded-full text-xs font-semibold text-[#52525B] hover:text-[#0A0A0A] hover:bg-[#F4F4F5] transition-colors cursor-pointer"
              >
                Skip briefing
              </button>

              {isLast ? (
                <button
                  type="button"
                  onClick={onClose}
                  className="inline-flex items-center gap-2 bg-[#6D28D9] hover:bg-black text-white font-semibold text-xs py-2.5 px-6 rounded-full transition-colors cursor-pointer"
                >
                  <CheckCircle className="w-4 h-4" />
                  <span>Understood, Begin Interview</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setStep((s) => Math.min(BRIEFING_STEPS.length - 1, s + 1))}
                  className="inline-flex items-center gap-2 bg-[#6D28D9] hover:bg-black !text-white font-semibold text-xs py-2.5 px-6 rounded-full transition-colors cursor-pointer"
                >
                  <span className="!text-white" style={{ color: '#FFFFFF' }}>Next</span>
                  <ArrowRight className="w-3.5 h-3.5 !text-white" />
                </button>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default InterviewInstructionsModal;

import React from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Mic, Headphones, CheckCircle } from 'lucide-react';

interface InterviewInstructionsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const InterviewInstructionsModal: React.FC<InterviewInstructionsModalProps> = ({
  isOpen,
  onClose,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-slate-950/45 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="max-w-lg w-full">
        <Card className="bg-white border border-slate-200 shadow-2xl rounded-2xl overflow-hidden">
          <CardHeader className="text-center bg-slate-50/80 border-b border-slate-200/70 pb-4 pt-5">
            <span className="inline-block mx-auto px-3 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider bg-indigo-50 text-indigo-700 border border-indigo-200/80 mb-2">
              Voice Briefing
            </span>
            <CardTitle className="text-xl font-bold text-slate-900 font-display">
              Interview Instructions
            </CardTitle>
          </CardHeader>

          <CardContent className="p-6 space-y-5 bg-white">
            <div className="flex items-start space-x-3.5">
              <div className="w-9 h-9 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center flex-shrink-0 mt-0.5">
                <Mic className="w-4 h-4 text-indigo-600" />
              </div>
              <div>
                <h3 className="font-bold text-slate-900 text-sm mb-1">Natural Voice Turns</h3>
                <p className="text-slate-600 text-sm leading-relaxed">
                  Speak naturally when it is your turn, or press Finish Answer (Tab / Space) when done responding.
                </p>
              </div>
            </div>

            <div className="flex items-start space-x-3.5">
              <div className="w-9 h-9 rounded-xl bg-cyan-50 border border-cyan-100 flex items-center justify-center flex-shrink-0 mt-0.5">
                <Headphones className="w-4 h-4 text-cyan-700" />
              </div>
              <div>
                <h3 className="font-bold text-slate-900 text-sm mb-1">Best Audio Performance</h3>
                <p className="text-slate-600 text-sm leading-relaxed">
                  Use headphones or earphones in a quiet room for clear streaming transcription.
                </p>
              </div>
            </div>

            <div className="flex items-start space-x-3.5">
              <div className="w-9 h-9 rounded-xl bg-emerald-50 border border-emerald-100 flex items-center justify-center flex-shrink-0 mt-0.5">
                <CheckCircle className="w-4 h-4 text-emerald-600" />
              </div>
              <div>
                <h3 className="font-bold text-slate-900 text-sm mb-1">Timing &amp; Clarity</h3>
                <p className="text-slate-600 text-sm leading-relaxed">
                  Pause briefly after finishing your explanation so the interviewer receives your complete thought.
                </p>
              </div>
            </div>

            <div className="pt-3">
              <Button
                onClick={onClose}
                className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3 rounded-xl shadow-sm transition-all cursor-pointer"
              >
                <CheckCircle className="w-4 h-4 mr-2" />
                Understood, Begin Interview
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default InterviewInstructionsModal;

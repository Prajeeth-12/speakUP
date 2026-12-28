import React from 'react';
import { AlertTriangle, X } from 'lucide-react';

interface BackendDownNotificationProps {
  isOpen: boolean;
  onClose: () => void;
}

const BackendDownNotification: React.FC<BackendDownNotificationProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/45 backdrop-blur-sm" onClick={onClose} />

      <div className="relative w-full max-w-md mx-auto">
        <div className="bg-white border border-[#EBEBEB] rounded-2xl p-6 shadow-2xl">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close notice"
            className="absolute top-3 right-3 w-10 h-10 inline-flex items-center justify-center rounded-full text-[#71717A] hover:text-[#0A0A0A] hover:bg-[#F4F4F5] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-full bg-[#FEF3C7] text-[#B45309] flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <span className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider bg-[#F3EFFE] text-[#6D28D9] mb-0.5">
                Connection Notice
              </span>
              <h2 className="text-base font-semibold text-[#0A0A0A]">Voice Backend Unreachable</h2>
            </div>
          </div>

          <div className="space-y-3 mb-5">
            <p className="text-xs text-[#52525B] leading-relaxed bg-[#FAFAFA] rounded-xl p-3.5 border border-[#EBEBEB]">
              The FastAPI interview server on port{' '}
              <code className="bg-[#F3EFFE] text-[#6D28D9] px-1.5 py-0.5 rounded font-mono text-[11px]">
                8000
              </code>{' '}
              is currently unreachable. Start the backend server to run live voice interviews and scorecards.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-full bg-[#6D28D9] hover:bg-black text-white py-2.5 rounded-full font-semibold text-xs transition-colors cursor-pointer"
          >
            Continue
          </button>
        </div>
      </div>
    </div>
  );
};

export default BackendDownNotification;

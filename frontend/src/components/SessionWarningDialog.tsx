import React from 'react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Clock, AlertTriangle } from 'lucide-react';

interface SessionWarningDialogProps {
  open: boolean;
  timeRemaining: number | null;
  onExtend: () => void;
  onEndNow: () => void;
}

export const SessionWarningDialog: React.FC<SessionWarningDialogProps> = ({
  open,
  timeRemaining,
  onExtend,
  onEndNow,
}) => {
  return (
    <AlertDialog open={open}>
      <AlertDialogContent className="max-w-md bg-white border border-[#EBEBEB] shadow-2xl rounded-2xl">
        <AlertDialogHeader>
          <AlertDialogTitle className="flex items-center gap-2 text-[#0A0A0A] font-semibold">
            <span className="w-8 h-8 rounded-full bg-[#FEF3C7] text-[#B45309] inline-flex items-center justify-center">
              <AlertTriangle className="w-4 h-4" />
            </span>
            <span>Session Expiring Soon</span>
          </AlertDialogTitle>
          <AlertDialogDescription className="space-y-2 pt-2">
            <div className="flex items-center gap-2 text-[#0A0A0A] text-sm">
              <Clock className="w-4 h-4 text-[#6D28D9] shrink-0" />
              <span>
                Your session will expire in{' '}
                <span className="font-semibold text-[#6D28D9] font-mono">
                  {timeRemaining} minute{timeRemaining !== 1 ? 's' : ''}
                </span>
                .
              </span>
            </div>
            <p className="text-xs text-[#52525B]">
              Would you like to extend your session or end the interview now?
            </p>
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter className="flex gap-2 pt-2">
          <AlertDialogCancel
            onClick={onEndNow}
            className="flex-1 rounded-full border border-[#EBEBEB] hover:bg-[#F4F4F5] text-[#0A0A0A] text-xs font-semibold cursor-pointer"
          >
            End Interview
          </AlertDialogCancel>
          <AlertDialogAction
            onClick={onExtend}
            className="flex-1 rounded-full bg-[#6D28D9] hover:bg-black text-white text-xs font-semibold cursor-pointer"
          >
            Extend Session
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
};

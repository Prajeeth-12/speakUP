import React, { useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { UploadCloud } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface FileUploadProps {
  onFileSelect: (file: File) => void;
  accept?: string;
  disabled?: boolean;
  uploading?: boolean;
  title?: string;
  subtitle?: string;
  className?: string;
}

/**
 * Animated File Upload dropzone (21st.dev / Aceternity pattern) adapted to our light lavender theme.
 */
export const FileUpload: React.FC<FileUploadProps> = ({
  onFileSelect,
  accept = '.pdf,.docx,.txt',
  disabled = false,
  uploading = false,
  title = 'Upload your resume',
  subtitle = 'Drag and drop PDF, DOCX, or TXT here, or click to browse',
  className,
}) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleFiles = (files: FileList | null) => {
    if (!files || files.length === 0 || disabled || uploading) return;
    onFileSelect(files[0]);
  };

  return (
    <div
      onClick={() => !disabled && !uploading && inputRef.current?.click()}
      onDragOver={(e) => {
        e.preventDefault();
        if (!disabled && !uploading) setIsDragging(true);
      }}
      onDragLeave={() => setIsDragging(false)}
      onDrop={(e) => {
        e.preventDefault();
        setIsDragging(false);
        handleFiles(e.dataTransfer.files);
      }}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if ((e.key === 'Enter' || e.key === ' ') && !disabled && !uploading) {
          e.preventDefault();
          inputRef.current?.click();
        }
      }}
      className={cn(
        'group/file relative overflow-hidden rounded-2xl border border-dashed p-8 sm:p-10 text-center transition-all cursor-pointer select-none',
        isDragging
          ? 'border-[#6D28D9] bg-[#F3EFFE]/70'
          : 'border-[#EBEBEB] bg-[#FAFAFA] hover:border-[#947AFC]/70 hover:bg-[#FAF7FF]',
        (disabled || uploading) && 'opacity-60 cursor-not-allowed',
        className
      )}
    >
      {/* Subtle architectural dot grid behind the dropzone */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-40"
        style={{
          backgroundImage: 'radial-gradient(rgba(109, 40, 217, 0.16) 1px, transparent 1px)',
          backgroundSize: '18px 18px',
          maskImage: 'radial-gradient(ellipse 70% 70% at 50% 50%, black 40%, transparent 100%)',
          WebkitMaskImage: 'radial-gradient(ellipse 70% 70% at 50% 50%, black 40%, transparent 100%)',
        }}
      />

      <input
        ref={inputRef}
        type="file"
        accept={accept}
        disabled={disabled || uploading}
        className="hidden"
        onChange={(e) => {
          handleFiles(e.target.files);
          e.target.value = '';
        }}
      />

      <div className="relative z-10 flex flex-col items-center">
        {/* Layered lifting icon card */}
        <div className="relative h-20 w-20 flex items-center justify-center mb-4">
          <motion.div
            animate={isDragging ? { x: 8, y: -8, opacity: 1 } : { x: 0, y: 0, opacity: 0.7 }}
            className="absolute inset-1 rounded-2xl border border-dashed border-[#947AFC]/55 bg-[#F3EFFE]/50 transition-transform duration-200 group-hover/file:translate-x-2 group-hover/file:-translate-y-2"
          />
          <motion.div
            animate={isDragging ? { y: -6, scale: 1.04 } : { y: 0, scale: 1 }}
            transition={{ type: 'spring', stiffness: 320, damping: 22 }}
            className="relative z-10 w-16 h-16 rounded-2xl bg-white border border-[#EBEBEB] group-hover/file:border-[#947AFC]/60 shadow-[0_8px_24px_-12px_rgba(109,40,217,0.28)] flex items-center justify-center transition-transform duration-200 group-hover/file:-translate-y-1"
          >
            {uploading ? (
              <div className="w-5 h-5 border-2 border-[#6D28D9]/25 border-t-[#6D28D9] rounded-full animate-spin" />
            ) : (
              <UploadCloud className="w-6 h-6 text-[#6D28D9]" />
            )}
          </motion.div>
        </div>

        <p className="text-sm font-semibold text-[#0A0A0A]">
          {isDragging ? 'Drop your resume here' : title}
        </p>
        <p className="text-xs text-[#52525B] mt-1 max-w-xs">{subtitle}</p>
        <span className="mt-4 inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-black group-hover/file:bg-[#6D28D9] text-white text-xs font-semibold transition-colors">
          {uploading ? 'Processing…' : 'Choose file'}
        </span>
      </div>
    </div>
  );
};

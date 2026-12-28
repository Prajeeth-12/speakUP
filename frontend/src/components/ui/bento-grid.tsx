import React from 'react';
import { cn } from '@/lib/utils';

export interface BentoGridProps extends React.HTMLAttributes<HTMLDivElement> {}

export const BentoGrid: React.FC<BentoGridProps> = ({
  className,
  children,
  ...props
}) => (
  <div
    className={cn('grid grid-cols-1 lg:grid-cols-12 gap-6', className)}
    {...props}
  >
    {children}
  </div>
);

export interface BentoCardProps extends React.HTMLAttributes<HTMLDivElement> {
  accentBorder?: boolean;
}

export const BentoCard = React.forwardRef<HTMLDivElement, BentoCardProps>(
  ({ className, children, accentBorder = false, ...props }, ref) => (
    <div
      ref={ref}
      className={cn(
        'group relative rounded-2xl border bg-white p-6 transition-all duration-200 hover:-translate-y-[1px] hover:shadow-[0_10px_30px_-14px_rgba(109,40,217,0.16)]',
        accentBorder
          ? 'border-[#947AFC]/50'
          : 'border-[#EBEBEB] hover:border-[#947AFC]/45',
        className
      )}
      {...props}
    >
      {children}
    </div>
  )
);

BentoCard.displayName = 'BentoCard';

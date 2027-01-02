import React from 'react';
import { cn } from '@/utils/cn';

interface HoloTiltCardProps {
  children: React.ReactNode;
  className?: string;
  glowColor?: string;
}

export const HoloTiltCard: React.FC<HoloTiltCardProps> = ({
  children,
  className = '',
}) => (
  <div
    className={cn(
      'rounded-2xl border border-[#E7E0D6] dark:border-white/10 bg-white dark:bg-[#1A1614] text-stone-900 dark:text-stone-100 transition-colors duration-150 hover:border-red-300/80 dark:hover:border-amber-400/30',
      className
    )}
  >
    {children}
  </div>
);

export default HoloTiltCard;

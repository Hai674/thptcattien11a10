import React, { useRef, useState } from 'react';
import { cn } from '@/utils/cn';

interface HoloTiltCardProps {
  children: React.ReactNode;
  className?: string;
  glowColor?: string;
}

export const HoloTiltCard: React.FC<HoloTiltCardProps> = ({
  children,
  className = '',
  glowColor = 'rgba(59, 130, 246, 0.22)',
}) => {
  const cardRef = useRef<HTMLDivElement>(null);
  const [transform, setTransform] = useState('');
  const [glareStyle, setGlareStyle] = useState<React.CSSProperties>({ opacity: 0 });

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(pointer: coarse)').matches) {
      return;
    }
    if (!cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    const centerX = rect.width / 2;
    const centerY = rect.height / 2;

    const rotateX = ((y - centerY) / centerY) * -5;
    const rotateY = ((x - centerX) / centerX) * 5;

    setTransform(`perspective(1000px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg) scale3d(1.015, 1.015, 1.015)`);

    const percentX = (x / rect.width) * 100;
    const percentY = (y / rect.height) * 100;

    setGlareStyle({
      opacity: 0.75,
      background: `radial-gradient(circle at ${percentX}% ${percentY}%, ${glowColor} 0%, transparent 62%)`,
    });
  };

  const handleMouseLeave = () => {
    setTransform('perspective(1000px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)');
    setGlareStyle({ opacity: 0 });
  };

  return (
    <div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      onTouchEnd={handleMouseLeave}
      style={{
        transform,
        transformStyle: 'preserve-3d',
        transition: 'transform 0.22s cubic-bezier(0.16, 1, 0.3, 1)',
      }}
      className={cn(
        'glass-card-element group relative rounded-3xl overflow-hidden text-slate-900 dark:text-slate-100 transition-all duration-300',
        className
      )}
    >
      {/* Specular Sheen Sweep Flare */}
      <div className="glass-card-sheen" />

      {/* Specular Interactive Glare */}
      <div
        className="pointer-events-none absolute inset-0 z-20 transition-opacity duration-300 rounded-3xl"
        style={glareStyle}
      />

      {/* Card Content */}
      <div className="relative z-30">{children}</div>
    </div>
  );
};

export default HoloTiltCard;

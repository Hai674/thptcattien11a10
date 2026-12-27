import React from 'react';

export const BackgroundParticles: React.FC = () => {
  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none z-0 overflow-hidden"
    >
      {/* Warm Varsity Crimson & Champagne Gold atmospheric glow */}
      <div className="absolute -top-36 -left-36 w-[520px] h-[520px] rounded-full bg-red-500/[0.07] dark:bg-red-700/[0.15] blur-3xl" />
      <div className="absolute top-1/4 -right-36 w-[460px] h-[460px] rounded-full bg-amber-400/[0.09] dark:bg-amber-600/[0.10] blur-3xl" />
      <div className="absolute -bottom-36 left-1/3 w-[480px] h-[480px] rounded-full bg-orange-400/[0.06] dark:bg-rose-800/[0.10] blur-3xl" />

      {/* Subtle architectural hairline grid */}
      <div
        className="absolute inset-0 opacity-[0.35] dark:opacity-[0.14]"
        style={{
          backgroundImage:
            'radial-gradient(circle at 1px 1px, rgba(120, 113, 108, 0.24) 1px, transparent 0)',
          backgroundSize: '28px 28px',
        }}
      />
    </div>
  );
};

export default BackgroundParticles;

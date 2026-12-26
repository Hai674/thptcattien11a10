import React from 'react';

/**
 * Nền trang nhẹ nhàng, tối ưu GPU cho điện thoại học sinh:
 * - Light mode: lưới chấm tinh tế + quầng sáng xanh/vàng ấm áp
 * - Dark mode: nền tối sâu với hào quang dịu nhẹ
 */
export const BackgroundParticles: React.FC = () => {
  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none z-0 overflow-hidden"
    >
      {/* Subtle radial ambient glow */}
      <div className="absolute -top-32 -left-32 w-[480px] h-[480px] rounded-full bg-blue-400/15 dark:bg-blue-600/15 blur-3xl" />
      <div className="absolute top-1/4 -right-32 w-[420px] h-[420px] rounded-full bg-amber-300/15 dark:bg-indigo-600/15 blur-3xl" />
      <div className="absolute -bottom-32 left-1/3 w-[440px] h-[440px] rounded-full bg-sky-300/15 dark:bg-sky-700/10 blur-3xl" />

      {/* Subtle dot pattern */}
      <div
        className="absolute inset-0 opacity-[0.35] dark:opacity-[0.18]"
        style={{
          backgroundImage:
            'radial-gradient(circle at 1px 1px, rgba(100, 116, 139, 0.28) 1px, transparent 0)',
          backgroundSize: '28px 28px',
        }}
      />
    </div>
  );
};

export default BackgroundParticles;

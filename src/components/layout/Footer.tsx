import React from 'react';
import { Link } from 'react-router-dom';

const TikTokIcon: React.FC<{ className?: string }> = ({ className = 'w-3.5 h-3.5' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="currentColor"
    className={className}
    aria-hidden="true"
  >
    <path d="M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.24 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z" />
  </svg>
);

export const Footer: React.FC = () => {
  return (
    <footer className="border-t border-stone-200/80 dark:border-white/[0.08] bg-white/60 dark:bg-[#0B0C11]/70 backdrop-blur-md text-stone-600 dark:text-stone-400 py-7 px-4 sm:px-6 md:px-8 pb-24 md:pb-7 text-xs relative z-10">
      <div className="max-w-[1440px] mx-auto flex flex-col md:flex-row items-center justify-between gap-5 text-center md:text-left">
        {/* Bên trái: Thông tin lớp */}
        <div className="flex items-center gap-3 justify-center md:justify-start">
          <div className="w-10 h-10 rounded-xl overflow-hidden border border-amber-500/40 dark:border-amber-400/30 shadow-sm shrink-0 bg-white dark:bg-stone-900/80">
            <img
              src="/logo-11a10.jpg"
              alt="Logo Tập Thể Lớp 11A10"
              width={40}
              height={40}
              loading="lazy"
              className="w-full h-full object-cover"
            />
          </div>
          <div>
            <div className="flex flex-wrap items-center justify-center md:justify-start gap-2">
              <span className="font-display text-stone-900 dark:text-stone-100 font-extrabold">
                Tập thể Lớp 11A10 • THPT Cát Tiên
              </span>
              <span className="px-2 py-0.5 rounded-full varsity-badge-pill text-[10px] text-red-800 dark:text-amber-300 font-semibold">
                Gắn kết &amp; Vươn xa
              </span>
            </div>
            <div className="flex flex-wrap items-center justify-center md:justify-start gap-x-3 gap-y-1 text-[11px] text-stone-500 dark:text-stone-400 mt-1">
              <span>Năm học 2026 – 2027</span>
              <span className="hidden sm:inline opacity-40">•</span>
              <Link to="/thoi-khoa-bieu" className="hover:text-red-700 dark:hover:text-amber-300 transition-colors">
                Thời khóa biểu
              </Link>
              <Link to="/thong-bao" className="hover:text-red-700 dark:hover:text-amber-300 transition-colors">
                Thông báo
              </Link>
              <Link to="/vong-quay" className="hover:text-red-700 dark:hover:text-amber-300 transition-colors">
                Mini Game
              </Link>
              <Link to="/thanh-vien" className="hover:text-red-700 dark:hover:text-amber-300 transition-colors">
                Thành viên
              </Link>
            </div>
          </div>
        </div>

        {/* Ở giữa: Liên kết TikTok chính thức */}
        <a
          href="https://www.tiktok.com/@11a10bomaylanhat"
          target="_blank"
          rel="noopener noreferrer"
          className="group inline-flex items-center gap-2.5 px-4 py-2 rounded-full bg-white/95 dark:bg-white/[0.04] hover:bg-stone-50 dark:hover:bg-white/[0.09] border border-stone-200 dark:border-white/15 hover:border-red-400/60 dark:hover:border-amber-400/45 text-stone-800 dark:text-stone-200 hover:text-stone-950 dark:hover:text-white transition-all shadow-sm active:scale-95"
          title="Kênh TikTok chính thức Lớp 11A10 (@11a10bomaylanhat)"
        >
          <span className="w-5 h-5 rounded-full bg-stone-900 dark:bg-black flex items-center justify-center text-white group-hover:text-rose-400 transition-colors shrink-0">
            <TikTokIcon className="w-3 h-3" />
          </span>
          <span className="text-xs font-sans font-semibold tracking-tight">
            @11a10bomaylanhat
          </span>
          <span className="text-[11px] text-stone-400 group-hover:text-red-700 dark:group-hover:text-amber-300 transition-colors">
            ↗
          </span>
        </a>

        {/* Bên phải: Chữ ký độc quyền */}
        <div className="flex items-center justify-center md:justify-end">
          <span className="text-[11px] text-stone-500 dark:text-stone-400">
            Bản quyền độc quyền{' '}
            <strong className="font-display text-red-700 dark:text-amber-300 font-bold">
              Haibdos × Tajbun_Hwg
            </strong>
          </span>
        </div>
      </div>
    </footer>
  );
};

export default Footer;

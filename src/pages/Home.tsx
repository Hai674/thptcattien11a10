import React from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import { loadMembersFromStorage, fetchMembersFromSupabase } from '@/services/memberService';
import {
  loadAnnouncementsFromStorage,
  fetchAnnouncementsFromSupabase,
} from '@/services/announcementService';
import { ClassHeroShowcase } from '@/components/common/ClassHeroShowcase';
import { HoloTiltCard } from '@/components/common/HoloTiltCard';
import { GlassButton } from '@/components/ui/glass-button';
import {
  Calendar,
  ArrowRight,
  Dices,
  Bell,
  Users,
  Image as ImageIcon,
  GraduationCap,
  Sparkles,
  ExternalLink,
  Gamepad2,
  Zap,
  Trophy,
  Award,
  Flame,
  Swords,
  Rocket,
  Bomb,
  CircleDot,
} from 'lucide-react';
import { getGivenName, getAvatarGradient } from '@/utils/nameUtils';
import { cn } from '@/utils/cn';
import { Announcement } from '@/types';

interface LayoutContextType {
  openLottery: () => void;
}

const ARENA_GAME_CHIPS = [
  { label: 'Vòng Quay', icon: CircleDot, color: 'text-blue-200 border-blue-300/30 bg-blue-500/20' },
  { label: 'Đua Vịt', icon: Zap, color: 'text-amber-200 border-amber-300/30 bg-amber-500/20' },
  { label: 'Máy Xèng', icon: Dices, color: 'text-cyan-200 border-cyan-300/30 bg-cyan-500/20' },
  { label: 'Lật Bài', icon: Sparkles, color: 'text-violet-200 border-violet-300/30 bg-violet-500/20' },
  { label: 'UFO', icon: Rocket, color: 'text-emerald-200 border-emerald-300/30 bg-emerald-500/20' },
  { label: 'Plinko', icon: Flame, color: 'text-pink-200 border-pink-300/30 bg-pink-500/20' },
  { label: 'Bom Hẹn Giờ', icon: Bomb, color: 'text-rose-200 border-rose-300/30 bg-rose-500/20' },
  { label: 'Thiên Thạch', icon: Sparkles, color: 'text-sky-200 border-sky-300/30 bg-sky-500/20' },
  { label: 'Đấu Trường 1v1', icon: Swords, color: 'text-orange-200 border-orange-300/30 bg-orange-500/20' },
  { label: 'Xí Ngầu', icon: Trophy, color: 'text-yellow-200 border-yellow-300/30 bg-yellow-500/20' },
];

export const Home: React.FC = () => {
  const context = useOutletContext<LayoutContextType>();
  const [members, setMembers] = React.useState(() => loadMembersFromStorage());
  const [announcements, setAnnouncements] = React.useState<Announcement[]>(() =>
    loadAnnouncementsFromStorage()
  );

  React.useEffect(() => {
    fetchMembersFromSupabase().then(setMembers);
    fetchAnnouncementsFromSupabase().then(setAnnouncements);
  }, []);

  const bcsMembers = members.filter(
    (m) =>
      m.role.includes('Lớp trưởng') ||
      m.role.includes('Bí thư') ||
      m.role.includes('Lớp phó')
  );

  const latestAnnouncements = announcements.slice(0, 3);

  return (
    <div className="space-y-6 pb-8">
      {/* ================= ROW 1: HERO BENTO + TKB HÔM NAY ================= */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Hero Card (Col 7) */}
        <div className="lg:col-span-7 glass-panel rounded-3xl p-6 sm:p-8 lg:p-9 relative overflow-hidden flex flex-col justify-between gap-7">
          {/* Decorative Ambient Aurora Orbs */}
          <div className="pointer-events-none absolute -top-24 -right-24 w-72 h-72 rounded-full bg-blue-500/15 dark:bg-blue-500/20 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 -left-20 w-64 h-64 rounded-full bg-cyan-400/15 dark:bg-indigo-500/20 blur-3xl" />

          <div className="relative z-10 space-y-5">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-blue-50/90 dark:bg-blue-500/15 border border-blue-200/80 dark:border-cyan-400/25 text-blue-700 dark:text-cyan-300 text-xs font-semibold shadow-sm">
              <GraduationCap className="w-3.5 h-3.5" />
              <span>THPT Cát Tiên • Năm học 2026 – 2027</span>
            </div>

            <div className="space-y-2">
              <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl xl:text-[3.4rem] font-extrabold tracking-tight leading-[1.1] text-slate-900 dark:text-white">
                Tập thể{' '}
                <span className="gradient-text-hero">11A10</span>
                <br />
                Gắn kết &amp; Vươn xa
              </h1>
            </div>

            <p className="text-slate-600 dark:text-slate-300 text-sm sm:text-base leading-relaxed max-w-xl">
              Cổng thông tin số thế hệ mới của lớp 11A10: theo dõi thời khóa biểu thời gian thực, thông báo nhanh, kỷ yếu ảnh và đấu trường 10 mini game gọi tên cực chất.
            </p>

            <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 pt-1">
              <Link to="/thoi-khoa-bieu">
                <GlassButton
                  size="default"
                  variant="primary"
                  contentClassName="flex items-center gap-2 text-sm font-semibold text-white"
                >
                  <Calendar className="w-4 h-4" />
                  <span>Thời khóa biểu</span>
                </GlassButton>
              </Link>

              <Link to="/vong-quay">
                <GlassButton
                  size="default"
                  variant="secondary"
                  contentClassName="flex items-center gap-2 text-sm font-semibold"
                >
                  <Gamepad2 className="w-4 h-4 text-indigo-600 dark:text-cyan-300" />
                  <span>Đấu trường 10 Game</span>
                </GlassButton>
              </Link>

              <GlassButton
                size="default"
                variant="default"
                onClick={() => context?.openLottery?.()}
                contentClassName="flex items-center gap-2 text-sm font-semibold"
              >
                <Dices className="w-4 h-4 text-amber-500" />
                <span>Bốc thăm nhanh</span>
              </GlassButton>
            </div>
          </div>

          {/* Elevated KPI Strip */}
          <div className="relative z-10 grid grid-cols-3 gap-2.5 sm:gap-3 pt-5 border-t border-slate-200/80 dark:border-white/10">
            <div className="p-3 rounded-2xl bg-slate-50/80 dark:bg-white/[0.04] border border-slate-200/60 dark:border-white/[0.07]">
              <div className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400 mb-1">
                <Users className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                <span className="text-[11px] font-medium">Sĩ số</span>
              </div>
              <p className="font-display text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white leading-none">
                {members.length}
              </p>
            </div>

            <div className="p-3 rounded-2xl bg-slate-50/80 dark:bg-white/[0.04] border border-slate-200/60 dark:border-white/[0.07]">
              <div className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400 mb-1">
                <Award className="w-3.5 h-3.5 text-indigo-600 dark:text-cyan-300" />
                <span className="text-[11px] font-medium">Cán sự</span>
              </div>
              <p className="font-display text-xl sm:text-2xl font-extrabold text-blue-600 dark:text-cyan-300 leading-none">
                {bcsMembers.length || 4}
              </p>
            </div>

            <div className="p-3 rounded-2xl bg-slate-50/80 dark:bg-white/[0.04] border border-slate-200/60 dark:border-white/[0.07]">
              <div className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400 mb-1">
                <Bell className="w-3.5 h-3.5 text-amber-500 dark:text-amber-400" />
                <span className="text-[11px] font-medium">Bản tin</span>
              </div>
              <p className="font-display text-xl sm:text-2xl font-extrabold text-amber-600 dark:text-amber-400 leading-none">
                {announcements.length}
              </p>
            </div>
          </div>
        </div>

        {/* Live Today's Timetable Bento (Col 5) */}
        <div className="lg:col-span-5 flex items-stretch">
          <ClassHeroShowcase onOpenLottery={() => context?.openLottery?.()} />
        </div>
      </section>

      {/* ================= ROW 2: FUTURISTIC MINI GAME ARENA BANNER ================= */}
      <section className="relative rounded-3xl overflow-hidden border border-indigo-400/30 dark:border-cyan-400/25 shadow-[0_18px_46px_-18px_rgba(37,99,235,0.45)] dark:shadow-[0_22px_54px_-18px_rgba(6,182,212,0.28)]">
        {/* Vibrant cyber mesh background */}
        <div className="absolute inset-0 bg-gradient-to-br from-[#0f172a] via-[#1e1b4b] to-[#083344]" />
        <div className="absolute -top-20 -right-16 w-80 h-80 rounded-full bg-cyan-400/25 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 left-1/4 w-72 h-72 rounded-full bg-indigo-500/30 blur-3xl pointer-events-none" />
        <div
          className="absolute inset-0 opacity-20 pointer-events-none"
          style={{
            backgroundImage:
              'linear-gradient(rgba(148,163,184,0.25) 1px, transparent 1px), linear-gradient(90deg, rgba(148,163,184,0.25) 1px, transparent 1px)',
            backgroundSize: '32px 32px',
          }}
        />

        <div className="relative z-10 p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-4 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-400/15 border border-cyan-300/30 text-cyan-200 text-[11px] font-mono font-bold tracking-wider uppercase">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Arcade Hub • 10 Mini Game Gọi Tên</span>
            </div>

            <div className="space-y-1.5">
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
                Đấu Trường Mini Game 11A10
              </h2>
              <p className="text-slate-300 text-xs sm:text-sm leading-relaxed">
                Gọi tên kiểm tra bài cũ chưa bao giờ kịch tính đến thế! Chọn ngẫu nhiên qua 10 chế độ tương tác mượt mà, hiệu ứng neon sắc nét, âm thanh sống động.
              </p>
            </div>

            {/* Game Chips Preview */}
            <div className="flex flex-wrap gap-1.5 sm:gap-2">
              {ARENA_GAME_CHIPS.map((chip) => {
                const Icon = chip.icon;
                return (
                  <span
                    key={chip.label}
                    className={cn(
                      'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[11px] font-semibold backdrop-blur-sm',
                      chip.color
                    )}
                  >
                    <Icon className="w-3 h-3" />
                    {chip.label}
                  </span>
                );
              })}
            </div>
          </div>

          <div className="shrink-0 flex flex-col sm:flex-row lg:flex-col items-stretch sm:items-center lg:items-end gap-3">
            <Link to="/vong-quay" className="w-full sm:w-auto">
              <button
                type="button"
                className="group w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-2xl bg-gradient-to-r from-cyan-400 via-blue-500 to-indigo-500 hover:from-cyan-300 hover:via-blue-400 hover:to-indigo-400 text-white font-bold text-sm shadow-[0_10px_30px_-8px_rgba(34,211,238,0.6)] transition-all duration-200 hover:-translate-y-0.5 active:scale-95 cursor-pointer"
              >
                <Gamepad2 className="w-5 h-5" />
                <span>Vào Đấu Trường Ngay</span>
                <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
              </button>
            </Link>
            <span className="text-[11px] font-mono text-cyan-200/80 text-center lg:text-right">
              Miễn phí • Không cần đăng nhập
            </span>
          </div>
        </div>
      </section>

      {/* ================= ROW 3: THÔNG BÁO + KHÁM PHÁ NHANH ================= */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Latest Announcements (Col 7) */}
        <div className="lg:col-span-7 glass-panel rounded-3xl p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-amber-100 dark:bg-amber-500/15 border border-amber-200/70 dark:border-amber-400/25 text-amber-600 dark:text-amber-400 flex items-center justify-center">
                <Bell className="w-4 h-4" />
              </div>
              <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white tracking-tight">
                Thông báo mới nhất
              </h2>
            </div>
            <Link
              to="/thong-bao"
              className="text-xs font-semibold text-blue-600 dark:text-cyan-300 hover:underline inline-flex items-center gap-1"
            >
              <span>Xem tất cả</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="space-y-2.5">
            {latestAnnouncements.length === 0 ? (
              <p className="text-sm text-slate-500 dark:text-slate-400 py-6 text-center">
                Chưa có thông báo mới.
              </p>
            ) : (
              latestAnnouncements.map((item) => (
                <Link
                  key={item.id}
                  to={`/thong-bao/${item.id}`}
                  className="group block p-3.5 rounded-2xl bg-slate-50/90 dark:bg-white/[0.04] hover:bg-blue-50/80 dark:hover:bg-white/[0.08] border border-slate-200/70 dark:border-white/[0.06] hover:border-blue-300/70 dark:hover:border-white/15 transition-all"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-semibold text-sm text-slate-900 dark:text-white group-hover:text-blue-700 dark:group-hover:text-cyan-200 transition-colors line-clamp-1">
                        {item.title}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                        {item.authorName} •{' '}
                        {new Date(item.createdAt).toLocaleDateString('vi-VN')}
                      </p>
                    </div>
                    {item.priority === 'urgent' && (
                      <span className="shrink-0 px-2.5 py-0.5 rounded-full bg-rose-100 dark:bg-rose-500/20 text-rose-700 dark:text-rose-300 text-[10px] font-bold uppercase tracking-wide">
                        Gấp
                      </span>
                    )}
                  </div>
                </Link>
              ))
            )}
          </div>
        </div>

        {/* Quick Shortcuts Bento (Col 5) */}
        <div className="lg:col-span-5 glass-panel rounded-3xl p-6 space-y-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-blue-100 dark:bg-blue-500/15 border border-blue-200/70 dark:border-blue-400/25 text-blue-600 dark:text-cyan-300 flex items-center justify-center">
              <Sparkles className="w-4 h-4" />
            </div>
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white tracking-tight">
              Khám phá nhanh
            </h2>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Link
              to="/thanh-vien"
              className="group p-4 rounded-2xl bg-slate-50/90 dark:bg-white/[0.04] hover:bg-blue-50 dark:hover:bg-blue-500/10 border border-slate-200/70 dark:border-white/[0.06] hover:border-blue-300/70 dark:hover:border-blue-400/30 transition-all space-y-2.5"
            >
              <div className="w-9 h-9 rounded-xl bg-blue-100/80 dark:bg-blue-500/15 flex items-center justify-center text-blue-600 dark:text-blue-400 group-hover:scale-105 transition-transform">
                <Users className="w-4 h-4" />
              </div>
              <div>
                <p className="text-sm font-bold text-slate-900 dark:text-white">Thành viên</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">{members.length} học sinh</p>
              </div>
            </Link>

            <Link
              to="/thu-vien"
              className="group p-4 rounded-2xl bg-slate-50/90 dark:bg-white/[0.04] hover:bg-emerald-50 dark:hover:bg-emerald-500/10 border border-slate-200/70 dark:border-white/[0.06] hover:border-emerald-300/70 dark:hover:border-emerald-400/30 transition-all space-y-2.5"
            >
              <div className="w-9 h-9 rounded-xl bg-emerald-100/80 dark:bg-emerald-500/15 flex items-center justify-center text-emerald-600 dark:text-emerald-400 group-hover:scale-105 transition-transform">
                <ImageIcon className="w-4 h-4" />
              </div>
              <div>
                <p className="text-sm font-bold text-slate-900 dark:text-white">Kỷ yếu &amp; Ảnh</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">Khoảnh khắc lớp</p>
              </div>
            </Link>

            <Link
              to="/vong-quay"
              className="group p-4 rounded-2xl bg-slate-50/90 dark:bg-white/[0.04] hover:bg-amber-50 dark:hover:bg-amber-500/10 border border-slate-200/70 dark:border-white/[0.06] hover:border-amber-300/70 dark:hover:border-amber-400/30 transition-all space-y-2.5"
            >
              <div className="w-9 h-9 rounded-xl bg-amber-100/80 dark:bg-amber-500/15 flex items-center justify-center text-amber-600 dark:text-amber-400 group-hover:scale-105 transition-transform">
                <Gamepad2 className="w-4 h-4" />
              </div>
              <div>
                <p className="text-sm font-bold text-slate-900 dark:text-white">10 Mini Game</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">Gọi tên cực vui</p>
              </div>
            </Link>

            <a
              href="https://www.tiktok.com/@11a10bomaylanhat"
              target="_blank"
              rel="noopener noreferrer"
              className="group p-4 rounded-2xl bg-slate-50/90 dark:bg-white/[0.04] hover:bg-pink-50 dark:hover:bg-pink-500/10 border border-slate-200/70 dark:border-white/[0.06] hover:border-pink-300/70 dark:hover:border-pink-400/30 transition-all space-y-2.5"
            >
              <div className="w-9 h-9 rounded-xl bg-pink-100/80 dark:bg-pink-500/15 flex items-center justify-center text-pink-600 dark:text-pink-400 group-hover:scale-105 transition-transform">
                <ExternalLink className="w-4 h-4" />
              </div>
              <div>
                <p className="text-sm font-bold text-slate-900 dark:text-white">TikTok lớp</p>
                <p className="text-xs text-slate-500 dark:text-slate-400 truncate">@11a10bomaylanhat</p>
              </div>
            </a>
          </div>
        </div>
      </section>

      {/* ================= ROW 4: BAN CÁN SỰ LỚP 11A10 ================= */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
              Ban Cán Sự Lớp 11A10
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Đội ngũ nòng cốt đồng hành cùng tập thể trong năm học 2026 – 2027
            </p>
          </div>
          <Link to="/thanh-vien">
            <GlassButton
              size="sm"
              variant="secondary"
              contentClassName="flex items-center gap-1.5 text-xs font-semibold"
            >
              <span>Xem tất cả</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </GlassButton>
          </Link>
        </div>

        {bcsMembers.length === 0 ? (
          <div className="glass-panel rounded-3xl p-6 text-center text-sm text-slate-600 dark:text-slate-300">
            Ban cán sự lớp 11A10 chưa được gắn chức vụ trong danh sách thành viên.{' '}
            <Link to="/thanh-vien" className="text-blue-600 dark:text-cyan-300 hover:underline font-medium">
              Xem toàn bộ {members.length} học sinh
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {bcsMembers.slice(0, 4).map((member) => (
              <HoloTiltCard
                key={member.id}
                className="p-5 text-center"
                glowColor="rgba(56, 189, 248, 0.22)"
              >
                <div className="space-y-3">
                  <div className="relative inline-block mx-auto">
                    <div
                      className={cn(
                        'w-16 h-16 rounded-2xl bg-gradient-to-tr text-white font-black text-lg flex items-center justify-center shadow-md select-none px-1 tracking-tight ring-4 ring-white/80 dark:ring-white/10',
                        getAvatarGradient(member.fullName)
                      )}
                    >
                      <span className="truncate max-w-full text-white">{getGivenName(member.fullName)}</span>
                    </div>
                  </div>

                  <div>
                    <h3 className="font-display font-bold text-base text-slate-900 dark:text-white">
                      {member.fullName}
                    </h3>
                    <span className="inline-block mt-1 px-2.5 py-0.5 rounded-full bg-blue-50 dark:bg-blue-500/15 border border-blue-200/70 dark:border-blue-400/25 text-xs font-semibold text-blue-700 dark:text-cyan-300">
                      {member.role}
                    </span>
                  </div>

                  {member.quote && member.quote.trim() && (
                    <p className="text-xs text-slate-500 dark:text-slate-400 italic line-clamp-2 px-1">
                      &ldquo;{member.quote}&rdquo;
                    </p>
                  )}

                  <div className="pt-3 border-t border-slate-200/80 dark:border-white/10 flex items-center justify-between text-xs font-mono text-slate-500 dark:text-slate-400">
                    <span>{member.birthDate}</span>
                    <span className="text-slate-700 dark:text-slate-200 font-bold">11A10</span>
                  </div>
                </div>
              </HoloTiltCard>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};

export default Home;

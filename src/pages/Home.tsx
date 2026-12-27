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
  Crown,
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
  ShieldCheck,
  Hand,
  Ticket,
} from 'lucide-react';
import { getGivenName, getAvatarGradient } from '@/utils/nameUtils';
import { cn } from '@/utils/cn';
import { Announcement } from '@/types';

interface LayoutContextType {
  openLottery: () => void;
}

const ARENA_GAME_CHIPS = [
  { id: 'wheel', label: 'Vòng Quay', icon: CircleDot, color: 'text-amber-200 border-amber-400/35 bg-amber-500/15 hover:bg-amber-500/25' },
  { id: 'flick', label: 'Quay Vuốt Tay', icon: Hand, color: 'text-violet-200 border-violet-400/35 bg-violet-500/15 hover:bg-violet-500/25' },
  { id: 'scratch', label: 'Thẻ Cào 11A10', icon: Ticket, color: 'text-amber-100 border-amber-300/40 bg-orange-500/20 hover:bg-orange-500/30' },
  { id: 'duck', label: 'Đua Vịt', icon: Zap, color: 'text-yellow-200 border-yellow-400/35 bg-yellow-500/15 hover:bg-yellow-500/25' },
  { id: 'slot', label: 'Máy Xèng', icon: Dices, color: 'text-orange-200 border-orange-400/35 bg-orange-500/15 hover:bg-orange-500/25' },
  { id: 'card', label: 'Lật Bài', icon: Sparkles, color: 'text-rose-200 border-rose-400/35 bg-rose-500/15 hover:bg-rose-500/25' },
  { id: 'ufo', label: 'UFO', icon: Rocket, color: 'text-emerald-200 border-emerald-400/35 bg-emerald-500/15 hover:bg-emerald-500/25' },
  { id: 'plinko', label: 'Plinko', icon: Flame, color: 'text-pink-200 border-pink-400/35 bg-pink-500/15 hover:bg-pink-500/25' },
  { id: 'bomb', label: 'Bom Hẹn Giờ', icon: Bomb, color: 'text-red-200 border-red-400/35 bg-red-500/15 hover:bg-red-500/25' },
  { id: 'meteor', label: 'Thiên Thạch', icon: Sparkles, color: 'text-sky-200 border-sky-400/35 bg-sky-500/15 hover:bg-sky-500/25' },
  { id: 'bracket', label: 'Đấu Trường 1v1', icon: Swords, color: 'text-amber-100 border-amber-300/35 bg-red-600/20 hover:bg-red-600/30' },
  { id: 'dice', label: 'Xí Ngầu', icon: Trophy, color: 'text-yellow-100 border-yellow-300/35 bg-amber-600/20 hover:bg-amber-600/30' },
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
      {/* ================= ROW 1: VIP VARSITY HERO + LIVE RADAR ================= */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Hero Card (Col 7) */}
        <div className="lg:col-span-7 glass-panel rounded-3xl p-6 sm:p-8 lg:p-9 relative overflow-hidden flex flex-col justify-between gap-7">
          {/* Subtle Warm Crimson & Gold Aura */}
          <div className="pointer-events-none absolute -top-24 -right-24 w-72 h-72 rounded-full bg-red-500/[0.10] dark:bg-red-600/20 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 -left-20 w-64 h-64 rounded-full bg-amber-400/[0.12] dark:bg-amber-500/15 blur-3xl" />

          <div className="relative z-10 space-y-5">
            {/* Top Identity Bar with 11A10 Tiger Crest Medallion */}
            <div className="flex items-center justify-between gap-4">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full varsity-badge-pill text-red-800 dark:text-amber-300 text-xs font-semibold shadow-sm">
                <Crown className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                <span>THPT Cát Tiên • Niên khóa 2026 – 2027</span>
              </div>

              <div className="hidden sm:flex items-center gap-2 px-2.5 py-1 rounded-full bg-stone-100/90 dark:bg-white/[0.05] border border-stone-200/80 dark:border-white/10 text-[10px] font-mono font-bold tracking-wider uppercase text-stone-600 dark:text-stone-300">
                <ShieldCheck className="w-3.5 h-3.5 text-red-600 dark:text-amber-400" />
                <span>VIP EDITION</span>
              </div>
            </div>

            {/* Expressive Headline + Framed Class Tiger Emblem */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
              <div className="space-y-3 min-w-0 flex-1">
                <h1 className="font-display text-3xl sm:text-4xl lg:text-[2.85rem] xl:text-[3.35rem] font-extrabold tracking-tight leading-[1.06] text-stone-950 dark:text-white">
                  Bản lĩnh{' '}
                  <span className="gradient-text-hero">11A10</span>
                  <br />
                  <span className="font-serif italic font-bold text-red-800 dark:text-amber-300">
                    Gắn kết &amp; Vươn xa
                  </span>
                </h1>

                <p className="text-stone-600 dark:text-stone-300 text-sm sm:text-base leading-relaxed max-w-xl">
                  Không gian số độc quyền của tập thể 11A10 — cập nhật thời khóa biểu theo từng tiết học thực tế, bảng tin lớp, hồ sơ thành viên và đấu trường 10 mini game gọi tên không đụng hàng.
                </p>
              </div>

              {/* Signature Framed Mascot Crest */}
              <div className="hidden md:flex shrink-0 flex-col items-center gap-2">
                <div className="relative group">
                  <div className="absolute -inset-2 rounded-3xl bg-gradient-to-tr from-red-600/35 via-orange-500/25 to-amber-400/35 blur-lg opacity-75 group-hover:opacity-100 transition duration-500" />
                  <div className="relative w-28 h-28 xl:w-32 xl:h-32 rounded-2xl overflow-hidden border-2 border-amber-500/50 dark:border-amber-400/45 bg-[#FBF8F3] shadow-xl">
                    <img
                      src="/logo-11a10.jpg"
                      alt="Huy hiệu linh vật Hổ 11A10 - Gắn kết và Vươn xa"
                      width={128}
                      height={128}
                      fetchPriority="high"
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  </div>
                </div>
                <span className="font-mono text-[10px] font-bold tracking-widest uppercase text-red-800 dark:text-amber-300">
                  TỰ HÀO 11A10
                </span>
              </div>
            </div>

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
                  <Gamepad2 className="w-4 h-4 text-red-700 dark:text-amber-300" />
                  <span>Đấu trường 12 Game</span>
                </GlassButton>
              </Link>

              <GlassButton
                size="default"
                variant="outline"
                onClick={() => context?.openLottery?.()}
                contentClassName="flex items-center gap-2 text-sm font-semibold"
              >
                <Dices className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                <span>Bốc thăm nhanh</span>
              </GlassButton>
            </div>
          </div>

          {/* Elevated Tabular KPI Strip */}
          <div className="relative z-10 grid grid-cols-3 gap-2 sm:gap-3 pt-5 border-t border-stone-200/80 dark:border-white/10">
            <div className="p-2.5 sm:p-3 rounded-2xl bg-stone-50/90 dark:bg-white/[0.035] border border-stone-200/70 dark:border-white/[0.07]">
              <div className="flex items-center gap-1 sm:gap-1.5 text-stone-500 dark:text-stone-400 mb-1">
                <Users className="w-3.5 h-3.5 text-red-700 dark:text-rose-400 shrink-0" />
                <span className="text-[10.5px] sm:text-[11px] font-medium whitespace-nowrap">Sĩ số lớp</span>
              </div>
              <p className="font-display tabular-nums text-xl sm:text-2xl font-extrabold text-stone-900 dark:text-white leading-none">
                {members.length}
              </p>
            </div>

            <div className="p-2.5 sm:p-3 rounded-2xl bg-stone-50/90 dark:bg-white/[0.035] border border-stone-200/70 dark:border-white/[0.07]">
              <div className="flex items-center gap-1 sm:gap-1.5 text-stone-500 dark:text-stone-400 mb-1">
                <Award className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
                <span className="text-[10.5px] sm:text-[11px] font-medium whitespace-nowrap">Ban cán sự</span>
              </div>
              <p className="font-display tabular-nums text-xl sm:text-2xl font-extrabold text-red-700 dark:text-amber-300 leading-none">
                {bcsMembers.length || 4}
              </p>
            </div>

            <div className="p-2.5 sm:p-3 rounded-2xl bg-stone-50/90 dark:bg-white/[0.035] border border-stone-200/70 dark:border-white/[0.07]">
              <div className="flex items-center gap-1 sm:gap-1.5 text-stone-500 dark:text-stone-400 mb-1">
                <Bell className="w-3.5 h-3.5 text-orange-600 dark:text-orange-400 shrink-0" />
                <span className="text-[10.5px] sm:text-[11px] font-medium whitespace-nowrap">Bản tin</span>
              </div>
              <p className="font-display tabular-nums text-xl sm:text-2xl font-extrabold text-amber-700 dark:text-amber-400 leading-none">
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

      {/* ================= ROW 2: OBSIDIAN & GOLD VIP ARENA STAGE ================= */}
      <section
        data-keep-white="true"
        className="relative rounded-3xl overflow-hidden border border-amber-500/30 dark:border-amber-400/25 shadow-[0_22px_54px_-18px_rgba(120,53,15,0.35)] dark:shadow-[0_24px_60px_-18px_rgba(0,0,0,0.9)]"
      >
        {/* Obsidian Velvet + Crimson Ember backdrop */}
        <div className="absolute inset-0 bg-gradient-to-br from-[#0F0D12] via-[#1C1116] to-[#1A130D]" />
        <div className="absolute -top-24 -right-16 w-80 h-80 rounded-full bg-amber-500/20 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 left-1/4 w-72 h-72 rounded-full bg-red-600/25 blur-3xl pointer-events-none" />
        <div
          className="absolute inset-0 opacity-20 pointer-events-none"
          style={{
            backgroundImage:
              'linear-gradient(rgba(245,158,11,0.18) 1px, transparent 1px), linear-gradient(90deg, rgba(245,158,11,0.18) 1px, transparent 1px)',
            backgroundSize: '34px 34px',
          }}
        />

        <div className="relative z-10 p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-4 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-400/15 border border-amber-300/30 text-amber-200 text-[11px] font-mono font-bold tracking-wider uppercase">
              <Sparkles className="w-3.5 h-3.5" />
              <span>11A10 Arena • 12 Chế Độ Gọi Tên Độc Quyền</span>
            </div>

            <div className="space-y-1.5">
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
                Đấu Trường Mini Game 11A10
              </h2>
              <p className="text-stone-300 text-xs sm:text-sm leading-relaxed">
                Chọn bất kỳ chế độ nào bên dưới để nhảy thẳng vào trận đấu gọi tên kiểm tra bài cũ — mượt mà trên cả điện thoại lẫn Tivi lớp học.
              </p>
            </div>

            {/* Interactive Game Chips */}
            <div className="flex flex-wrap gap-1.5 sm:gap-2">
              {ARENA_GAME_CHIPS.map((chip) => {
                const Icon = chip.icon;
                return (
                  <Link
                    key={chip.id}
                    to={`/vong-quay?game=${chip.id}`}
                    className={cn(
                      'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-[11px] font-semibold backdrop-blur-sm transition-all duration-150 hover:-translate-y-0.5',
                      chip.color
                    )}
                  >
                    <Icon className="w-3 h-3" />
                    <span>{chip.label}</span>
                  </Link>
                );
              })}
            </div>
          </div>

          <div className="shrink-0 flex flex-col sm:flex-row lg:flex-col items-stretch sm:items-center lg:items-end gap-3">
            <Link to="/vong-quay" className="w-full sm:w-auto">
              <button
                type="button"
                className="group w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-2xl bg-gradient-to-r from-red-600 via-orange-600 to-amber-500 hover:from-red-500 hover:via-orange-500 hover:to-amber-400 text-white font-bold text-sm shadow-[0_12px_32px_-8px_rgba(234,88,12,0.65)] transition-all duration-200 hover:-translate-y-0.5 active:scale-95 cursor-pointer"
              >
                <Gamepad2 className="w-5 h-5" />
                <span>Mở Đấu Trường</span>
                <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
              </button>
            </Link>
            <span className="text-[11px] font-mono text-amber-200/80 text-center lg:text-right">
              Chế độ chiếu Tivi • Không cần đăng nhập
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
              <div className="w-9 h-9 rounded-xl bg-amber-100 dark:bg-amber-500/15 border border-amber-200/80 dark:border-amber-400/25 text-amber-700 dark:text-amber-400 flex items-center justify-center">
                <Bell className="w-4 h-4" />
              </div>
              <h2 className="font-display text-lg font-bold text-stone-900 dark:text-white tracking-tight">
                Thông báo mới nhất
              </h2>
            </div>
            <Link
              to="/thong-bao"
              className="text-xs font-semibold text-red-700 dark:text-amber-300 hover:underline inline-flex items-center gap-1"
            >
              <span>Xem tất cả</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="space-y-2.5">
            {latestAnnouncements.length === 0 ? (
              <p className="text-sm text-stone-500 dark:text-stone-400 py-6 text-center">
                Chưa có thông báo mới.
              </p>
            ) : (
              latestAnnouncements.map((item) => (
                <article key={item.id}>
                  <Link
                    to={`/thong-bao/${item.id}`}
                    className="group block p-3.5 rounded-2xl bg-stone-50/90 dark:bg-white/[0.04] hover:bg-red-50/60 dark:hover:bg-white/[0.08] border border-stone-200/75 dark:border-white/[0.06] hover:border-red-300/70 dark:hover:border-amber-400/25 transition-all"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h3 className="font-semibold text-sm text-stone-900 dark:text-white group-hover:text-red-700 dark:group-hover:text-amber-300 transition-colors line-clamp-1">
                          {item.title}
                        </h3>
                        <p className="text-xs text-stone-500 dark:text-stone-400 mt-1">
                          {item.authorName} •{' '}
                          <time dateTime={new Date(item.createdAt).toISOString()}>
                            {new Date(item.createdAt).toLocaleDateString('vi-VN')}
                          </time>
                        </p>
                      </div>
                      {item.priority === 'urgent' && (
                        <span className="shrink-0 px-2.5 py-0.5 rounded-full bg-rose-100 dark:bg-rose-500/20 text-rose-700 dark:text-rose-300 text-[10px] font-bold uppercase tracking-wide">
                          Khẩn
                        </span>
                      )}
                    </div>
                  </Link>
                </article>
              ))
            )}
          </div>
        </div>

        {/* Quick Shortcuts Bento (Col 5) */}
        <div className="lg:col-span-5 glass-panel rounded-3xl p-6 space-y-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-red-50 dark:bg-red-500/15 border border-red-200/80 dark:border-red-400/25 text-red-700 dark:text-rose-300 flex items-center justify-center">
              <Sparkles className="w-4 h-4" />
            </div>
            <h2 className="font-display text-lg font-bold text-stone-900 dark:text-white tracking-tight">
              Khám phá nhanh
            </h2>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Link
              to="/thanh-vien"
              className="group p-4 rounded-2xl bg-stone-50/90 dark:bg-white/[0.04] hover:bg-red-50/80 dark:hover:bg-red-500/10 border border-stone-200/75 dark:border-white/[0.06] hover:border-red-300/70 dark:hover:border-red-400/30 transition-all space-y-2.5"
            >
              <div className="w-9 h-9 rounded-xl bg-red-100/80 dark:bg-red-500/15 flex items-center justify-center text-red-700 dark:text-rose-400 group-hover:scale-105 transition-transform">
                <Users className="w-4 h-4" />
              </div>
              <div>
                <p className="text-sm font-bold text-stone-900 dark:text-white">Thành viên</p>
                <p className="text-xs text-stone-500 dark:text-stone-400 tabular-nums">{members.length} học sinh</p>
              </div>
            </Link>

            <Link
              to="/thu-vien"
              className="group p-4 rounded-2xl bg-stone-50/90 dark:bg-white/[0.04] hover:bg-emerald-50/80 dark:hover:bg-emerald-500/10 border border-stone-200/75 dark:border-white/[0.06] hover:border-emerald-300/70 dark:hover:border-emerald-400/30 transition-all space-y-2.5"
            >
              <div className="w-9 h-9 rounded-xl bg-emerald-100/80 dark:bg-emerald-500/15 flex items-center justify-center text-emerald-700 dark:text-emerald-400 group-hover:scale-105 transition-transform">
                <ImageIcon className="w-4 h-4" />
              </div>
              <div>
                <p className="text-sm font-bold text-stone-900 dark:text-white">Kỷ yếu &amp; Ảnh</p>
                <p className="text-xs text-stone-500 dark:text-stone-400">Khoảnh khắc lớp</p>
              </div>
            </Link>

            <Link
              to="/vong-quay"
              className="group p-4 rounded-2xl bg-stone-50/90 dark:bg-white/[0.04] hover:bg-amber-50/80 dark:hover:bg-amber-500/10 border border-stone-200/75 dark:border-white/[0.06] hover:border-amber-300/70 dark:hover:border-amber-400/30 transition-all space-y-2.5"
            >
              <div className="w-9 h-9 rounded-xl bg-amber-100/80 dark:bg-amber-500/15 flex items-center justify-center text-amber-700 dark:text-amber-400 group-hover:scale-105 transition-transform">
                <Gamepad2 className="w-4 h-4" />
              </div>
              <div>
                <p className="text-sm font-bold text-stone-900 dark:text-white">10 Mini Game</p>
                <p className="text-xs text-stone-500 dark:text-stone-400">Gọi tên cực vui</p>
              </div>
            </Link>

            <a
              href="https://www.tiktok.com/@11a10bomaylanhat"
              target="_blank"
              rel="noopener noreferrer"
              className="group p-4 rounded-2xl bg-stone-50/90 dark:bg-white/[0.04] hover:bg-rose-50/80 dark:hover:bg-rose-500/10 border border-stone-200/75 dark:border-white/[0.06] hover:border-rose-300/70 dark:hover:border-rose-400/30 transition-all space-y-2.5"
            >
              <div className="w-9 h-9 rounded-xl bg-rose-100/80 dark:bg-rose-500/15 flex items-center justify-center text-rose-700 dark:text-rose-400 group-hover:scale-105 transition-transform">
                <ExternalLink className="w-4 h-4" />
              </div>
              <div>
                <p className="text-sm font-bold text-stone-900 dark:text-white">TikTok lớp</p>
                <p className="text-xs text-stone-500 dark:text-stone-400 truncate">@11a10bomaylanhat</p>
              </div>
            </a>
          </div>
        </div>
      </section>

      {/* ================= ROW 4: BAN CÁN SỰ LỚP 11A10 ================= */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-xl sm:text-2xl font-extrabold text-stone-900 dark:text-white tracking-tight">
              Ban Cán Sự Lớp 11A10
            </h2>
            <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5">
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
          <div className="glass-panel rounded-3xl p-6 text-center text-sm text-stone-600 dark:text-stone-300">
            Ban cán sự lớp 11A10 chưa được gắn chức vụ trong danh sách thành viên.{' '}
            <Link to="/thanh-vien" className="text-red-700 dark:text-amber-300 hover:underline font-medium">
              Xem toàn bộ {members.length} học sinh
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {bcsMembers.slice(0, 4).map((member) => (
              <HoloTiltCard
                key={member.id}
                className="p-5 text-center"
                glowColor="rgba(217, 119, 6, 0.24)"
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
                    <h3 className="font-display font-bold text-base text-stone-900 dark:text-white">
                      {member.fullName}
                    </h3>
                    <span className="inline-block mt-1 px-2.5 py-0.5 rounded-full varsity-badge-pill text-xs font-semibold text-red-800 dark:text-amber-300">
                      {member.role}
                    </span>
                  </div>

                  {member.quote && member.quote.trim() && (
                    <p className="font-serif italic text-xs text-stone-500 dark:text-stone-400 line-clamp-2 px-1">
                      &ldquo;{member.quote}&rdquo;
                    </p>
                  )}

                  <div className="pt-3 border-t border-stone-200/80 dark:border-white/10 flex items-center justify-between text-xs font-mono text-stone-500 dark:text-stone-400 tabular-nums">
                    <span>{member.birthDate}</span>
                    <span className="text-red-700 dark:text-amber-300 font-bold">11A10</span>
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

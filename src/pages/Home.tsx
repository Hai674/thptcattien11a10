import React from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import { loadMembersFromStorage, fetchMembersFromSupabase } from '@/services/memberService';
import {
  loadAnnouncementsFromStorage,
  fetchAnnouncementsFromSupabase,
} from '@/services/announcementService';
import { ClassHeroShowcase } from '@/components/common/ClassHeroShowcase';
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
} from 'lucide-react';
import { getGivenName, getAvatarGradient } from '@/utils/nameUtils';
import { cn } from '@/utils/cn';
import { Announcement } from '@/types';

interface LayoutContextType {
  openLottery: () => void;
}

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
      {/* ================= BENTO GRID ROW 1: HERO + TKB HÔM NAY ================= */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Bento Hero Card (Col 7) */}
        <div className="lg:col-span-7 glass-panel rounded-3xl p-6 sm:p-8 flex flex-col justify-between gap-6">
          <div className="space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 dark:bg-blue-500/15 border border-blue-200/70 dark:border-blue-400/25 text-blue-700 dark:text-blue-300 text-xs font-semibold">
              <GraduationCap className="w-3.5 h-3.5" />
              <span>THPT Cát Tiên • Năm học 2026 – 2027</span>
            </div>

            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight leading-[1.15] text-slate-900 dark:text-white">
              Tập thể <span className="text-blue-600 dark:text-blue-400">11A10</span>
              <br />
              Gắn kết &amp; vươn xa
            </h1>

            <p className="text-slate-600 dark:text-slate-300 text-sm sm:text-base leading-relaxed max-w-xl">
              Cổng thông tin chính thức của lớp 11A10: theo dõi thời khóa biểu hàng ngày, thông báo lớp, kỷ yếu ảnh và gọi tên ngẫu nhiên.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link to="/thoi-khoa-bieu">
                <GlassButton size="default" variant="primary">
                  <Calendar className="w-4 h-4" />
                  <span>Thời khóa biểu</span>
                </GlassButton>
              </Link>

              <GlassButton
                size="default"
                variant="default"
                onClick={() => context?.openLottery?.()}
              >
                <Dices className="w-4 h-4 text-amber-500" />
                <span>Bốc thăm may mắn</span>
              </GlassButton>
            </div>
          </div>

          {/* Quick stats strip */}
          <div className="grid grid-cols-3 gap-3 pt-5 border-t border-slate-200/80 dark:border-white/10">
            <div>
              <p className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white">
                {members.length}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">Học sinh</p>
            </div>
            <div>
              <p className="text-xl sm:text-2xl font-extrabold text-blue-600 dark:text-blue-400">
                {bcsMembers.length || 4}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">Ban cán sự</p>
            </div>
            <div>
              <p className="text-xl sm:text-2xl font-extrabold text-amber-600 dark:text-amber-400">
                {announcements.length}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">Thông báo</p>
            </div>
          </div>
        </div>

        {/* Today's Timetable Bento Card (Col 5) */}
        <div className="lg:col-span-5 flex items-stretch justify-center">
          <div className="w-full flex items-center justify-center">
            <ClassHeroShowcase />
          </div>
        </div>
      </section>

      {/* ================= BENTO GRID ROW 2: THÔNG BÁO + LỐI TẮT ================= */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Latest Announcements Bento Card (Col 7) */}
        <div className="lg:col-span-7 glass-panel rounded-3xl p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-amber-100 dark:bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center">
                <Bell className="w-4 h-4" />
              </div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white tracking-tight">
                Thông báo mới nhất
              </h2>
            </div>
            <Link to="/thong-bao" className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline inline-flex items-center gap-1">
              <span>Xem tất cả</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="space-y-2.5">
            {latestAnnouncements.length === 0 ? (
              <p className="text-sm text-slate-500 dark:text-slate-400 py-4 text-center">
                Chưa có thông báo mới.
              </p>
            ) : (
              latestAnnouncements.map((item) => (
                <Link
                  key={item.id}
                  to={`/thong-bao/${item.id}`}
                  className="block p-3.5 rounded-2xl bg-slate-50 dark:bg-white/[0.04] hover:bg-blue-50/70 dark:hover:bg-white/[0.08] border border-slate-200/70 dark:border-white/5 transition-colors"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-semibold text-sm text-slate-900 dark:text-white line-clamp-1">
                        {item.title}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                        {item.authorName} •{' '}
                        {new Date(item.createdAt).toLocaleDateString('vi-VN')}
                      </p>
                    </div>
                    {item.priority === 'urgent' && (
                      <span className="shrink-0 px-2 py-0.5 rounded-full bg-rose-100 dark:bg-rose-500/20 text-rose-700 dark:text-rose-300 text-[11px] font-semibold">
                        Gấp
                      </span>
                    )}
                  </div>
                </Link>
              ))
            )}
          </div>
        </div>

        {/* Quick Shortcuts Bento Card (Col 5) */}
        <div className="lg:col-span-5 glass-panel rounded-3xl p-6 space-y-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-blue-100 dark:bg-blue-500/15 text-blue-600 dark:text-blue-400 flex items-center justify-center">
              <Sparkles className="w-4 h-4" />
            </div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white tracking-tight">
              Khám phá nhanh
            </h2>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Link
              to="/thanh-vien"
              className="p-4 rounded-2xl bg-slate-50 dark:bg-white/[0.04] hover:bg-blue-50 dark:hover:bg-blue-500/10 border border-slate-200/70 dark:border-white/5 transition-colors space-y-2"
            >
              <Users className="w-5 h-5 text-blue-600 dark:text-blue-400" />
              <div>
                <p className="text-sm font-bold text-slate-900 dark:text-white">Thành viên</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">{members.length} bạn học sinh</p>
              </div>
            </Link>

            <Link
              to="/thu-vien"
              className="p-4 rounded-2xl bg-slate-50 dark:bg-white/[0.04] hover:bg-emerald-50 dark:hover:bg-emerald-500/10 border border-slate-200/70 dark:border-white/5 transition-colors space-y-2"
            >
              <ImageIcon className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
              <div>
                <p className="text-sm font-bold text-slate-900 dark:text-white">Kỷ yếu &amp; Ảnh</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">Khoảnh khắc lớp</p>
              </div>
            </Link>

            <Link
              to="/vong-quay"
              className="p-4 rounded-2xl bg-slate-50 dark:bg-white/[0.04] hover:bg-amber-50 dark:hover:bg-amber-500/10 border border-slate-200/70 dark:border-white/5 transition-colors space-y-2"
            >
              <Dices className="w-5 h-5 text-amber-600 dark:text-amber-400" />
              <div>
                <p className="text-sm font-bold text-slate-900 dark:text-white">Vòng quay</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">Gọi tên &amp; trò chơi</p>
              </div>
            </Link>

            <a
              href="https://www.tiktok.com/@11a10bomaylanhat"
              target="_blank"
              rel="noopener noreferrer"
              className="p-4 rounded-2xl bg-slate-50 dark:bg-white/[0.04] hover:bg-pink-50 dark:hover:bg-pink-500/10 border border-slate-200/70 dark:border-white/5 transition-colors space-y-2"
            >
              <ExternalLink className="w-5 h-5 text-pink-600 dark:text-pink-400" />
              <div>
                <p className="text-sm font-bold text-slate-900 dark:text-white">TikTok lớp</p>
                <p className="text-xs text-slate-500 dark:text-slate-400 truncate">@11a10bomaylanhat</p>
              </div>
            </a>
          </div>
        </div>
      </section>

      {/* ================= BAN CÁN SỰ LỚP 11A10 ================= */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
            Ban Cán Sự Lớp 11A10
          </h2>
          <Link to="/thanh-vien">
            <GlassButton size="sm" variant="secondary">
              <span>Xem tất cả</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </GlassButton>
          </Link>
        </div>

        {bcsMembers.length === 0 ? (
          <div className="glass-panel rounded-3xl p-6 text-center text-sm text-slate-600 dark:text-slate-300">
            Ban cán sự lớp 11A10 chưa được gắn chức vụ trong danh sách thành viên.{' '}
            <Link to="/thanh-vien" className="text-blue-600 dark:text-blue-400 hover:underline font-medium">
              Xem toàn bộ {members.length} học sinh
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {bcsMembers.slice(0, 4).map((member) => (
              <div
                key={member.id}
                className="glass-panel glass-card-hover rounded-3xl p-5 text-center space-y-3"
              >
                <div className="relative inline-block mx-auto">
                  <div
                    className={cn(
                      'w-16 h-16 rounded-2xl bg-gradient-to-tr text-white font-black text-lg flex items-center justify-center shadow-sm select-none px-1 tracking-tight',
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
                  <span className="inline-block mt-1 px-2.5 py-0.5 rounded-full bg-blue-50 dark:bg-blue-500/15 text-xs font-semibold text-blue-700 dark:text-blue-300">
                    {member.role}
                  </span>
                </div>

                {member.quote && member.quote.trim() && (
                  <p className="text-xs text-slate-500 dark:text-slate-400 italic line-clamp-2 px-1">
                    "{member.quote}"
                  </p>
                )}

                <div className="pt-3 border-t border-slate-200/80 dark:border-white/10 flex items-center justify-between text-xs font-mono text-slate-500 dark:text-slate-400">
                  <span>{member.birthDate}</span>
                  <span className="text-slate-700 dark:text-slate-300 font-semibold">11A10</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};

export default Home;

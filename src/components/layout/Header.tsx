import React, { useState, useRef, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { signOut } from '@/services/auth.service';
import { GlassButton } from '@/components/ui/glass-button';
import {
  Bell,
  User as UserIcon,
  LogOut,
  ShieldCheck,
  Menu,
  X,
  Dices,
  Gamepad2,
  Calendar,
  ChevronRight,
  Sun,
  Moon,
  Crown,
} from 'lucide-react';
import { toast } from 'sonner';
import { loadAnnouncementsFromStorage } from '@/services/announcementService';
import { cn } from '@/utils/cn';
import { getGivenName } from '@/utils/nameUtils';

interface HeaderProps {
  onToggleSidebar?: () => void;
  isSidebarOpen?: boolean;
  onOpenLottery?: () => void;
  isCollapsed?: boolean;
  onToggleCollapse?: () => void;
  isVisible?: boolean;
}

export const Header: React.FC<HeaderProps> = ({
  onToggleSidebar,
  isSidebarOpen,
  onOpenLottery,
  isVisible = true,
}) => {
  const { user, isAdmin } = useAuth();
  const navigate = useNavigate();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [notiOpen, setNotiOpen] = useState(false);
  const [isDark, setIsDark] = useState(() =>
    typeof document !== 'undefined' && document.documentElement.classList.contains('dark')
  );
  const profileRef = useRef<HTMLDivElement>(null);
  const notiRef = useRef<HTMLDivElement>(null);

  const toggleTheme = () => {
    const next = !isDark;
    setIsDark(next);
    document.documentElement.classList.toggle('dark', next);
    try {
      localStorage.setItem('11a10_theme', next ? 'dark' : 'light');
      const meta = document.querySelector('meta[name="theme-color"]');
      if (meta) meta.setAttribute('content', next ? '#09090D' : '#FBF8F3');
    } catch {}
  };

  useEffect(() => {
    if (!isVisible) {
      setDropdownOpen(false);
      setNotiOpen(false);
    }
  }, [isVisible]);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (profileRef.current && !profileRef.current.contains(target)) {
        setDropdownOpen(false);
      }
      if (notiRef.current && !notiRef.current.contains(target)) {
        setNotiOpen(false);
      }
    };
    document.addEventListener('click', handleOutside);
    return () => document.removeEventListener('click', handleOutside);
  }, []);

  const handleLogout = async (e?: React.MouseEvent) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    setDropdownOpen(false);
    try {
      await signOut();
      toast.success('Đã đăng xuất tài khoản');
      navigate('/login', { replace: true, state: {} });
    } catch {
      toast.error('Lỗi khi đăng xuất');
    }
  };

  const recentAnnouncements = loadAnnouncementsFromStorage().slice(0, 3);

  return (
    <header
      className={cn(
        'w-full px-3 sm:px-6 md:px-8 pt-2.5 sm:pt-3.5 sticky top-0 z-30 transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]',
        isVisible
          ? 'translate-y-0 opacity-100'
          : '-translate-y-full opacity-0 pointer-events-none'
      )}
    >
      <div className="max-w-[1440px] mx-auto h-14 sm:h-[60px] rounded-2xl px-2.5 sm:px-4 flex items-center justify-between gap-2 bg-white/85 dark:bg-[#111218]/85 backdrop-blur-xl backdrop-saturate-150 border border-stone-200/85 dark:border-white/[0.09] shadow-[0_10px_30px_-14px_rgba(120,53,15,0.12)] dark:shadow-[0_14px_38px_-14px_rgba(0,0,0,0.8)]">
        {/* Trái: Menu mobile & Brand Crest */}
        <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
          <button
            id="mobile-sidebar-toggle"
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onToggleSidebar?.();
            }}
            className="md:hidden p-1.5 sm:p-2 rounded-xl text-stone-600 dark:text-stone-300 hover:text-stone-950 dark:hover:text-white hover:bg-stone-100 dark:hover:bg-white/10 active:scale-90 transition-all cursor-pointer shrink-0"
            aria-label="Mở menu điều hướng"
          >
            {isSidebarOpen ? (
              <X className="w-5 h-5 text-red-600 dark:text-amber-400" />
            ) : (
              <Menu className="w-5 h-5" />
            )}
          </button>

          <Link to="/" className="flex items-center gap-2 sm:gap-2.5 group shrink-0">
            <div className="relative w-8 h-8 sm:w-9 sm:h-9 rounded-xl overflow-hidden border border-amber-500/40 dark:border-amber-400/35 bg-[#FBF8F3] dark:bg-stone-900 shadow-sm transition-transform duration-300 group-hover:scale-105 shrink-0 ring-2 ring-red-600/10 dark:ring-amber-400/15">
              <img
                src="/logo-11a10.jpg"
                alt="Huy hiệu lớp 11A10 THPT Cát Tiên"
                width={36}
                height={36}
                className="w-full h-full object-cover"
              />
            </div>

            <div className="shrink-0">
              <div className="flex items-center gap-2">
                <span className="font-display font-extrabold text-sm sm:text-base tracking-tight text-stone-900 dark:text-white group-hover:text-red-700 dark:group-hover:text-amber-300 transition-colors whitespace-nowrap">
                  11A10
                </span>
                <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono font-bold varsity-badge-pill text-red-800 dark:text-amber-300 whitespace-nowrap">
                  <Crown className="w-2.5 h-2.5 text-amber-600 dark:text-amber-400" />
                  <span>THPT CÁT TIÊN</span>
                </span>
              </div>
              <p className="text-[10px] text-stone-500 dark:text-stone-400 hidden sm:block font-medium tracking-wide">
                Gắn kết &amp; Vươn xa • Niên khóa 2026–2027
              </p>
            </div>
          </Link>
        </div>

        {/* Phải: Quick Actions */}
        <div className="flex items-center gap-1 sm:gap-2 shrink-0">
          <Link to="/vong-quay" className="hidden lg:inline-flex">
            <GlassButton
              size="sm"
              variant="ghost"
              contentClassName="flex items-center gap-1.5 text-xs font-semibold text-red-700 dark:text-amber-300"
            >
              <Gamepad2 className="w-3.5 h-3.5" />
              <span>Đấu trường 10 Game</span>
            </GlassButton>
          </Link>

          <GlassButton
            size="icon"
            variant="ghost"
            onClick={toggleTheme}
            title={isDark ? 'Chuyển sang nền Sáng Kem' : 'Chuyển sang nền Tối Obsidian'}
            aria-label={isDark ? 'Chuyển sang giao diện Sáng' : 'Chuyển sang giao diện Tối'}
            className="hover:bg-stone-100 dark:hover:bg-white/10"
          >
            {isDark ? (
              <Sun className="w-4 h-4 text-amber-400 transition-transform duration-300 hover:rotate-45" />
            ) : (
              <Moon className="w-4 h-4 text-stone-700 transition-transform duration-300 hover:-rotate-12" />
            )}
          </GlassButton>

          <div className="hidden sm:inline-flex">
            <GlassButton
              size="sm"
              variant="secondary"
              onClick={onOpenLottery}
              contentClassName="flex items-center gap-1.5 text-xs font-semibold"
            >
              <Dices className="w-3.5 h-3.5 text-red-600 dark:text-amber-400" />
              <span>Bốc thăm</span>
            </GlassButton>
          </div>

          {isAdmin && (
            <Link to="/admin">
              <GlassButton
                size="sm"
                variant="purple"
                contentClassName="flex items-center gap-1.5 text-xs font-semibold text-white"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Admin</span>
              </GlassButton>
            </Link>
          )}

          {/* Thông báo */}
          <div className="relative" ref={notiRef}>
            <GlassButton
              size="icon"
              variant="secondary"
              onClick={() => {
                setNotiOpen((prev) => !prev);
                setDropdownOpen(false);
              }}
              contentClassName="relative flex items-center justify-center"
              title="Thông báo"
              aria-label="Thông báo lớp học"
            >
              <Bell className="w-4 h-4" />
              <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-600 dark:bg-amber-400 rounded-full ring-2 ring-white dark:ring-[#111218]" />
            </GlassButton>

            {notiOpen && (
              <div className="absolute right-0 top-full mt-2.5 w-[min(328px,calc(100vw-24px))] rounded-2xl p-3.5 z-50 bg-white/95 dark:bg-[#13141c]/95 backdrop-blur-2xl border border-stone-200 dark:border-white/15 shadow-[0_22px_50px_-15px_rgba(28,25,23,0.22)] dark:shadow-[0_24px_56px_-12px_rgba(0,0,0,0.85)] text-stone-900 dark:text-stone-100 animate-in fade-in zoom-in-95 duration-150">
                <div className="flex items-center justify-between pb-2.5 border-b border-stone-200/80 dark:border-white/10 mb-2.5">
                  <h4 className="font-display font-bold text-xs text-stone-900 dark:text-white">
                    Bảng tin lớp học
                  </h4>
                  <span className="text-[10px] text-red-700 dark:text-amber-300 font-mono font-semibold">
                    2026–2027
                  </span>
                </div>
                <div className="space-y-1.5 text-xs">
                  {recentAnnouncements.length === 0 ? (
                    <p className="text-center py-4 text-stone-500 dark:text-stone-400 text-[11px]">
                      Chưa có thông báo mới.
                    </p>
                  ) : (
                    recentAnnouncements.map((item) => (
                      <Link
                        key={item.id}
                        to={`/thong-bao/${item.id}`}
                        onClick={() => setNotiOpen(false)}
                        className="block p-2.5 rounded-xl bg-stone-50 dark:bg-white/[0.04] hover:bg-red-50/70 dark:hover:bg-white/[0.08] transition-all border border-stone-200/70 dark:border-white/5 hover:border-red-200 dark:hover:border-amber-400/25"
                      >
                        <p className="font-semibold text-stone-900 dark:text-white truncate">
                          {item.title}
                        </p>
                        <p className="text-[11px] text-stone-500 dark:text-stone-400 mt-0.5">
                          {item.authorName} • {new Date(item.createdAt).toLocaleDateString('vi-VN')}
                        </p>
                      </Link>
                    ))
                  )}
                  <Link
                    to="/thong-bao"
                    onClick={() => setNotiOpen(false)}
                    className="block text-center pt-1.5 text-[11px] text-red-700 dark:text-amber-300 hover:underline font-semibold"
                  >
                    Xem tất cả thông báo →
                  </Link>
                </div>
              </div>
            )}
          </div>

          {/* Tài khoản cá nhân */}
          <div className="relative" ref={profileRef}>
            {user ? (
              <GlassButton
                size="sm"
                variant="secondary"
                onClick={() => {
                  setDropdownOpen((prev) => !prev);
                  setNotiOpen(false);
                }}
                contentClassName="flex items-center gap-2 text-xs font-semibold text-stone-800 dark:text-stone-100"
              >
                <div className="w-6 h-6 rounded-full overflow-hidden border border-stone-300 dark:border-white/25 flex-shrink-0 shadow-sm bg-stone-900">
                  {user.photoURL ? (
                    <img src={user.photoURL} alt={user.displayName || 'Avatar'} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-gradient-to-tr from-red-700 to-amber-500 text-white font-black text-[10px]">
                      <span>{getGivenName(user.displayName) || 'U'}</span>
                    </div>
                  )}
                </div>
                <span className="hidden md:inline max-w-[92px] truncate">
                  {getGivenName(user.displayName) || 'Tài khoản'}
                </span>
              </GlassButton>
            ) : (
              <Link to="/login" className="shrink-0">
                <GlassButton
                  size="sm"
                  variant="primary"
                  buttonClassName="px-3 sm:px-4"
                  contentClassName="flex items-center gap-1.5 text-xs text-white font-semibold whitespace-nowrap"
                >
                  <span>Đăng nhập</span>
                </GlassButton>
              </Link>
            )}

            {dropdownOpen && user && (
              <div className="absolute right-0 top-full mt-2.5 w-[min(316px,calc(100vw-24px))] rounded-2xl p-3 z-50 bg-white/95 dark:bg-[#13141c]/95 backdrop-blur-2xl border border-stone-200 dark:border-white/15 shadow-[0_22px_50px_-15px_rgba(28,25,23,0.22)] dark:shadow-[0_24px_56px_-12px_rgba(0,0,0,0.85)] text-stone-800 dark:text-stone-200 animate-in fade-in zoom-in-95 duration-150">
                <div className="space-y-2">
                  <div className="p-3 rounded-xl bg-stone-50 dark:bg-white/[0.04] border border-stone-200/80 dark:border-white/10 flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full overflow-hidden border-2 border-red-600/30 dark:border-amber-400/30 flex-shrink-0 shadow-sm bg-stone-900 select-none">
                      {user.photoURL ? (
                        <img src={user.photoURL} alt={user.displayName || 'Avatar'} className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center bg-gradient-to-tr from-red-700 to-amber-500 text-white font-black text-xs px-1">
                          <span className="truncate max-w-full">{getGivenName(user.displayName) || 'U'}</span>
                        </div>
                      )}
                    </div>
                    <div className="overflow-hidden min-w-0 flex-1">
                      <p className="text-xs font-bold text-stone-900 dark:text-white truncate">{user.displayName || 'Thành viên 11A10'}</p>
                      <p className="text-[10px] text-stone-500 dark:text-stone-400 truncate">{user.email || '11a10@cattien.edu.vn'}</p>
                      <span className="inline-block mt-1 px-2 py-0.5 rounded-full bg-red-50 dark:bg-amber-500/15 text-[9px] font-mono font-semibold text-red-700 dark:text-amber-300">
                        {isAdmin || user.role === 'admin' ? 'Ban Cán Sự (Admin)' : 'Học sinh 11A10'}
                      </span>
                    </div>
                  </div>

                  <div className="space-y-1 pt-0.5">
                    <button
                      type="button"
                      onClick={() => {
                        setDropdownOpen(false);
                        navigate('/ca-nhan');
                      }}
                      className="w-full flex items-center justify-between p-2.5 rounded-xl hover:bg-stone-100 dark:hover:bg-white/[0.08] border border-transparent hover:border-stone-200/80 dark:hover:border-white/10 transition-all group/item cursor-pointer text-left"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg bg-red-50 dark:bg-red-500/15 border border-red-200/70 dark:border-red-400/25 flex items-center justify-center text-red-700 dark:text-rose-300 group-hover/item:scale-105 transition-transform">
                          <UserIcon className="w-4 h-4" />
                        </div>
                        <div>
                          <p className="text-xs font-semibold text-stone-900 dark:text-white">
                            Trang cá nhân &amp; Avatar
                          </p>
                          <p className="text-[10px] text-stone-500 dark:text-stone-400">Hồ sơ, ảnh đại diện học sinh</p>
                        </div>
                      </div>
                      <ChevronRight className="w-3.5 h-3.5 text-stone-400 group-hover/item:translate-x-0.5 transition-all" />
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setDropdownOpen(false);
                        navigate('/thoi-khoa-bieu');
                      }}
                      className="w-full flex items-center justify-between p-2.5 rounded-xl hover:bg-stone-100 dark:hover:bg-white/[0.08] border border-transparent hover:border-stone-200/80 dark:hover:border-white/10 transition-all group/item cursor-pointer text-left"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg bg-amber-50 dark:bg-amber-500/15 border border-amber-200/70 dark:border-amber-400/25 flex items-center justify-center text-amber-700 dark:text-amber-300 group-hover/item:scale-105 transition-transform">
                          <Calendar className="w-4 h-4" />
                        </div>
                        <div>
                          <p className="text-xs font-semibold text-stone-900 dark:text-white">
                            Thời khóa biểu lớp
                          </p>
                          <p className="text-[10px] text-stone-500 dark:text-stone-400">Lịch học sáng &amp; chiều 11A10</p>
                        </div>
                      </div>
                      <ChevronRight className="w-3.5 h-3.5 text-stone-400 group-hover/item:translate-x-0.5 transition-all" />
                    </button>

                    {isAdmin && (
                      <button
                        type="button"
                        onClick={() => {
                          setDropdownOpen(false);
                          navigate('/admin');
                        }}
                        className="w-full flex items-center justify-between p-2.5 rounded-xl bg-amber-50/70 dark:bg-amber-500/[0.08] hover:bg-amber-100/80 dark:hover:bg-amber-500/[0.16] border border-amber-200/70 dark:border-amber-400/25 transition-all group/item cursor-pointer text-left"
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-lg bg-amber-100 dark:bg-amber-500/20 border border-amber-300/70 dark:border-amber-400/35 flex items-center justify-center text-amber-800 dark:text-amber-300 group-hover/item:scale-105 transition-transform">
                            <ShieldCheck className="w-4 h-4" />
                          </div>
                          <div>
                            <p className="text-xs font-semibold text-amber-950 dark:text-amber-200">
                              Quản lý hệ thống (Admin)
                            </p>
                            <p className="text-[10px] text-amber-700/80 dark:text-amber-300/70">Bảng điều khiển ban cán sự</p>
                          </div>
                        </div>
                        <ChevronRight className="w-3.5 h-3.5 text-amber-500 group-hover/item:translate-x-0.5 transition-all" />
                      </button>
                    )}

                    <div className="pt-1.5 mt-1 border-t border-stone-200/80 dark:border-white/10">
                      <button
                        type="button"
                        onClick={handleLogout}
                        className="w-full flex items-center justify-between p-2.5 rounded-xl bg-rose-50/70 dark:bg-rose-500/[0.07] hover:bg-rose-100/80 dark:hover:bg-rose-500/[0.15] border border-rose-200/70 dark:border-rose-500/20 transition-all group/logout cursor-pointer text-left"
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-lg bg-rose-100 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-400/25 flex items-center justify-center text-rose-700 dark:text-rose-300 group-hover/logout:scale-105 transition-transform">
                            <LogOut className="w-4 h-4" />
                          </div>
                          <div>
                            <p className="text-xs font-semibold text-rose-700 dark:text-rose-200">
                              Đăng xuất
                            </p>
                            <p className="text-[10px] text-rose-500/90 dark:text-rose-300/70">Thoát khỏi phiên đăng nhập</p>
                          </div>
                        </div>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;

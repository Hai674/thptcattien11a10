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
      if (meta) meta.setAttribute('content', next ? '#050814' : '#F4F7FB');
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
        'w-full px-3 sm:px-6 md:px-8 pt-2.5 sm:pt-3 sticky top-0 z-30 transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]',
        isVisible
          ? 'translate-y-0 opacity-100'
          : '-translate-y-full opacity-0 pointer-events-none'
      )}
    >
      <div className="max-w-[1440px] mx-auto h-14 sm:h-15 rounded-2xl px-3 sm:px-4 flex items-center justify-between bg-white/80 dark:bg-[#090f1f]/75 backdrop-blur-xl backdrop-saturate-150 border border-slate-200/80 dark:border-white/[0.09] shadow-[0_8px_30px_-14px_rgba(15,23,42,0.12)] dark:shadow-[0_12px_36px_-14px_rgba(0,0,0,0.75)]">
        {/* Trái: Menu mobile & Brand Logo */}
        <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
          <button
            id="mobile-sidebar-toggle"
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onToggleSidebar?.();
            }}
            className="md:hidden p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10 active:scale-90 transition-all cursor-pointer"
            aria-label="Toggle menu"
          >
            {isSidebarOpen ? <X className="w-5 h-5 text-blue-600 dark:text-cyan-400" /> : <Menu className="w-5 h-5" />}
          </button>

          <Link to="/" className="flex items-center gap-2.5 group min-w-0">
            <div className="relative w-8 h-8 sm:w-9 sm:h-9 rounded-xl overflow-hidden border border-slate-200/90 dark:border-white/15 bg-white dark:bg-slate-900 shadow-sm transition-transform duration-300 group-hover:scale-105 shrink-0 ring-2 ring-blue-500/10 dark:ring-cyan-400/15">
              <img src="/logo-11a10.jpg" alt="Logo Lớp 11A10" className="w-full h-full object-cover" />
            </div>

            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-display font-extrabold text-sm sm:text-base tracking-tight text-slate-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-cyan-300 transition-colors truncate">
                  Lớp 11A10
                </span>
                <span className="hidden xs:inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-blue-50 dark:bg-blue-500/15 text-blue-700 dark:text-blue-300 border border-blue-200/70 dark:border-blue-400/20">
                  THPT Cát Tiên
                </span>
              </div>
              <p className="text-[10px] text-slate-500 dark:text-slate-400 hidden sm:block font-medium tracking-wide">
                Gắn kết &amp; Vươn xa • Niên khóa 2026–2027
              </p>
            </div>
          </Link>
        </div>

        {/* Phải: Theme, Mini Game, Bốc thăm, Admin, Thông báo, Tài khoản */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          {/* Quick link tới Đấu trường Game (desktop) */}
          <Link to="/vong-quay" className="hidden lg:inline-flex">
            <GlassButton
              size="sm"
              variant="ghost"
              contentClassName="flex items-center gap-1.5 text-xs font-semibold text-indigo-600 dark:text-cyan-300"
            >
              <Gamepad2 className="w-3.5 h-3.5" />
              <span>10 Game</span>
            </GlassButton>
          </Link>

          {/* Nút chuyển Sáng/Tối */}
          <GlassButton
            size="icon"
            variant="ghost"
            onClick={toggleTheme}
            title={isDark ? 'Chuyển sang giao diện Sáng' : 'Chuyển sang giao diện Tối'}
            aria-label={isDark ? 'Chuyển sang giao diện Sáng' : 'Chuyển sang giao diện Tối'}
            className="hover:bg-slate-100/80 dark:hover:bg-white/10"
          >
            {isDark ? (
              <Sun className="w-4 h-4 text-amber-400 transition-transform duration-300 hover:rotate-45" />
            ) : (
              <Moon className="w-4 h-4 text-slate-600 transition-transform duration-300 hover:-rotate-12" />
            )}
          </GlassButton>

          {/* Nút Bốc thăm ngẫu nhiên */}
          <GlassButton
            size="sm"
            onClick={onOpenLottery}
            contentClassName="flex items-center gap-1.5 text-xs font-semibold"
          >
            <Dices className="w-3.5 h-3.5 text-blue-600 dark:text-cyan-400" />
            <span className="hidden sm:inline">Bốc thăm</span>
          </GlassButton>

          {/* Nút Quản trị Admin */}
          {isAdmin && (
            <Link to="/admin">
              <GlassButton
                size="sm"
                variant="secondary"
                contentClassName="flex items-center gap-1.5 text-xs font-semibold"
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
              onClick={() => {
                setNotiOpen((prev) => !prev);
                setDropdownOpen(false);
              }}
              contentClassName="relative flex items-center justify-center"
              title="Thông báo"
              aria-label="Thông báo lớp học"
            >
              <Bell className="w-4 h-4" />
              <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-blue-600 dark:bg-cyan-400 rounded-full ring-2 ring-white dark:ring-[#090f1f]" />
            </GlassButton>

            {notiOpen && (
              <div className="absolute right-0 top-full mt-2.5 w-[min(328px,calc(100vw-24px))] rounded-2xl p-3.5 z-50 bg-white/95 dark:bg-[#0b1224]/95 backdrop-blur-2xl border border-slate-200 dark:border-white/15 shadow-[0_20px_50px_-15px_rgba(15,23,42,0.2)] dark:shadow-[0_24px_56px_-12px_rgba(0,0,0,0.8)] text-slate-900 dark:text-slate-100 animate-in fade-in zoom-in-95 duration-150">
                <div className="flex items-center justify-between pb-2.5 border-b border-slate-200/80 dark:border-white/10 mb-2.5">
                  <h4 className="font-bold text-xs text-slate-900 dark:text-white">Thông báo lớp học</h4>
                  <span className="text-[10px] text-blue-600 dark:text-cyan-300 font-mono font-medium">
                    2026–2027
                  </span>
                </div>
                <div className="space-y-1.5 text-xs">
                  {recentAnnouncements.length === 0 ? (
                    <p className="text-center py-4 text-slate-500 dark:text-slate-400 text-[11px]">
                      Chưa có thông báo mới.
                    </p>
                  ) : (
                    recentAnnouncements.map((item) => (
                      <Link
                        key={item.id}
                        to={`/thong-bao/${item.id}`}
                        onClick={() => setNotiOpen(false)}
                        className="block p-2.5 rounded-xl bg-slate-50 dark:bg-white/[0.04] hover:bg-blue-50 dark:hover:bg-white/[0.09] transition-all border border-slate-200/70 dark:border-white/5 hover:border-blue-200 dark:hover:border-white/15"
                      >
                        <p className="font-semibold text-slate-900 dark:text-white truncate">{item.title}</p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                          {item.authorName} • {new Date(item.createdAt).toLocaleDateString('vi-VN')}
                        </p>
                      </Link>
                    ))
                  )}
                  <Link
                    to="/thong-bao"
                    onClick={() => setNotiOpen(false)}
                    className="block text-center pt-1.5 text-[11px] text-blue-600 dark:text-cyan-300 hover:underline font-semibold"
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
                contentClassName="flex items-center gap-2 text-xs font-semibold text-slate-800 dark:text-slate-100"
              >
                <div className="w-6 h-6 rounded-full overflow-hidden border border-slate-200 dark:border-white/25 flex-shrink-0 shadow-sm bg-slate-900">
                  {user.photoURL ? (
                    <img src={user.photoURL} alt={user.displayName || 'Avatar'} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-gradient-to-tr from-blue-600 to-indigo-600 text-white font-black text-[10px]">
                      <span>{getGivenName(user.displayName) || 'U'}</span>
                    </div>
                  )}
                </div>
                <span className="hidden md:inline max-w-[92px] truncate">
                  {getGivenName(user.displayName) || 'Tài khoản'}
                </span>
              </GlassButton>
            ) : (
              <Link to="/login">
                <GlassButton
                  size="sm"
                  variant="primary"
                  contentClassName="flex items-center gap-1.5 text-xs text-white font-semibold"
                >
                  <span>Đăng nhập</span>
                </GlassButton>
              </Link>
            )}

            {dropdownOpen && user && (
              <div className="absolute right-0 top-full mt-2.5 w-[min(316px,calc(100vw-24px))] rounded-2xl p-3 z-50 bg-white/95 dark:bg-[#0b1224]/95 backdrop-blur-2xl border border-slate-200 dark:border-white/15 shadow-[0_20px_50px_-15px_rgba(15,23,42,0.22)] dark:shadow-[0_24px_56px_-12px_rgba(0,0,0,0.8)] text-slate-800 dark:text-slate-200 animate-in fade-in zoom-in-95 duration-150">
                <div className="space-y-2">
                  {/* Profile summary */}
                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-white/[0.04] border border-slate-200/80 dark:border-white/10 flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full overflow-hidden border-2 border-blue-500/30 dark:border-white/25 flex-shrink-0 shadow-sm bg-slate-900 select-none">
                      {user.photoURL ? (
                        <img src={user.photoURL} alt={user.displayName || 'Avatar'} className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center bg-gradient-to-tr from-blue-600 to-indigo-600 text-white font-black text-xs px-1">
                          <span className="truncate max-w-full">{getGivenName(user.displayName) || 'U'}</span>
                        </div>
                      )}
                    </div>
                    <div className="overflow-hidden min-w-0 flex-1">
                      <p className="text-xs font-bold text-slate-900 dark:text-white truncate">{user.displayName || 'Thành viên 11A10'}</p>
                      <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">{user.email || '11a10@cattien.edu.vn'}</p>
                      <span className="inline-block mt-1 px-2 py-0.5 rounded-full bg-blue-100/80 dark:bg-blue-500/15 text-[9px] font-mono font-semibold text-blue-700 dark:text-blue-300">
                        {isAdmin || user.role === 'admin' ? 'Quản trị viên (Admin)' : 'Học sinh 11A10'}
                      </span>
                    </div>
                  </div>

                  {/* Menu items */}
                  <div className="space-y-1 pt-0.5">
                    <button
                      type="button"
                      onClick={() => {
                        setDropdownOpen(false);
                        navigate('/ca-nhan');
                      }}
                      className="w-full flex items-center justify-between p-2.5 rounded-xl hover:bg-slate-100 dark:hover:bg-white/[0.08] border border-transparent hover:border-slate-200/80 dark:hover:border-white/10 transition-all group/item cursor-pointer text-left"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg bg-blue-50 dark:bg-blue-500/15 border border-blue-200/70 dark:border-blue-400/30 flex items-center justify-center text-blue-600 dark:text-blue-400 group-hover/item:scale-105 transition-transform">
                          <UserIcon className="w-4 h-4" />
                        </div>
                        <div>
                          <p className="text-xs font-semibold text-slate-900 dark:text-white">
                            Trang cá nhân &amp; Đổi Avatar
                          </p>
                          <p className="text-[10px] text-slate-500 dark:text-slate-400">Hồ sơ, ảnh đại diện học sinh</p>
                        </div>
                      </div>
                      <ChevronRight className="w-3.5 h-3.5 text-slate-400 group-hover/item:text-slate-700 dark:group-hover/item:text-white group-hover/item:translate-x-0.5 transition-all" />
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setDropdownOpen(false);
                        navigate('/thoi-khoa-bieu');
                      }}
                      className="w-full flex items-center justify-between p-2.5 rounded-xl hover:bg-slate-100 dark:hover:bg-white/[0.08] border border-transparent hover:border-slate-200/80 dark:hover:border-white/10 transition-all group/item cursor-pointer text-left"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200/70 dark:border-emerald-400/30 flex items-center justify-center text-emerald-600 dark:text-emerald-400 group-hover/item:scale-105 transition-transform">
                          <Calendar className="w-4 h-4" />
                        </div>
                        <div>
                          <p className="text-xs font-semibold text-slate-900 dark:text-white">
                            Thời khóa biểu lớp
                          </p>
                          <p className="text-[10px] text-slate-500 dark:text-slate-400">Lịch học &amp; tiết chiều 11A10</p>
                        </div>
                      </div>
                      <ChevronRight className="w-3.5 h-3.5 text-slate-400 group-hover/item:text-slate-700 dark:group-hover/item:text-white group-hover/item:translate-x-0.5 transition-all" />
                    </button>

                    {isAdmin && (
                      <button
                        type="button"
                        onClick={() => {
                          setDropdownOpen(false);
                          navigate('/admin');
                        }}
                        className="w-full flex items-center justify-between p-2.5 rounded-xl bg-indigo-50/70 dark:bg-indigo-500/[0.08] hover:bg-indigo-100/80 dark:hover:bg-indigo-500/[0.16] border border-indigo-200/70 dark:border-indigo-400/25 transition-all group/item cursor-pointer text-left"
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-lg bg-indigo-100 dark:bg-indigo-500/20 border border-indigo-300/70 dark:border-indigo-400/35 flex items-center justify-center text-indigo-700 dark:text-indigo-300 group-hover/item:scale-105 transition-transform">
                            <ShieldCheck className="w-4 h-4" />
                          </div>
                          <div>
                            <p className="text-xs font-semibold text-indigo-900 dark:text-indigo-200">
                              Quản lý hệ thống (Admin)
                            </p>
                            <p className="text-[10px] text-indigo-600/80 dark:text-indigo-300/70">Bảng điều khiển ban cán sự</p>
                          </div>
                        </div>
                        <ChevronRight className="w-3.5 h-3.5 text-indigo-400 group-hover/item:translate-x-0.5 transition-all" />
                      </button>
                    )}

                    <div className="pt-1.5 mt-1 border-t border-slate-200/80 dark:border-white/10">
                      <button
                        type="button"
                        onClick={handleLogout}
                        className="w-full flex items-center justify-between p-2.5 rounded-xl bg-rose-50/70 dark:bg-rose-500/[0.07] hover:bg-rose-100/80 dark:hover:bg-rose-500/[0.15] border border-rose-200/70 dark:border-rose-500/20 transition-all group/logout cursor-pointer text-left"
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-lg bg-rose-100 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-400/25 flex items-center justify-center text-rose-600 dark:text-rose-300 group-hover/logout:scale-105 transition-transform">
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

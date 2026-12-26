import React, { useState, useCallback, useEffect, useRef } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Home, Calendar, Bell, Users, Dices } from 'lucide-react';
import { Header } from '@/components/layout/Header';
import { Sidebar } from '@/components/layout/Sidebar';
import { Footer } from '@/components/layout/Footer';
import { BackgroundParticles } from '@/components/common/BackgroundParticles';
import { ClassLotteryModal } from '@/components/common/ClassLotteryModal';
import { cn } from '@/utils/cn';

const MOBILE_TABS = [
  { to: '/', label: 'Trang chủ', icon: Home },
  { to: '/thoi-khoa-bieu', label: 'TKB', icon: Calendar },
  { to: '/thong-bao', label: 'Thông báo', icon: Bell },
  { to: '/thanh-vien', label: 'Lớp', icon: Users },
  { to: '/vong-quay', label: 'Quay số', icon: Dices },
];

export const MainLayout: React.FC = () => {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isLotteryOpen, setIsLotteryOpen] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(() => {
    return localStorage.getItem('11a10_sidebar_collapsed') !== 'false';
  });

  const location = useLocation();

  const [isHeaderVisible, setIsHeaderVisible] = useState(true);
  const lastScrollY = useRef(0);

  const handleCollapse = useCallback(() => {
    setIsCollapsed(true);
    setIsSidebarOpen(false);
    localStorage.setItem('11a10_sidebar_collapsed', 'true');
  }, []);

  const handleToggleCollapse = useCallback(() => {
    setIsCollapsed((prev) => {
      const next = !prev;
      localStorage.setItem('11a10_sidebar_collapsed', String(next));
      return next;
    });
  }, []);

  // Xử lý ẩn/hiện Header thông minh khi lướt trang (không can thiệp giật lag vào Sidebar)
  useEffect(() => {
    let ticking = false;

    const handleScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          const currentScrollY = window.scrollY;
          const delta = currentScrollY - lastScrollY.current;

          // Nếu ở gần đỉnh (<= 25px), luôn hiển thị Header
          if (currentScrollY <= 25) {
            setIsHeaderVisible(true);
          } else {
            // Lướt xuống (delta > 6 và đã cuộn qua 50px) -> ẩn thanh Header
            if (delta > 6 && currentScrollY > 50) {
              setIsHeaderVisible(false);
            }
            // Lướt ngược lên (delta < -6) -> hiện lại thanh Header
            else if (delta < -6) {
              setIsHeaderVisible(true);
            }
          }

          lastScrollY.current = currentScrollY;
          ticking = false;
        });
        ticking = true;
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });

    return () => {
      window.removeEventListener('scroll', handleScroll);
    };
  }, []);

  // Khi chuyển trang (route change), tự động đóng drawer mobile và đưa header về hiển thị
  useEffect(() => {
    setIsHeaderVisible(true);
    setIsSidebarOpen(false);
    lastScrollY.current = window.scrollY;
  }, [location.pathname]);

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F8FC] dark:bg-[#060913] text-slate-900 dark:text-slate-100 relative font-sans selection:bg-blue-500/20 selection:text-blue-700 dark:selection:text-blue-200 transition-colors duration-200">
      {/* Nền lưới chấm & quầng sáng nhẹ */}
      <BackgroundParticles />

      {/* Hộp thoại bốc thăm ngẫu nhiên học sinh 11A10 */}
      <ClassLotteryModal
        isOpen={isLotteryOpen}
        onClose={() => setIsLotteryOpen(false)}
      />

      <div className="relative z-10 flex min-h-screen">
        {/* Sidebar cố định 100% khi lướt trang */}
        <Sidebar
          isOpen={isSidebarOpen}
          onClose={() => setIsSidebarOpen(false)}
          isCollapsed={isCollapsed}
          onToggleCollapse={handleToggleCollapse}
          onCollapse={handleCollapse}
        />

        {/* Khối nội dung chính: tự động chừa lề cho Sidebar cố định */}
        <div
          className={cn(
            'flex-1 flex flex-col min-w-0 min-h-screen transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]',
            isCollapsed ? 'md:pl-[72px]' : 'md:pl-64'
          )}
        >
          <Header
            onToggleSidebar={() => setIsSidebarOpen(!isSidebarOpen)}
            isSidebarOpen={isSidebarOpen}
            isCollapsed={isCollapsed}
            onToggleCollapse={handleToggleCollapse}
            onOpenLottery={() => setIsLotteryOpen(true)}
            isVisible={isHeaderVisible}
          />

          {/* Khu vực nội dung chính có hiệu ứng chuyển trang mượt mà */}
          <main className="flex-1 p-4 sm:p-6 md:p-8 pb-20 md:pb-8 max-w-[1440px] mx-auto w-full overflow-x-hidden">
            <AnimatePresence mode="wait">
              <motion.div
                key={location.pathname}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{
                  duration: 0.2,
                  ease: [0.16, 1, 0.3, 1],
                }}
              >
                <Outlet context={{ openLottery: () => setIsLotteryOpen(true) }} />
              </motion.div>
            </AnimatePresence>
          </main>

          <Footer />
        </div>
      </div>

      {/* Thanh điều hướng dưới cùng cho điện thoại (1 tay dễ bấm) */}
      <nav
        aria-label="Điều hướng nhanh"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 h-16 bg-white/90 dark:bg-[#090d1a]/92 backdrop-blur-lg border-t border-slate-200 dark:border-white/10 px-2 flex items-center justify-around"
      >
        {MOBILE_TABS.map(({ to, label, icon: Icon }) => {
          const active = to === '/' ? location.pathname === '/' : location.pathname.startsWith(to);
          return (
            <NavLink
              key={to}
              to={to}
              className={cn(
                'flex flex-col items-center justify-center gap-0.5 px-2.5 py-1.5 rounded-xl text-[11px] font-medium transition-colors min-w-[58px]',
                active
                  ? 'text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-500/10'
                  : 'text-slate-500 dark:text-slate-400'
              )}
            >
              <Icon className="w-4 h-4" />
              <span>{label}</span>
            </NavLink>
          );
        })}
      </nav>
    </div>
  );
};

export default MainLayout;

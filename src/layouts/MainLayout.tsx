import React, { useState, useCallback, useEffect, useRef } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Home, Calendar, Bell, Users, Gamepad2 } from 'lucide-react';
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
  { to: '/vong-quay', label: 'Game', icon: Gamepad2 },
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

  useEffect(() => {
    let ticking = false;

    const handleScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          const currentScrollY = window.scrollY;
          const delta = currentScrollY - lastScrollY.current;

          if (currentScrollY <= 25) {
            setIsHeaderVisible(true);
          } else if (delta > 6 && currentScrollY > 60) {
            setIsHeaderVisible(false);
          } else if (delta < -6) {
            setIsHeaderVisible(true);
          }

          lastScrollY.current = currentScrollY;
          ticking = false;
        });
        ticking = true;
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    setIsHeaderVisible(true);
    setIsSidebarOpen(false);
    lastScrollY.current = window.scrollY;
  }, [location.pathname]);

  return (
    <div className="min-h-screen flex flex-col text-slate-900 dark:text-slate-100 relative font-sans selection:bg-blue-500/20 selection:text-blue-700 dark:selection:text-cyan-200 transition-colors duration-200">
      <BackgroundParticles />

      <ClassLotteryModal
        isOpen={isLotteryOpen}
        onClose={() => setIsLotteryOpen(false)}
      />

      <div className="relative z-10 flex min-h-screen">
        <Sidebar
          isOpen={isSidebarOpen}
          onClose={() => setIsSidebarOpen(false)}
          isCollapsed={isCollapsed}
          onToggleCollapse={handleToggleCollapse}
          onCollapse={handleCollapse}
        />

        <div
          className={cn(
            'flex-1 flex flex-col min-w-0 min-h-screen transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]',
            isCollapsed ? 'md:pl-[72px]' : 'md:pl-64'
          )}
        >
          <Header
            onToggleSidebar={() => setIsSidebarOpen((prev) => !prev)}
            isSidebarOpen={isSidebarOpen}
            isCollapsed={isCollapsed}
            onToggleCollapse={handleToggleCollapse}
            onOpenLottery={() => setIsLotteryOpen(true)}
            isVisible={isHeaderVisible}
          />

          <main className="flex-1 p-4 sm:p-6 md:p-8 pb-24 md:pb-10 max-w-[1440px] mx-auto w-full overflow-x-hidden">
            <AnimatePresence mode="wait">
              <motion.div
                key={location.pathname}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{
                  duration: 0.22,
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

      {/* Floating Mobile Bottom Nav */}
      <nav
        aria-label="Điều hướng nhanh"
        className="md:hidden fixed bottom-3 inset-x-3 z-40 h-16 rounded-2xl bg-white/88 dark:bg-[#080e1f]/90 backdrop-blur-2xl backdrop-saturate-150 border border-slate-200/90 dark:border-white/12 shadow-[0_14px_38px_-10px_rgba(15,23,42,0.22)] dark:shadow-[0_16px_44px_-8px_rgba(0,0,0,0.85)] px-1.5 flex items-center justify-around"
      >
        {MOBILE_TABS.map(({ to, label, icon: Icon }) => {
          const active = to === '/' ? location.pathname === '/' : location.pathname.startsWith(to);
          return (
            <NavLink
              key={to}
              to={to}
              className={cn(
                'relative flex flex-col items-center justify-center gap-0.5 px-2.5 py-1.5 rounded-xl text-[10px] font-semibold transition-colors min-w-[58px]',
                active
                  ? 'text-blue-600 dark:text-cyan-300'
                  : 'text-slate-500 dark:text-slate-400'
              )}
            >
              {active && (
                <motion.span
                  layoutId="mobile-bottom-nav-pill"
                  className="absolute inset-0 rounded-xl bg-blue-50 dark:bg-cyan-500/15 border border-blue-200/70 dark:border-cyan-400/25 -z-10"
                  transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                />
              )}
              <Icon className="w-[18px] h-[18px]" />
              <span>{label}</span>
            </NavLink>
          );
        })}
      </nav>
    </div>
  );
};

export default MainLayout;

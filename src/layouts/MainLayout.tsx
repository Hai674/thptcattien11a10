import React, { useState, useCallback, useEffect, useRef } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Header } from '@/components/layout/Header';
import { Sidebar } from '@/components/layout/Sidebar';
import { Footer } from '@/components/layout/Footer';
import { NotchedBottomNav041 } from '@/components/layout/NotchedBottomNav041';
import { BackgroundParticles } from '@/components/common/BackgroundParticles';
import { ClassLotteryModal } from '@/components/common/ClassLotteryModal';
import { cn } from '@/utils/cn';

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
    <div className="min-h-screen flex flex-col text-stone-900 dark:text-stone-100 relative font-sans selection:bg-red-500/20 selection:text-red-800 dark:selection:text-amber-200 transition-colors duration-200">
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

          <main className="flex-1 p-4 sm:p-6 md:p-8 pb-32 md:pb-10 max-w-[1440px] mx-auto w-full overflow-x-hidden">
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

      {/* Floating Notched Mobile Bottom Nav (#041) */}
      <NotchedBottomNav041 />
    </div>
  );
};

export default MainLayout;

// Lucian UX/UI Prompt #041 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#041
import React, { useEffect, useRef, useCallback } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import './NotchedBottomNav041.css';

interface NavTabItem {
  to: string;
  label: string;
  icon: React.ReactNode;
}

export const NotchedBottomNav041: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const rootRef = useRef<HTMLElement>(null);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const xRef = useRef(0);
  const vRef = useRef(0);
  const targetRef = useRef(0);
  const rafRef = useRef(0);

  const tabs: NavTabItem[] = [
    {
      to: '/thong-bao',
      label: 'Thông báo',
      icon: (
        <svg viewBox="0 0 24 24">
          <path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 1.5h-15zM10 20.5a2.2 2.2 0 0 0 4 0" />
        </svg>
      ),
    },
    {
      to: '/thoi-khoa-bieu',
      label: 'TKB',
      icon: (
        <svg viewBox="0 0 24 24">
          <rect x="3.5" y="4.5" width="17" height="16" rx="2.5" />
          <path d="M8 2.5v4M16 2.5v4M3.5 9.5h17" />
        </svg>
      ),
    },
    {
      to: '/',
      label: '',
      icon: (
        <svg viewBox="0 0 24 24">
          <path d="M4 11l8-6.5 8 6.5V19a1 1 0 0 1-1 1h-4.5v-5h-5v5H5a1 1 0 0 1-1-1z" />
        </svg>
      ),
    },
    {
      to: '/thanh-vien',
      label: 'Lớp',
      icon: (
        <svg viewBox="0 0 24 24">
          <circle cx="9.5" cy="8.5" r="3.2" />
          <path d="M3.5 19.5c.8-3.4 3.1-5 6-5s5.2 1.6 6 5" />
          <circle cx="17" cy="9.5" r="2.2" />
          <path d="M17.5 14.8c1.9.4 3.2 1.7 3.7 4.2" />
        </svg>
      ),
    },
    {
      to: '/thu-vien',
      label: 'Thư viện',
      icon: (
        <svg viewBox="0 0 24 24">
          <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21z" />
          <path d="M4 5.5v13A2.5 2.5 0 0 1 6.5 16H20M8 7h8M8 10h8" />
        </svg>
      ),
    },
    {
      to: '/vong-quay',
      label: 'Game',
      icon: (
        <svg viewBox="0 0 24 24">
          <rect x="3" y="7" width="18" height="11" rx="5.5" />
          <path d="M7.5 12.5h3M9 11v3M15.2 11.4h.01M17.2 13.6h.01" />
        </svg>
      ),
    },
  ];

  const matchedIndex = tabs.findIndex((tab) =>
    tab.to === '/' ? location.pathname === '/' : location.pathname.startsWith(tab.to)
  );
  const activeIndex = matchedIndex;

  const getTabCenter = useCallback((idx: number) => {
    const btn = tabRefs.current[idx];
    const li = btn?.parentElement;
    if (!btn || !li) return null;
    return li.offsetLeft + btn.offsetWidth / 2;
  }, []);

  const stepSpring = useCallback(() => {
    const root = rootRef.current;
    if (!root) {
      rafRef.current = 0;
      return;
    }
    const target = targetRef.current;
    const a = (target - xRef.current) * 0.16 - vRef.current * 0.42;
    vRef.current += a;
    xRef.current += vRef.current;
    root.style.setProperty('--x', `${xRef.current.toFixed(2)}px`);

    if (Math.abs(target - xRef.current) > 0.3 || Math.abs(vRef.current) > 0.3) {
      rafRef.current = requestAnimationFrame(stepSpring);
    } else {
      xRef.current = target;
      vRef.current = 0;
      root.style.setProperty('--x', `${xRef.current}px`);
      rafRef.current = 0;
    }
  }, []);

  const moveNotchTo = useCallback(
    (idx: number, instant = false) => {
      const root = rootRef.current;
      const center = getTabCenter(idx);
      if (!root || center === null) return;

      targetRef.current = center;
      const rm =
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      if (instant || rm) {
        if (rafRef.current) {
          cancelAnimationFrame(rafRef.current);
          rafRef.current = 0;
        }
        xRef.current = center;
        vRef.current = 0;
        root.style.setProperty('--x', `${center}px`);
        return;
      }

      if (!rafRef.current) {
        rafRef.current = requestAnimationFrame(stepSpring);
      }
    },
    [getTabCenter, stepSpring]
  );

  // Định vị ban đầu không giật khi mount và đồng bộ khi đổi route
  const hasMountedRef = useRef(false);
  useEffect(() => {
    const isInitial = !hasMountedRef.current;
    hasMountedRef.current = true;
    if (activeIndex !== -1) moveNotchTo(activeIndex, isInitial);
  }, [activeIndex, moveNotchTo]);

  // Đồng bộ vị trí khi xoay màn hình / thay đổi kích thước
  useEffect(() => {
    const onResize = () => {
      if (activeIndex !== -1) moveNotchTo(activeIndex, true);
    };
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('resize', onResize);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [activeIndex, moveNotchTo]);

  const handleSelectTab = (idx: number, focus = false) => {
    const target = tabs[idx];
    if (!target) return;
    moveNotchTo(idx, false);
    if (focus) {
      tabRefs.current[idx]?.focus();
    }
    if (location.pathname !== target.to) {
      navigate(target.to);
    }
  };

  const handleKeyDown = (idx: number, e: React.KeyboardEvent<HTMLButtonElement>) => {
    const dir = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (dir !== 0) {
      e.preventDefault();
      const nextIdx = (idx + dir + tabs.length) % tabs.length;
      handleSelectTab(nextIdx, true);
    }
  };

  return (
    <div className="u041-wrap">
      <nav
        ref={rootRef}
        className="u041"
        data-has-active={activeIndex !== -1}
        aria-label="Điều hướng nhanh"
      >
        <span className="u041-shadow" aria-hidden="true" />
        <div className="u041-bar" aria-hidden="true" />
        <span className="u041-bub" aria-hidden="true" />
        <ul className="u041-tabs" role="tablist" aria-label="Điều hướng nhanh">
          {tabs.map((tab, i) => {
            const isSelected = i === activeIndex;
            return (
              <li key={tab.to} role="none">
                <button
                  ref={(el) => {
                    tabRefs.current[i] = el;
                  }}
                  type="button"
                  role="tab"
                  aria-label={tab.label || 'Trang chủ'}
                  aria-selected={isSelected}
                  tabIndex={isSelected || (activeIndex === -1 && i === 2) ? 0 : -1}
                  className="u041-tab"
                  onClick={() => handleSelectTab(i, false)}
                  onKeyDown={(e) => handleKeyDown(i, e)}
                >
                  <span className="u041-ic" aria-hidden="true">
                    {tab.icon}
                  </span>
                  <span className="u041-lab">{tab.label}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
};

export default NotchedBottomNav041;

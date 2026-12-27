// Lucian UX/UI Prompt #408 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#408
import React, { useState, useRef, useEffect, useId, useCallback } from 'react';
import { User } from '@/types';
import { getGivenName } from '@/utils/nameUtils';
import './AccountMenu408.css';

interface AccountMenu408Props {
  user: User;
  isAdmin: boolean;
  onNavigate: (path: string) => void;
  onLogout: (e?: React.MouseEvent) => void;
  onOpenChange?: (open: boolean) => void;
  forceClose?: boolean;
}

export const AccountMenu408: React.FC<AccountMenu408Props> = ({
  user,
  isAdmin,
  onNavigate,
  onLogout,
  onOpenChange,
  forceClose = false,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const avatarRef = useRef<HTMLButtonElement>(null);
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const pendingFocusRef = useRef<number | null>(null);
  const menuId = useId();

  const openMenu = useCallback(
    (focusAt: number | null = null) => {
      pendingFocusRef.current = focusAt;
      setIsOpen(true);
      onOpenChange?.(true);
    },
    [onOpenChange]
  );

  const closeMenu = useCallback(
    (returnFocus = false) => {
      setIsOpen((prev) => {
        if (!prev) return prev;
        onOpenChange?.(false);
        return false;
      });
      pendingFocusRef.current = null;
      if (returnFocus) {
        avatarRef.current?.focus({ preventScroll: true });
      }
    },
    [onOpenChange]
  );

  useEffect(() => {
    if (forceClose && isOpen) {
      closeMenu(false);
    }
  }, [forceClose, isOpen, closeMenu]);

  useEffect(() => {
    if (!isOpen || pendingFocusRef.current === null) return;
    const items = itemRefs.current.filter((el): el is HTMLButtonElement => el !== null);
    if (items.length === 0) return;
    const idx = ((pendingFocusRef.current % items.length) + items.length) % items.length;
    pendingFocusRef.current = null;
    items[idx]?.focus({ preventScroll: true });
  }, [isOpen]);

  useEffect(() => {
    const handleOutside = (e: PointerEvent) => {
      if (isOpen && wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        closeMenu(false);
      }
    };
    document.addEventListener('pointerdown', handleOutside, true);
    return () => document.removeEventListener('pointerdown', handleOutside, true);
  }, [isOpen, closeMenu]);

  const handleAvatarKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      openMenu(e.key === 'ArrowDown' ? 0 : -1);
    } else if (e.key === 'Escape' && isOpen) {
      e.stopPropagation();
      closeMenu(false);
    }
  };

  const handleMenuKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const items = itemRefs.current.filter((el): el is HTMLButtonElement => el !== null);
    if (items.length === 0) return;
    const currentIdx = items.indexOf(document.activeElement as HTMLButtonElement);

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      items[(currentIdx + 1) % items.length]?.focus();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      items[(currentIdx - 1 + items.length) % items.length]?.focus();
    } else if (e.key === 'Home') {
      e.preventDefault();
      items[0]?.focus();
    } else if (e.key === 'End') {
      e.preventDefault();
      items[items.length - 1]?.focus();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      closeMenu(true);
    } else if (e.key === 'Tab') {
      closeMenu(false);
    }
  };

  const menuActions = [
    {
      key: 'profile',
      label: 'Hồ sơ cá nhân',
      icon: (
        <svg viewBox="0 0 18 18" aria-hidden="true">
          <circle cx="9" cy="6.2" r="3.2" />
          <path d="M3 16c.6-3.2 3-5 6-5s5.4 1.8 6 5" />
        </svg>
      ),
      onSelect: () => onNavigate('/ca-nhan'),
    },
    ...(isAdmin
      ? [
          {
            key: 'admin',
            label: 'Quản trị hệ thống',
            icon: (
              <svg viewBox="0 0 18 18" aria-hidden="true">
                <circle cx="9" cy="9" r="2.4" />
                <path d="M9 1.8v2M9 14.2v2M1.8 9h2M14.2 9h2M3.9 3.9l1.4 1.4M12.7 12.7l1.4 1.4M3.9 14.1l1.4-1.4M12.7 5.3l1.4-1.4" />
              </svg>
            ),
            onSelect: () => onNavigate('/admin'),
          },
        ]
      : [
          {
            key: 'schedule',
            label: 'Thời khóa biểu lớp',
            icon: (
              <svg viewBox="0 0 18 18" aria-hidden="true">
                <rect x="2.5" y="3.5" width="13" height="12" rx="2" />
                <path d="M6 2v3M12 2v3M2.5 7.5h13" />
              </svg>
            ),
            onSelect: () => onNavigate('/thoi-khoa-bieu'),
          },
        ]),
    {
      key: 'help',
      label: 'Bảng tin & Hướng dẫn',
      icon: (
        <svg viewBox="0 0 18 18" aria-hidden="true">
          <circle cx="9" cy="9" r="7" />
          <path d="M7 7a2 2 0 1 1 2.8 1.8c-.5.3-.8.7-.8 1.3v.4" />
          <path d="M9 12.8v.1" />
        </svg>
      ),
      onSelect: () => onNavigate('/thong-bao'),
    },
  ];

  const logoutStaggerIndex = menuActions.length + 2;
  const displayName = user.displayName || 'Thành viên 11A10';
  const emailLine = user.email || '11a10@cattien.edu.vn';
  const initials = getGivenName(user.displayName) || 'U';

  return (
    <div className={`u408${isOpen ? ' is-open' : ''}`}>
      <div className="u408-w" ref={wrapperRef}>
        <button
          ref={avatarRef}
          type="button"
          className="u408-av"
          aria-label={`Mở menu tài khoản ${displayName}`}
          aria-haspopup="menu"
          aria-expanded={isOpen}
          aria-controls={menuId}
          onClick={() => (isOpen ? closeMenu(false) : openMenu(null))}
          onKeyDown={handleAvatarKeyDown}
        >
          {user.photoURL ? (
            <img src={user.photoURL} alt={displayName} className="u408-av-img" />
          ) : (
            <span className="u408-av-fallback" aria-hidden="true">
              {initials}
            </span>
          )}
        </button>

        <span className="u408-dot" aria-hidden="true" />

        <div
          id={menuId}
          className="u408-m"
          role="menu"
          aria-label="Menu tài khoản"
          onKeyDown={handleMenuKeyDown}
        >
          <div className="u408-hd" style={{ '--i': 0 } as React.CSSProperties}>
            <b>{displayName}</b>
            <span>{emailLine}</span>
          </div>

          {menuActions.map((item, idx) => (
            <button
              key={item.key}
              ref={(el) => {
                itemRefs.current[idx] = el;
              }}
              type="button"
              className="u408-it"
              role="menuitem"
              tabIndex={-1}
              style={{ '--i': idx + 1 } as React.CSSProperties}
              onClick={() => {
                closeMenu(true);
                item.onSelect();
              }}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          ))}

          <div
            className="u408-hr"
            role="separator"
            style={{ '--i': menuActions.length + 1 } as React.CSSProperties}
          />

          <button
            ref={(el) => {
              itemRefs.current[menuActions.length] = el;
            }}
            type="button"
            className="u408-it is-out"
            role="menuitem"
            tabIndex={-1}
            style={{ '--i': logoutStaggerIndex } as React.CSSProperties}
            onClick={(e) => {
              closeMenu(true);
              onLogout(e);
            }}
          >
            <svg viewBox="0 0 18 18" aria-hidden="true">
              <path d="M7 3H4.5A1.5 1.5 0 0 0 3 4.5v9A1.5 1.5 0 0 0 4.5 15H7" />
              <path d="M11.5 12.5 15 9l-3.5-3.5M15 9H7.5" />
            </svg>
            <span>Đăng xuất</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default AccountMenu408;

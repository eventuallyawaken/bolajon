import React, { useEffect } from 'react';
import { LanguageSelector } from './LanguageSelector';
import { ThemeToggle } from './ThemeToggle';

/**
 * Locks background scroll and dismisses the mobile drawer on Escape.
 */
export function useMobileDrawerDismiss(isOpen: boolean, onClose: () => void) {
  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [isOpen, onClose]);
}

export const SidebarCloseButton: React.FC<{ onClose: () => void }> = ({ onClose }) => (
  <button
    type="button"
    className="mobile-sidebar-close"
    onClick={onClose}
    aria-label="Menyuni yopish"
  >
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
      <line x1="18" y1="6" x2="6" y2="18" />
      <line x1="6" y1="6" x2="18" y2="18" />
    </svg>
  </button>
);

export interface MobileNavSlot {
  key: string;
  label: string;
  icon: React.ReactNode;
  active: boolean;
  onClick: () => void;
  badge?: number;
}

export interface MobileCenterAction {
  label: string;
  onClick: () => void;
  icon?: React.ReactNode;
}

interface MobileBrandHeaderProps {
  title?: string;
  subtitle: string;
  variant?: 'erp' | 'parent' | 'superadmin';
  onClick?: () => void;
}

export const MobileBrandHeader: React.FC<MobileBrandHeaderProps> = ({
  title = 'Bolajon',
  subtitle,
  variant = 'erp',
  onClick,
}) => {
  return (
    <div
      className={`mobile-brand-header mobile-brand-header--${variant}`}
      onClick={onClick}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={
        onClick
          ? (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onClick();
              }
            }
          : undefined
      }
    >
      <div className="mobile-brand-mark" aria-hidden="true">
        {variant === 'superadmin' ? (
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="#fbbf24"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <polygon points="12 2 2 7 12 12 22 7 12 2" />
            <polyline points="2 17 12 22 22 17" />
            <polyline points="2 12 12 17 22 12" />
          </svg>
        ) : (
          <svg
            width="21"
            height="21"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <circle cx="12" cy="12" r="9" />
            <circle cx="12" cy="12" r="3" />
            <path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M18.4 5.6 17 7M7 17l-1.4 1.4" />
          </svg>
        )}
      </div>
      <div className="mobile-brand-text">
        <span className="mobile-brand-title">{title}</span>
        <span className="mobile-brand-sub">{subtitle}</span>
      </div>
    </div>
  );
};

interface SidebarMobileToolsProps {
  onClose?: () => void;
}

export const SidebarMobileTools: React.FC<SidebarMobileToolsProps> = () => {
  return (
    <div className="sidebar-mobile-tools">
      <LanguageSelector />
      <ThemeToggle />
    </div>
  );
};

interface MobileBottomNavProps {
  leftSlots: [MobileNavSlot, MobileNavSlot];
  rightSlot: MobileNavSlot;
  centerAction: MobileCenterAction;
  menuLabel: string;
  menuActive: boolean;
  onOpenMenu: () => void;
}

export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({
  leftSlots,
  rightSlot,
  centerAction,
  menuLabel,
  menuActive,
  onOpenMenu,
}) => {
  const renderSlot = (slot: MobileNavSlot) => (
    <button
      key={slot.key}
      type="button"
      className={`mobile-bottom-nav-item ${slot.active ? 'active' : ''}`}
      onClick={slot.onClick}
      aria-current={slot.active ? 'page' : undefined}
    >
      <span className="mobile-bottom-nav-indicator" aria-hidden="true" />
      <span className="mobile-bottom-nav-icon">
        {slot.icon}
        {typeof slot.badge === 'number' && slot.badge > 0 && (
          <span className="mobile-bottom-nav-badge">{slot.badge > 9 ? '9+' : slot.badge}</span>
        )}
      </span>
      <span className="mobile-bottom-nav-label">{slot.label}</span>
    </button>
  );

  return (
    <nav className="mobile-bottom-nav" aria-label="Mobil navigatsiya">
      {renderSlot(leftSlots[0])}
      {renderSlot(leftSlots[1])}

      <div className="mobile-bottom-nav-fab-slot">
        <button
          type="button"
          className="mobile-bottom-nav-fab"
          onClick={centerAction.onClick}
          aria-label={centerAction.label}
          title={centerAction.label}
        >
          {centerAction.icon ?? (
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
            >
              <line x1="12" y1="5" x2="12" y2="19" />
              <line x1="5" y1="12" x2="19" y2="12" />
            </svg>
          )}
        </button>
      </div>

      {renderSlot(rightSlot)}

      <button
        type="button"
        className={`mobile-bottom-nav-item ${menuActive ? 'active' : ''}`}
        onClick={onOpenMenu}
        aria-expanded={menuActive}
      >
        <span className="mobile-bottom-nav-indicator" aria-hidden="true" />
        <span className="mobile-bottom-nav-icon">
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          >
            <line x1="4" y1="7" x2="20" y2="7" />
            <line x1="4" y1="12" x2="20" y2="12" />
            <line x1="4" y1="17" x2="20" y2="17" />
          </svg>
        </span>
        <span className="mobile-bottom-nav-label">{menuLabel}</span>
      </button>
    </nav>
  );
};

export const MobileNavIcons = {
  home: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z" />
    </svg>
  ),
  attendance: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="4" width="18" height="18" rx="2" />
      <line x1="16" y1="2" x2="16" y2="6" />
      <line x1="8" y1="2" x2="8" y2="6" />
      <line x1="3" y1="10" x2="21" y2="10" />
      <path d="m9 15 2 2 4-4" />
    </svg>
  ),
  payments: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="2" y="5" width="20" height="14" rx="2" />
      <line x1="2" y1="10" x2="22" y2="10" />
    </svg>
  ),
  camera: (
    <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M23 7l-7 5 7 5V7z" />
      <rect x="1" y="5" width="15" height="14" rx="2" />
    </svg>
  ),
  medical: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M22 12h-4l-3 9L9 3l-3 9H2" />
    </svg>
  ),
  groups: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  ),
  warehouse: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
    </svg>
  ),
  tenants: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 21h18" />
      <path d="M5 21V7l8-4v18" />
      <path d="M19 21V11l-6-4" />
    </svg>
  ),
};

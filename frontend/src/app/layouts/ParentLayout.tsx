import React, { useState, useEffect } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { useAuthStore } from '@/shared/store/useAuthStore';
import { useNotificationStore } from '@/shared/store/useNotificationStore';
import { NotificationDropdown } from '@/shared/ui/NotificationDropdown';
import { ThemeToggle } from '@/shared/ui/ThemeToggle';
import { LanguageSelector } from '@/shared/ui/LanguageSelector';
import { UserAvatar } from '@/shared/ui/UserAvatar';
import { useT } from '@/shared/i18n';
import {
  MobileBrandHeader,
  MobileBottomNav,
  MobileNavIcons,
  SidebarMobileTools,
  SidebarCloseButton,
  useMobileDrawerDismiss,
} from '@/shared/ui/MobileNavChrome';
import { useParentPortal } from '@/features/parent/context/ParentPortalContext';

export const ParentLayout: React.FC<{ children?: React.ReactNode }> = ({ children }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const { t } = useT();
  const { user, logout, tenant } = useAuthStore();
  const { childrenList, activeChildId, setActiveChildId, activeChild } = useParentPortal();
  const { unreadCount, isOpen: isNotifOpen, setIsOpen: setIsNotifOpen, fetchNotifications } =
    useNotificationStore();
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

  useMobileDrawerDismiss(isMobileSidebarOpen, () => setIsMobileSidebarOpen(false));

  useEffect(() => {
    fetchNotifications('parent');
    const interval = setInterval(() => {
      fetchNotifications('parent');
    }, 30000);
    return () => clearInterval(interval);
  }, [fetchNotifications]);

  const currentPath = location.pathname;

  const getPageTitle = () => {
    switch (currentPath) {
      case '/parent/attendance':
        return t('parent.title.attendance');
      case '/parent/menu':
        return t('parent.title.menu');
      case '/parent/cameras':
        return t('parent.title.cameras');
      case '/parent/payments':
        return t('parent.title.payments');
      case '/parent/profile':
        return t('parent.title.profile');
      default:
        return t('parent.title.overview');
    }
  };

  const navItems = [
    { to: '/parent', label: t('parent.nav.overview') },
    { to: '/parent/attendance', label: t('parent.nav.attendance') },
    { to: '/parent/menu', label: t('parent.nav.menu') },
    { to: '/parent/cameras', label: t('parent.nav.cameras') },
    { to: '/parent/payments', label: t('parent.nav.payments') },
    { to: '/parent/profile', label: t('parent.nav.profile') },
  ];

  return (
    <div className="app-shell">
      <div
        className={`sidebar-overlay ${isMobileSidebarOpen ? 'active' : ''}`}
        role="button"
        tabIndex={isMobileSidebarOpen ? 0 : -1}
        aria-label="Menyuni yopish"
        onClick={() => setIsMobileSidebarOpen(false)}
      />

      <aside className={`sidebar ${isMobileSidebarOpen ? 'open' : ''}`} id="sidebar">
        <div className="sidebar-header">
          <div className="brand-mark">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
              <circle cx="12" cy="12" r="10" />
              <path d="M12 2.5v2.5M12 19v2.5M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M2.5 12H5M19 12h2.5M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8" />
            </svg>
          </div>
          <div className="brand-info">
            <span className="brand-name">{tenant?.name || 'Bolajon ERP'}</span>
            <span className="brand-tag">{t('parent.brandTag')}</span>
          </div>
          <SidebarCloseButton onClose={() => setIsMobileSidebarOpen(false)} />
        </div>

        {childrenList.length > 0 && (
          <div className="branch-switcher">
            <select
              className="branch-select"
              value={activeChildId}
              onChange={(e) => setActiveChildId(e.target.value)}
            >
              {childrenList.map((child) => (
                <option key={child.id} value={child.id}>
                  {child.fullName}
                </option>
              ))}
            </select>
          </div>
        )}

        <nav className="sidebar-nav">
          <div>
            <div className="nav-section-title">{t('nav.section.main')}</div>
            <ul className="nav-list">
              {navItems.map((item) => (
                <li key={item.to}>
                  <Link
                    to={item.to}
                    className={`nav-item ${currentPath === item.to ? 'active' : ''}`}
                    onClick={() => setIsMobileSidebarOpen(false)}
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </nav>

        <div className="sidebar-footer" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <UserAvatar fullName={user?.fullName} avatarUrl={user?.avatarUrl} size={38} />
            <div className="profile-meta">
              <span className="profile-name">{user?.fullName || t('role.parent')}</span>
              <span className="profile-role">
                {activeChild ? activeChild.groupName : t('role.parent')}
              </span>
            </div>
          </div>

          <button
            type="button"
            title={t('common.logout')}
            onClick={async () => {
              await logout();
              toast.info(t('common.loggedOut'));
              navigate('/login');
            }}
            style={{
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              color: '#ef4444',
              padding: '6px',
              display: 'flex',
              alignItems: 'center',
              borderRadius: '6px',
            }}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
              <polyline points="16 17 21 12 16 7" />
              <line x1="21" y1="12" x2="9" y2="12" />
            </svg>
          </button>
        </div>

        <SidebarMobileTools />
      </aside>

      <div className="main-wrapper">
        <header className="topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="menu-toggle"
              onClick={() => setIsMobileSidebarOpen(!isMobileSidebarOpen)}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="3" y1="6" x2="21" y2="6" />
                <line x1="3" y1="12" x2="21" y2="12" />
                <line x1="3" y1="18" x2="21" y2="18" />
              </svg>
            </button>
            <MobileBrandHeader
              variant="parent"
              subtitle={location.pathname === '/parent' ? t('topbar.parentBrandSub') : getPageTitle()}
              onClick={() => navigate('/parent')}
            />
            <h1 className="page-title">{getPageTitle()}</h1>
          </div>

          <div className="topbar-right">
            <div className="topbar-desktop-tools">
              <LanguageSelector />
              <ThemeToggle />
            </div>

            <div style={{ position: 'relative' }}>
              <button
                type="button"
                className="btn btn-icon notif-btn"
                onClick={() => setIsNotifOpen(!isNotifOpen)}
                title={t('common.notifications')}
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
                  <path d="M13.73 21a2 2 0 0 1-3.46 0" />
                </svg>
                {unreadCount > 0 && (
                  <span
                    style={{
                      position: 'absolute',
                      top: '2px',
                      right: '2px',
                      background: '#ef4444',
                      color: '#ffffff',
                      borderRadius: '50%',
                      width: '18px',
                      height: '18px',
                      fontSize: '10px',
                      fontWeight: 'bold',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      boxShadow: '0 0 0 2px #fff',
                    }}
                  >
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>
              <NotificationDropdown />
            </div>

            <button
              type="button"
              onClick={() => navigate('/parent/profile')}
              title={`${user?.fullName || ''} — ${t('avatar.topbarTitle')}`}
              aria-label={t('avatar.topbarTitle')}
              style={{
                background: 'none',
                border: 'none',
                padding: 0,
                borderRadius: '9999px',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <UserAvatar fullName={user?.fullName} avatarUrl={user?.avatarUrl} size={38} />
            </button>
          </div>
        </header>

        <main className="page-content">{children || <Outlet />}</main>

        <MobileBottomNav
          leftSlots={[
            {
              key: 'home',
              label: t('nav.mobileHome'),
              icon: MobileNavIcons.home,
              active: location.pathname === '/parent',
              onClick: () => {
                setIsMobileSidebarOpen(false);
                navigate('/parent');
              },
            },
            {
              key: 'attendance',
              label: t('nav.mobileAttendance'),
              icon: MobileNavIcons.attendance,
              active: location.pathname.startsWith('/parent/attendance'),
              onClick: () => {
                setIsMobileSidebarOpen(false);
                navigate('/parent/attendance');
              },
            },
          ]}
          centerAction={{
            label: t('nav.mobileCameras'),
            icon: MobileNavIcons.camera,
            onClick: () => {
              setIsMobileSidebarOpen(false);
              navigate('/parent/cameras');
            },
          }}
          rightSlot={{
            key: 'payments',
            label: t('nav.mobilePayments'),
            icon: MobileNavIcons.payments,
            active: location.pathname.startsWith('/parent/payments'),
            onClick: () => {
              setIsMobileSidebarOpen(false);
              navigate('/parent/payments');
            },
          }}
          menuLabel={t('nav.mobileMenu')}
          menuActive={
            isMobileSidebarOpen ||
            location.pathname.startsWith('/parent/menu') ||
            location.pathname.startsWith('/parent/profile')
          }
          onOpenMenu={() => setIsMobileSidebarOpen((v) => !v)}
        />
      </div>
    </div>
  );
};

export default ParentLayout;

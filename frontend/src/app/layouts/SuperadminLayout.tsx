import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { useSuperadminContext } from '@/features/superadmin/context/SuperadminContext';
import type { SuperadminTab } from '@/features/superadmin/types';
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

interface SuperadminLayoutProps {
  children?: React.ReactNode;
}

export const SuperadminLayout: React.FC<SuperadminLayoutProps> = ({ children }) => {
  const navigate = useNavigate();
  const { user, logout } = useAuthStore();
  const { t } = useT();
  const { unreadCount, isOpen: isNotifOpen, setIsOpen: setIsNotifOpen } = useNotificationStore();
  const {
    activeTab,
    setActiveTab,
    tenantCounts,
    openCreateModal,
    openCreatePlanModal,
    searchQuery,
    setSearchQuery,
  } = useSuperadminContext();

  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

  useMobileDrawerDismiss(isMobileSidebarOpen, () => setIsMobileSidebarOpen(false));

  const handleTabChange = (tab: SuperadminTab) => {
    setIsMobileSidebarOpen(false);
    setActiveTab(tab);
  };

  const getPageTitle = () => {
    switch (activeTab) {
      case 'tenants':
        return t('sa.title.tenants');
      case 'plans':
        return t('sa.title.plans');
      case 'invoices':
        return t('sa.title.invoices');
      case 'logs':
        return t('sa.title.logs');
      case 'profile':
        return t('sa.title.profile');
      default:
        return t('sa.title.overview');
    }
  };

  return (
    <div className="app-shell">
      {/* Mobile sidebar overlay */}
      <div
        className={`sidebar-overlay ${isMobileSidebarOpen ? 'active' : ''}`}
        id="sidebarOverlay"
        role="button"
        tabIndex={isMobileSidebarOpen ? 0 : -1}
        aria-label="Menyuni yopish"
        onClick={() => setIsMobileSidebarOpen(false)}
      ></div>

      {/* ================= SUPERADMIN SIDEBAR ================= */}
      <aside className={`sidebar ${isMobileSidebarOpen ? 'open' : ''}`} id="sidebar">
        <div className="sidebar-header">
          <div
            className="brand-mark"
            style={{
              background: 'linear-gradient(135deg, #0f172a 0%, #334155 100%)',
              boxShadow: '0 4px 12px rgba(15, 23, 42, 0.25)',
            }}
          >
            <svg
              width="22"
              height="22"
              viewBox="0 0 24 24"
              fill="none"
              stroke="#f59e0b"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <polygon points="12 2 2 7 12 12 22 7 12 2"></polygon>
              <polyline points="2 17 12 22 22 17"></polyline>
              <polyline points="2 12 12 17 22 12"></polyline>
            </svg>
          </div>
          <div className="brand-info">
            <span className="brand-name">Bolajon SaaS</span>
            <span className="superadmin-brand-tag">{t('sa.brandSub')}</span>
          </div>
          <SidebarCloseButton onClose={() => setIsMobileSidebarOpen(false)} />
        </div>

        <nav className="sidebar-nav" aria-label="Superadmin navigatsiya">
          <div>
            <div className="nav-section-title">{t('sa.nav.platform')}</div>
            <ul className="nav-list">
              <li>
                <button
                  type="button"
                  className={`nav-item ${activeTab === 'overview' ? 'active' : ''}`}
                  onClick={() => handleTabChange('overview')}
                  style={{ width: '100%', textAlign: 'left', background: 'none', border: 'none', cursor: 'pointer' }}
                >
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <rect x="3" y="3" width="7" height="9" rx="2"></rect>
                    <rect x="14" y="3" width="7" height="5" rx="2"></rect>
                    <rect x="14" y="12" width="7" height="9" rx="2"></rect>
                    <rect x="3" y="16" width="7" height="5" rx="2"></rect>
                  </svg>
                  {t('sa.nav.overview')}
                </button>
              </li>

              <li>
                <button
                  type="button"
                  className={`nav-item ${activeTab === 'tenants' ? 'active' : ''}`}
                  onClick={() => handleTabChange('tenants')}
                  style={{ width: '100%', textAlign: 'left', background: 'none', border: 'none', cursor: 'pointer' }}
                >
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M3 21h18"></path>
                    <path d="M5 21V7l8-4v18"></path>
                    <path d="M19 21V11l-6-4"></path>
                  </svg>
                  {t('sa.nav.tenants')}
                  <span
                    className="nav-badge"
                    style={{ background: 'var(--brand-soft)', color: 'var(--brand-primary)' }}
                  >
                    {tenantCounts.all}
                  </span>
                </button>
              </li>

              <li>
                <button
                  type="button"
                  className={`nav-item ${activeTab === 'plans' ? 'active' : ''}`}
                  onClick={() => handleTabChange('plans')}
                  style={{ width: '100%', textAlign: 'left', background: 'none', border: 'none', cursor: 'pointer' }}
                >
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <rect x="2" y="5" width="20" height="14" rx="2"></rect>
                    <line x1="2" y1="10" x2="22" y2="10"></line>
                  </svg>
                  {t('sa.nav.plans')}
                </button>
              </li>

              <li>
                <button
                  type="button"
                  className={`nav-item ${activeTab === 'invoices' ? 'active' : ''}`}
                  onClick={() => handleTabChange('invoices')}
                  style={{ width: '100%', textAlign: 'left', background: 'none', border: 'none', cursor: 'pointer' }}
                >
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M12 2v20"></path>
                    <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"></path>
                  </svg>
                  {t('sa.nav.invoices')}
                </button>
              </li>

              <li>
                <button
                  type="button"
                  className={`nav-item ${activeTab === 'logs' ? 'active' : ''}`}
                  onClick={() => handleTabChange('logs')}
                  style={{ width: '100%', textAlign: 'left', background: 'none', border: 'none', cursor: 'pointer' }}
                >
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <polyline points="4 17 10 11 4 5"></polyline>
                    <line x1="12" y1="19" x2="20" y2="19"></line>
                  </svg>
                  {t('sa.nav.logs')}
                </button>
              </li>
            </ul>
          </div>

          <div>
            <div className="nav-section-title">{t('sa.nav.quick')}</div>
            <ul className="nav-list">
              <li>
                <button
                  type="button"
                  className="nav-item"
                  onClick={() => handleTabChange('tenants')}
                  style={{ width: '100%', textAlign: 'left', background: 'none', border: 'none', cursor: 'pointer' }}
                >
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"></path>
                    <polyline points="10 17 15 12 10 7"></polyline>
                    <line x1="15" y1="12" x2="3" y2="12"></line>
                  </svg>
                  {t('sa.nav.selectTenant')}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  className={`nav-item ${activeTab === 'profile' ? 'active' : ''}`}
                  onClick={() => handleTabChange('profile')}
                  style={{ width: '100%', textAlign: 'left', background: 'none', border: 'none', cursor: 'pointer' }}
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
                    <circle cx="12" cy="7" r="4"></circle>
                  </svg>
                  {t('sa.nav.profile')}
                </button>
              </li>
            </ul>
          </div>
        </nav>

        <SidebarMobileTools />

        <div className="sidebar-footer" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <UserAvatar
              fullName={user?.fullName || 'SA'}
              avatarUrl={user?.avatarUrl}
              size={38}
              background="#fef3c7"
              color="#b45309"
              borderColor="#fde68a"
            />
            <div className="profile-meta">
              <span className="profile-name">{user?.fullName || 'Bobur Alimov'}</span>
              <span className="profile-role">{t('role.superadminFull')}</span>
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
      </aside>

      {/* ================= MAIN WRAPPER ================= */}
      <div className="main-wrapper">
        <header className="topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="menu-toggle"
              id="menuToggle"
              aria-label="Menyuni ochish"
              onClick={() => setIsMobileSidebarOpen(!isMobileSidebarOpen)}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <line x1="3" y1="6" x2="21" y2="6"></line>
                <line x1="3" y1="12" x2="21" y2="12"></line>
                <line x1="3" y1="18" x2="21" y2="18"></line>
              </svg>
            </button>
            <MobileBrandHeader
              variant="superadmin"
              title="Bolajon SaaS"
              subtitle={activeTab === 'overview' ? t('sa.brandSub') : getPageTitle()}
              onClick={() => handleTabChange('overview')}
            />
            <h1 className="page-title">{getPageTitle()}</h1>
          </div>

          <div className="topbar-right">
            <div className="topbar-desktop-only">
              <div className="search-box">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="11" cy="11" r="8"></circle>
                  <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
                </svg>
                <input
                  type="search"
                  placeholder={t('sa.searchPlaceholder')}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>

              <LanguageSelector />
              <ThemeToggle />
            </div>

            <div style={{ position: 'relative' }}>
              <button
                type="button"
                className="btn btn-icon notif-btn"
                aria-label={t('common.notifications')}
                onClick={() => setIsNotifOpen(!isNotifOpen)}
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path>
                  <path d="M13.73 21a2 2 0 0 1-3.46 0"></path>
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

            <div className="topbar-desktop-only">
              {activeTab === 'plans' ? (
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={openCreatePlanModal}
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
                    <line x1="12" y1="5" x2="12" y2="19"></line>
                    <line x1="5" y1="12" x2="19" y2="12"></line>
                  </svg>
                  {t('sa.addPlan')}
                </button>
              ) : (
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={openCreateModal}
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
                    <line x1="12" y1="5" x2="12" y2="19"></line>
                    <line x1="5" y1="12" x2="19" y2="12"></line>
                  </svg>
                  {t('sa.addTenant')}
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => handleTabChange('profile')}
              title={`${user?.fullName || 'Superadmin'} — ${t('avatar.topbarTitle')}`}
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
              <UserAvatar
                fullName={user?.fullName || 'SA'}
                avatarUrl={user?.avatarUrl}
                size={38}
                background="#fef3c7"
                color="#b45309"
                borderColor="#fde68a"
              />
            </button>
          </div>
        </header>

        <main className="page-content">{children}</main>

        <MobileBottomNav
          leftSlots={[
            {
              key: 'overview',
              label: t('nav.mobileHome'),
              icon: MobileNavIcons.home,
              active: activeTab === 'overview',
              onClick: () => handleTabChange('overview'),
            },
            {
              key: 'tenants',
              label: 'Tenants',
              icon: MobileNavIcons.tenants,
              active: activeTab === 'tenants',
              onClick: () => handleTabChange('tenants'),
            },
          ]}
          centerAction={{
            label: activeTab === 'plans' ? t('sa.addPlan') : t('sa.addTenant'),
            onClick: activeTab === 'plans' ? openCreatePlanModal : openCreateModal,
          }}
          rightSlot={{
            key: 'invoices',
            label: 'Billing',
            icon: MobileNavIcons.payments,
            active: activeTab === 'invoices',
            onClick: () => handleTabChange('invoices'),
          }}
          menuLabel={t('nav.mobileMenu')}
          menuActive={
            isMobileSidebarOpen ||
            activeTab === 'plans' ||
            activeTab === 'logs' ||
            activeTab === 'profile'
          }
          onOpenMenu={() => setIsMobileSidebarOpen((v) => !v)}
        />
      </div>
    </div>
  );
};

export default SuperadminLayout;

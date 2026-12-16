import React, { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { useAuthStore, getDefaultRouteForRole } from '@/shared/store/useAuthStore';
import { LanguageSelector } from '@/shared/ui/LanguageSelector';
import { useT } from '@/shared/i18n';

const SHOW_DEMO_ACCOUNTS = import.meta.env.VITE_SHOW_DEMO_ACCOUNTS !== 'false';

const DEMO_ROLES = [
  { role: 'director', roleKey: 'role.director' as const, icon: '🏢', phone: '+998 90 123 45 66', color: '#0d9488' },
  { role: 'accountant', roleKey: 'role.accountant' as const, icon: '💼', phone: '+998 93 456 33 44', color: '#d97706' },
  { role: 'teacher', roleKey: 'role.teacher' as const, icon: '👩‍🏫', phone: '+998 90 234 11 22', color: '#0284c7' },
  { role: 'nurse', roleKey: 'role.nurse' as const, icon: '🩺', phone: '+998 97 567 44 55', color: '#059669' },
  { role: 'chef', roleKey: 'role.chef' as const, icon: '👨‍🍳', phone: '+998 94 555 22 11', color: '#ea580c' },
  { role: 'guard', roleKey: 'role.guard' as const, icon: '🛡️', phone: '+998 95 666 33 22', color: '#475569' },
  { role: 'parent', roleKey: 'role.parent' as const, icon: '👨‍👩‍👧', phone: '+998 90 777 88 99', color: '#db2777' },
];

export const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const { login, demoLogin } = useAuthStore();
  const { t } = useT();
  const passwordInputRef = useRef<HTMLInputElement | null>(null);
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [demoLoadingRole, setDemoLoadingRole] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!phone.trim() || !password) {
      toast.error(t('login.fillRequired'));
      return;
    }

    setLoading(true);
    const res = await login(phone.trim(), password);
    setLoading(false);

    if (res.success) {
      toast.success(t('login.welcome'));
      const role = res.role || useAuthStore.getState().user?.role;
      navigate(getDefaultRouteForRole(role), { replace: true });
    } else {
      toast.error(res.message || t('login.error'));
    }
  };

  const handleOneClickDemo = async (role: string) => {
    setDemoLoadingRole(role);
    const res = await demoLogin(role);
    setDemoLoadingRole(null);

    if (res.success) {
      toast.success(t('login.welcome'));
      const nextRole = res.role || useAuthStore.getState().user?.role;
      navigate(getDefaultRouteForRole(nextRole), { replace: true });
    } else {
      toast.error(res.message || t('login.error'));
    }
  };

  const handleSuperadminHint = () => {
    setPhone('superadmin@bolajon.uz');
    setPassword('');
    toast.info(t('login.superadminHint'));
    passwordInputRef.current?.focus();
  };

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      background: 'linear-gradient(135deg, #f0fdf4 0%, #e0f2fe 100%)',
      padding: '20px 14px',
      fontFamily: 'Inter, system-ui, sans-serif',
      position: 'relative',
    }}>
      <div style={{ position: 'absolute', top: '16px', right: '18px' }}>
        <LanguageSelector />
      </div>

      <div style={{
        width: '100%',
        maxWidth: '500px',
        background: '#ffffff',
        borderRadius: '18px',
        boxShadow: '0 12px 30px -6px rgba(15, 23, 42, 0.1), 0 8px 10px -6px rgba(15, 23, 42, 0.04)',
        padding: '28px 24px',
        border: '1px solid #e2e8f0',
        marginTop: '28px',
      }}>
        <div style={{ textAlign: 'center', marginBottom: '22px' }}>
          <div style={{
            width: '54px',
            height: '54px',
            borderRadius: '14px',
            background: 'linear-gradient(135deg, #0d9488 0%, #059669 100%)',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#fff',
            marginBottom: '12px',
            boxShadow: '0 4px 12px rgba(13, 148, 136, 0.3)',
          }}>
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
              <circle cx="12" cy="12" r="9" />
              <circle cx="12" cy="12" r="3" />
              <path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M18.4 5.6 17 7M7 17l-1.4 1.4" />
            </svg>
          </div>
          <h2 style={{ fontSize: '23px', fontWeight: '800', color: '#0f172a', margin: '0 0 6px 0' }}>
            {t('login.title')}
          </h2>
          <p style={{ fontSize: '13.5px', color: '#64748b', margin: 0 }}>
            {t('login.subtitle')}
          </p>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div>
            <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', color: '#334155', marginBottom: '6px' }}>
              {t('login.phone')}
            </label>
            <input
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder={t('login.phonePlaceholder')}
              required
              style={{
                width: '100%',
                padding: '11px 14px',
                borderRadius: '10px',
                border: '1px solid #cbd5e1',
                fontSize: '14px',
                outline: 'none',
                boxSizing: 'border-box',
              }}
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', color: '#334155', marginBottom: '6px' }}>
              {t('login.password')}
            </label>
            <div style={{ position: 'relative' }}>
              <input
                ref={passwordInputRef}
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                required
                style={{
                  width: '100%',
                  padding: '11px 56px 11px 14px',
                  borderRadius: '10px',
                  border: '1px solid #cbd5e1',
                  fontSize: '14px',
                  outline: 'none',
                  boxSizing: 'border-box',
                }}
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={t('login.show')}
                style={{
                  position: 'absolute',
                  right: '10px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  color: '#64748b',
                  fontSize: '12px',
                  fontWeight: 600,
                }}
              >
                {showPassword ? t('login.hide') : t('login.show')}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading || demoLoadingRole !== null}
            style={{
              width: '100%',
              padding: '12px',
              borderRadius: '10px',
              background: '#0d9488',
              color: '#ffffff',
              fontSize: '15px',
              fontWeight: '700',
              border: 'none',
              cursor: loading ? 'not-allowed' : 'pointer',
              marginTop: '4px',
            }}
          >
            {loading ? t('login.checking') : t('login.submit')}
          </button>
        </form>

        {SHOW_DEMO_ACCOUNTS && (
          <div style={{ marginTop: '22px', paddingTop: '18px', borderTop: '1px dashed #cbd5e1' }}>
            <div style={{
              background: 'linear-gradient(135deg, #f0fdfa 0%, #ecfeff 100%)',
              border: '1px solid #99f6e4',
              borderRadius: '12px',
              padding: '12px 14px',
              marginBottom: '12px',
              textAlign: 'center',
            }}>
              <p style={{ fontSize: '13.5px', fontWeight: '800', color: '#0f766e', margin: '0 0 4px 0' }}>
                ⚡ {t('login.demoTitle')}
              </p>
              <p style={{ fontSize: '11.5px', color: '#475569', margin: 0, lineHeight: '1.45' }}>
                {t('login.demoSubtitle')}
              </p>
            </div>

            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(195px, 1fr))',
              gap: '8px',
            }}>
              {DEMO_ROLES.map((acc) => {
                const isBusy = demoLoadingRole === acc.role;
                return (
                  <button
                    key={acc.role}
                    type="button"
                    disabled={loading || demoLoadingRole !== null}
                    onClick={() => void handleOneClickDemo(acc.role)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '8px',
                      padding: '10px 12px',
                      borderRadius: '10px',
                      background: isBusy ? '#f0fdfa' : '#f8fafc',
                      border: `1px solid ${isBusy ? '#0d9488' : '#e2e8f0'}`,
                      fontSize: '12.5px',
                      cursor: demoLoadingRole ? 'wait' : 'pointer',
                      textAlign: 'left',
                      transition: 'all 0.15s ease',
                    }}
                  >
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontWeight: '700', color: '#0f172a', whiteSpace: 'nowrap' }}>
                        {acc.icon} {t(acc.roleKey)}
                      </div>
                      <div style={{ fontSize: '11px', color: '#64748b', marginTop: '2px' }}>
                        {acc.phone}
                      </div>
                    </div>
                    <span style={{
                      color: acc.color,
                      fontWeight: '700',
                      fontSize: '11px',
                      whiteSpace: 'nowrap',
                      flexShrink: 0,
                    }}>
                      {isBusy ? '...' : t('login.demoEnterBtn')}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Superadmin — Credentials Protected Card */}
            <button
              type="button"
              onClick={handleSuperadminHint}
              style={{
                width: '100%',
                marginTop: '9px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '8px',
                padding: '10px 12px',
                borderRadius: '10px',
                background: '#fffbeb',
                border: '1px solid #fde68a',
                fontSize: '12.5px',
                cursor: 'pointer',
                textAlign: 'left',
              }}
            >
              <div>
                <div style={{ fontWeight: '700', color: '#0f172a' }}>
                  👑 {t('role.superadminFull')}
                </div>
                <div style={{ fontSize: '11px', color: '#92400e', marginTop: '2px' }}>
                  SaaS boshqaruv portali
                </div>
              </div>
              <span style={{
                fontSize: '11px',
                fontWeight: '700',
                color: '#b45309',
                background: '#fef3c7',
                border: '1px solid #fcd34d',
                padding: '4px 8px',
                borderRadius: '999px',
                whiteSpace: 'nowrap',
                flexShrink: 0,
              }}>
                🔒 {t('login.superadminLocked')}
              </span>
            </button>

            <p style={{ fontSize: '11px', color: '#94a3b8', textAlign: 'center', marginTop: '10px', marginBottom: 0 }}>
              {t('login.demoPassNote')} <code>Password123!</code>
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

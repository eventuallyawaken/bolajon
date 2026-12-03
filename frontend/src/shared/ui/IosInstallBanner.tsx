import React, { useEffect, useState } from 'react';

const DISMISS_STORAGE_KEY = 'bolajon_ios_install_dismissed';

function shouldShowIosInstallGuide(): boolean {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return false;
  try {
    if (localStorage.getItem(DISMISS_STORAGE_KEY) === '1') return false;
  } catch {
    // Ignore storage access errors in restricted modes
  }

  const ua = navigator.userAgent || '';
  const isIosDevice =
    /iphone|ipad|ipod/i.test(ua) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (!isIosDevice) return false;

  const isSafariBrowser =
    /safari/i.test(ua) && !/crios|fxios|edgios|opios|duckduckgo/i.test(ua);
  if (!isSafariBrowser) return false;

  const nav = window.navigator as Navigator & { standalone?: boolean };
  const isStandalone =
    Boolean(nav.standalone) || window.matchMedia('(display-mode: standalone)').matches;

  return !isStandalone;
}

export const IosInstallBanner: React.FC = () => {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    setVisible(shouldShowIosInstallGuide());
  }, []);

  if (!visible) return null;

  const handleDismiss = () => {
    try {
      localStorage.setItem(DISMISS_STORAGE_KEY, '1');
    } catch {
      // Ignore storage errors
    }
    setVisible(false);
  };

  return (
    <div
      role="status"
      aria-live="polite"
      style={{
        position: 'fixed',
        left: 12,
        right: 12,
        bottom: 'calc(12px + env(safe-area-inset-bottom, 0px))',
        zIndex: 9999,
        maxWidth: 460,
        margin: '0 auto',
        background: 'var(--bg-surface, #ffffff)',
        border: '1px solid var(--brand-border, #ccfbf1)',
        borderLeft: '4px solid var(--brand-primary, #0d9488)',
        borderRadius: 14,
        boxShadow: '0 12px 32px rgba(15, 23, 42, 0.16)',
        padding: '12px 14px',
        display: 'flex',
        alignItems: 'center',
        gap: 12,
      }}
    >
      <img
        src="/apple-touch-icon.png"
        alt="Bolajon ERP"
        style={{ width: 40, height: 40, borderRadius: 10, flexShrink: 0 }}
      />
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-primary, #0f172a)' }}>
          Bolajon ERP — iPhone ilova rejimi
        </div>
        <div style={{ fontSize: 12, color: 'var(--text-secondary, #475569)', marginTop: 2, lineHeight: 1.4 }}>
          Ilova sifatida o‘rnatish: Ulashish (Share) -&gt; &apos;На экран Домой&apos; (Add to Home Screen)
        </div>
      </div>
      <button
        type="button"
        onClick={handleDismiss}
        aria-label="Yopish"
        style={{
          width: 28,
          height: 28,
          borderRadius: 8,
          border: 'none',
          background: 'var(--bg-subtle, #f1f5f9)',
          color: 'var(--text-secondary, #475569)',
          fontSize: 14,
          fontWeight: 700,
          cursor: 'pointer',
          flexShrink: 0,
        }}
      >
        ✕
      </button>
    </div>
  );
};

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';

import '@/styles/tokens.css';
import '@/styles/base.css';
import '@/styles/layout.css';
import '@/styles/components.css';
import '@/styles/pages/superadmin.css';
import '@/styles/pages/dashboard.css';
import '@/styles/pages/attendance.css';
import '@/styles/pages/handover.css';
import '@/styles/pages/finance.css';
import '@/styles/pages/child-profile.css';
import '@/styles/mobile.css';
import 'react-toastify/dist/ReactToastify.css';

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {
      // Non-critical: browser fallback without SW remains fully functional
    });
  });
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);

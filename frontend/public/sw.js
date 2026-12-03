// Minimal network-only pass-through Service Worker for PWA installability.
// Never caches API responses, auth requests, or dynamic ERP data.
self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const reqUrl = new URL(event.request.url);
  if (reqUrl.origin !== self.location.origin || reqUrl.pathname.startsWith('/api')) {
    return;
  }
  event.respondWith(fetch(event.request));
});

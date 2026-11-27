const CACHE_NAME = 'engineers-syndicate-pwa-v10';
const APP_SHELL = [
  '/app/?mode=mobile&pwa=1',
  '/icon-192.png',
  '/icon-512.png',
  '/syndicate-logo.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);

  // Always network-first for API calls and manifest
  if (url.pathname.startsWith('/api/') || url.pathname.endsWith('manifest.webmanifest')) {
    event.respondWith(fetch(event.request));
    return;
  }

  // For navigation requests (HTML pages), serve the app shell with pwa params preserved
  if (event.request.mode === 'navigate') {
    event.respondWith(
      fetch(event.request).catch(() =>
        caches.match('/app/?mode=mobile&pwa=1').then((res) => res || caches.match('/'))
      )
    );
    return;
  }

  // Cache-first for static assets
  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached;
      return fetch(event.request).then((response) => {
        if (response && response.status === 200 && response.type === 'basic') {
          const responseClone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, responseClone));
        }
        return response;
      }).catch(() => caches.match('/'));
    })
  );
});

/**
 * KNZiN Zero-Dependency Service Worker (020-installable-pwa)
 *
 * Security & Financial Invariant:
 * - NEVER caches non-GET requests
 * - Enforces strict NetworkOnly bypass for /api/, /sanctum/, /auth/, /admin/, /checkout/, /storage/, and /media/
 * - Pre-caches only static application shell assets (/offline.html, /manifest.webmanifest, /icons/*)
 */

const SHELL_CACHE = 'knzin-shell-v1';

const PRECACHE_URLS = [
  '/offline.html',
  '/manifest.webmanifest',
  '/icons/icon-192x192.png',
  '/icons/icon-512x512.png',
  '/icons/icon-maskable-512x512.png',
  '/icons/apple-touch-icon.png',
];

const NETWORK_ONLY_PATTERNS = [
  '/api/',
  '/sanctum/',
  '/auth/',
  '/admin/',
  '/checkout/',
  '/storage/',
  '/media/',
];

function isNetworkOnlyRequest(request, url) {
  if (request.method !== 'GET') {
    return true;
  }

  if (url.port === '8000' || url.port === '8001') {
    return true;
  }

  const path = url.pathname.toLowerCase();
  if (
    path.startsWith('/api/') ||
    path.startsWith('/sanctum/') ||
    path.includes('/auth/') ||
    path.includes('/admin') ||
    path.includes('/checkout') ||
    path.includes('/storage/') ||
    path.includes('/media/')
  ) {
    return true;
  }

  for (let i = 0; i < NETWORK_ONLY_PATTERNS.length; i += 1) {
    if (path.includes(NETWORK_ONLY_PATTERNS[i])) {
      return true;
    }
  }

  return false;
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(SHELL_CACHE)
      .then((cache) => cache.addAll(PRECACHE_URLS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.map((key) => {
            if (key !== SHELL_CACHE) {
              return caches.delete(key);
            }
            return Promise.resolve(false);
          })
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // 1. Strict NetworkOnly bypass for mutations, API, auth, admin, checkout, and protected media
  if (isNetworkOnlyRequest(request, url)) {
    return;
  }

  // 2. Same-origin static Next.js build assets & icons: StaleWhileRevalidate
  if (
    url.origin === self.location.origin &&
    (url.pathname.startsWith('/_next/static/') || url.pathname.startsWith('/icons/'))
  ) {
    event.respondWith(
      caches.open(SHELL_CACHE).then((cache) =>
        cache.match(request).then((cachedResponse) => {
          const networkFetch = fetch(request)
            .then((networkResponse) => {
              if (networkResponse && networkResponse.status === 200) {
                cache.put(request, networkResponse.clone());
              }
              return networkResponse;
            })
            .catch(() => cachedResponse);

          return cachedResponse || networkFetch;
        })
      )
    );
    return;
  }

  // 3. HTML Document Navigations: NetworkFirst with /offline.html fallback
  if (request.mode === 'navigate' || (request.headers.get('accept') || '').includes('text/html')) {
    event.respondWith(
      fetch(request).catch(() =>
        caches.open(SHELL_CACHE).then((cache) => cache.match('/offline.html'))
      )
    );
  }
});

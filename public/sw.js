// Keeps a copy of the app so it opens without internet.
// Pages are loaded fresh when online (so updates show up), with the cached copy as a fallback.
// Bundled files have unique names per version, so those are served straight from the cache.

const CACHE = 'recipe-book-v5';

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));

self.addEventListener('fetch', (event) => {
  const request = event.request;
  const url = new URL(request.url);
  // Only this site's own files
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;
  // Recipe pages fetched for import are never cached
  if (url.pathname.startsWith('/api/')) return;

  if (url.pathname.startsWith('/_expo/static/')) {
    event.respondWith(
      caches.match(request).then(
        (cached) =>
          cached ||
          fetch(request).then((response) => {
            const copy = response.clone();
            caches.open(CACHE).then((cache) => cache.put(request, copy));
            return response;
          }),
      ),
    );
    return;
  }

  event.respondWith(
    fetch(request)
      .then((response) => {
        const copy = response.clone();
        caches.open(CACHE).then((cache) => cache.put(request, copy));
        return response;
      })
      .catch(() =>
        caches
          .match(request)
          .then((cached) => cached || (request.mode === 'navigate' ? caches.match('/') : undefined)),
      ),
  );
});

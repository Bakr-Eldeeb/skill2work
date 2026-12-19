/* Public asset cache only. Never cache HTML, API calls, credentials, or user records. */
const PREFIX = 'skill2work-static-' + new URL(self.registration.scope).pathname + '-';
const NAME = PREFIX + '20261219-portfolio-inbox-v1';
const BASE = new URL(self.registration.scope);
const MAX = 90;
const allowed = (url) => {
  if (url.origin !== BASE.origin || !url.pathname.startsWith(BASE.pathname) || url.search) return false;
  const relative = url.pathname.slice(BASE.pathname.length);
  if (relative.startsWith("assets/demo-profile/")) return false;
  return /^(?:assets\/[^?]+\.(?:svg|png|webp|jpe?g|ico|woff2?)|(?:media\/)?[\w.-]+-[A-Z0-9]{8}\.(?:js|css|woff2?|svg|png|webp))$/i.test(relative);
};
const immutable = (url) => /-[A-Z0-9]{8}\.(?:js|css|woff2?|svg|png|webp)$/i.test(url.pathname);
async function store(cache, request, response) {
  if (!response.ok || response.type === 'opaque' || response.headers.get('content-type')?.includes('text/html')) return;
  try {
    await cache.put(request, response.clone());
    const keys = await cache.keys();
    for (const key of keys.slice(0, Math.max(0, keys.length - MAX))) await cache.delete(key);
  } catch { /* storage unavailable: network still works */ }
}
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', event => event.waitUntil((async () => {
  for (const key of await caches.keys()) if (key.startsWith(PREFIX) && key !== NAME) await caches.delete(key);
  await self.clients.claim();
})()));
self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || request.mode === 'navigate' || !allowed(url)) return;
  event.respondWith((async () => {
    let cache;
    try { cache = await caches.open(NAME); } catch { return fetch(request); }
    if (immutable(url)) {
      const cached = await cache.match(request);
      if (cached) return cached;
    }
    try {
      const response = await fetch(request);
      await store(cache, request, response);
      return response;
    } catch (error) {
      const cached = await cache.match(request);
      if (cached) return cached;
      throw error;
    }
  })());
});
self.addEventListener('message', event => {
  if (event.data?.type !== 'WARM_PUBLIC_ASSETS' || !Array.isArray(event.data.urls)) return;
  event.waitUntil((async () => {
    const cache = await caches.open(NAME);
    const urls = [...new Set(event.data.urls)].slice(0, 50);
    await Promise.allSettled(urls.map(async value => {
      if (typeof value !== 'string') return;
      const url = new URL(value, BASE);
      if (!allowed(url)) return;
      if (await cache.match(url.href)) return;
      const response = await fetch(url.href, { credentials: 'omit' });
      await store(cache, url.href, response);
    }));
  })());
});

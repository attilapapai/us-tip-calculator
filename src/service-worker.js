const scope = self.registration.scope;
const prefix = 'tip-calculator:' + scope + ':';
const cacheName = prefix + '__VERSION__';
const assets = new Set(__ASSETS__.map(file => new URL(file, scope).href));
const index = new URL('index.html', scope).href;

self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheName).then(cache =>
    cache.addAll([...assets].map(url => new Request(url, { cache: 'reload' }))),
  ));
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter(name => name.startsWith(prefix) && name !== cacheName)
      .map(name => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET') return;

  const isHome = request.mode === 'navigate' &&
    (url.origin + url.pathname === scope || url.origin + url.pathname === index);
  if (!isHome && !assets.has(url.href)) return;

  event.respondWith((async () => {
    const cache = await caches.open(cacheName);
    return (await cache.match(isHome ? index : url.href, { ignoreVary: true })) ?? fetch(request);
  })());
});

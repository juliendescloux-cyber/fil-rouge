// Service worker : hors-ligne et mises à jour OTA. La version est injectée au déploiement.
const VERSION = '__VERSION__';
const DEV = VERSION.startsWith('__');
const SHELL = 'fil-rouge-shell-' + VERSION;
const FONTS = 'fil-rouge-fonts';
const FILES = [
  './', 'index.html', 'manifest.webmanifest', 'css/app.css',
  'js/boot.js', 'js/app.js', 'js/store.js', 'js/theme.js', 'js/ui.js', 'js/views.js', 'js/editor.js', 'js/pwa.js', 'js/version.js',
  'icons/icon.svg', 'icons/icon-192.png', 'icons/apple-touch-icon.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(SHELL);
    // « reload » contourne le cache HTTP : la nouvelle version est complète et cohérente.
    await cache.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })));
    await (await caches.open('fil-rouge-data')).add(new Request('data/catalogue.json', { cache: 'reload' })).catch(() => {});
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k.startsWith('fil-rouge-shell-') && k !== SHELL).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('message', (event) => {
  if (event.data === 'SKIP_WAITING') self.skipWaiting();
});

async function networkFirst(request, cacheName) {
  const cache = await caches.open(cacheName);
  try {
    const response = await fetch(request);
    if (response.ok) await cache.put(request.url.split('?')[0], response.clone());
    return response;
  } catch (error) {
    const hit = await cache.match(request, { ignoreSearch: true });
    if (hit) return hit;
    throw error;
  }
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);

  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    event.respondWith((async () => {
      const cache = await caches.open(FONTS);
      const hit = await cache.match(request);
      if (hit) return hit;
      const response = await fetch(request);
      if (response.ok || response.type === 'opaque') cache.put(request, response.clone());
      return response;
    })());
    return;
  }
  if (url.origin !== self.location.origin) return;
  if (url.pathname.endsWith('/data/catalogue.json')) {
    event.respondWith(networkFirst(request, 'fil-rouge-data'));
    return;
  }
  if (DEV) {
    event.respondWith(networkFirst(request, SHELL));
    return;
  }
  event.respondWith((async () => {
    const cache = await caches.open(SHELL);
    const hit = await cache.match(request.mode === 'navigate' ? 'index.html' : request, { ignoreSearch: true });
    return hit || fetch(request);
  })());
});

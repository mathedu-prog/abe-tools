/* 離線快取。發佈新版時請更新 V。 */
const V = 'shanhai16-1.0.0-00ed2f6d';
const FILES = ['./', 'index.html', 'css/app.css', 'js/engine.js', 'js/ai.js', 'js/data.js', 'js/art.js', 'js/audio.js', 'js/fx.js', 'js/ui.js', 'fonts/wenkai-bold.woff2', 'fonts/wenkai-regular.woff2', 'fonts/OFL.txt', 'icons/icon-192.png', 'icons/icon-512.png', 'manifest.webmanifest'];
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(FILES.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('shanhai16-') && x !== V).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => { if (e.request.method === 'GET' && new URL(e.request.url).origin === location.origin) e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(r => r || fetch(e.request))); });

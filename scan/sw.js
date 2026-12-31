/* 選用的離線快取。與 index.html 放在同一個 HTTPS 目錄即自動啟用；缺少此檔不影響 App 運作。 */
const V = 'scan-e4a75a45';
const CDN = /^https:\/\/(cdn\.jsdelivr\.net|cdnjs\.cloudflare\.com|unpkg\.com)\//;
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(['./', './manifest.json', './icon-192.png', './icon-512.png'].map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n !== V && n.startsWith('scan-')).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET') return;
  const save = async res => { if (res.ok) { const copy = res.clone(); e.waitUntil(caches.open(V).then(c => c.put(r, copy)).catch(() => {})); } return res; };
  // 頁面：網路優先，離線時使用快取，確保更新能即時生效
  if (r.mode === 'navigate') e.respondWith(fetch(r).then(save).catch(async () => (await caches.match(r)) || (await caches.match('./')) || Response.error()));
  // 固定版本的 CDN 函式庫與語言包：快取優先
  else if (CDN.test(r.url)) e.respondWith(caches.match(r).then(m => m || fetch(r).then(save)));
});

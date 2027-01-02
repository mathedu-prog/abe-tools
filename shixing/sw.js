/* 蝕星突擊 — Service Worker
   同一版的檔案必須一起用（圖集和程式互相對應），所以先回快取，新版整套下載完才換。
   配樂檔案較大，第一次播放時才存。VERSION 和 CORE 由 tools/sync-shixing.js 填寫。 */
const VERSION = "bb577396db";
const CORE = ["./","./atlas.js","./maps.js","./sounds.js","./render.js","./audio.js","./game.js","./atlas0.webp","./atlas1.webp","./noise.webp","./logo.webp","./t1a.webp","./t1b.webp","./b1.webp","./t2a.webp","./t2b.webp","./b2.webp","./t4a.webp","./t4b.webp","./b4.webp","./t5a.webp","./t5b.webp","./b5.webp","./t6a.webp","./t6b.webp","./b6.webp","./t3a.webp","./sfx.mp3","./manifest.json","./icon-192.png","./icon-512.png","./apple-touch-icon.png","./oxanium-700.woff2"];
const PREFIX = "shixing-v", CACHE = PREFIX + VERSION;
const SCOPE = new URL("./", self.location).href;

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(CORE.map((u) => new Request(u, { cache: "reload" })))));
});
/* 只清自己的舊快取：同網域還有其他工具 */
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys()
    .then((ks) => Promise.all(ks.filter((k) => k.startsWith(PREFIX) && k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener("message", (e) => { if (e.data === "SKIP_WAITING") self.skipWaiting(); });
self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET" || !req.url.startsWith(SCOPE)) return;
  let key = req.url.split(/[?#]/)[0];
  if (key === SCOPE + "index.html") key = SCOPE;
  e.respondWith(caches.open(CACHE).then(async (c) => {
    const hit = await c.match(key);
    if (hit) return hit;
    const res = await fetch(req);
    if (res.status === 200 && !res.redirected) { const copy = res.clone(); e.waitUntil(c.put(key, copy).catch(() => {})); }
    return res;
  }));
});

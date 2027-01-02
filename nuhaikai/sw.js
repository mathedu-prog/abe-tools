/* 怒海戰鷹・改 — Service Worker（由 tools/sync-arcade.js 產生）
   同一版的檔案必須一起用，所以先回快取，新版整套下載完才換。配樂檔案較大，第一次播放時才存。 */
const VERSION = "770ac241c1";
const CORE = ["./","./sounds.js","./audio.js","./atlas.js","./render.js","./game.js","./atlas0.webp","./atlas1.webp","./atlas2.webp","./atlas3.webp","./atlas4.webp","./water.webp","./noise.webp","./logo.webp","./sel_pl.webp","./sel_p51.webp","./sel_p47.webp","./sel_p38.webp","./sel_zero.webp","./sel_shiden.webp","./sel_kpl.webp","./sel_kp51.webp","./sel_kp47.webp","./sel_kp38.webp","./sel_kzero.webp","./sel_kshiden.webp","./sfx.mp3","./manifest.json","./icon-192.png","./icon-512.png","./apple-touch-icon.png","./chakra-petch-700.woff2"];
const PREFIX = "nuhaikai-v", CACHE = PREFIX + VERSION;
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

/* 星艦曙光號 — Service Worker（由 tools/sync-shuguang.js 產生）
   先回快取，新版整套下載完才換。 */
const VERSION = "0a358813fb";
const CORE = ["./","./game.js","./table.js","./z1_base.webp","./z1_lit.webp","./z1_atlas.webp","./z1_height.png","./z2_base.webp","./z2_lit.webp","./z2_atlas.webp","./z2_height.png","./sky.webp","./manifest.json","./icon-192.png","./icon-512.png","./apple-touch-icon.png","./saira-stencil-one.woff2"];
const PREFIX = "shuguang-v", CACHE = PREFIX + VERSION;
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

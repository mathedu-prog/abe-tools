/* 天刃 SKYBLADE — Service Worker：整個遊戲預先存好，離線可玩。
   網路優先，離線或 4 秒沒回應就用存好的版本；更新遊戲時把 VERSION 加 1。 */
const VERSION = 1;
const PREFIX = "skyblade-v", CACHE = PREFIX + VERSION;
const SCOPE = new URL("./", self.location).href;
const CORE = ["./", "./manifest.json", "./icon-192.png", "./icon-512.png", "./apple-touch-icon.png"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE)
    .then((c) => c.addAll(CORE.map((u) => new Request(u, { cache: "reload" }))))
    .then(() => self.skipWaiting()));   // 只換快取，不會重新載入，遊戲進行中也不受影響
});
/* 只清自己的舊快取：同網域還有其他工具 */
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys()
    .then((ks) => Promise.all(ks.filter((k) => k.startsWith(PREFIX) && k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET" || !req.url.startsWith(SCOPE)) return;
  let key = req.url.split(/[?#]/)[0];
  if (key === SCOPE + "index.html") key = SCOPE;
  const hit = () => caches.open(CACHE).then((c) => c.match(key));
  const net = fetch(req).then((res) => {
    if (res.ok && !res.redirected) { const copy = res.clone(); e.waitUntil(caches.open(CACHE).then((c) => c.put(key, copy)).catch(() => {})); }
    return res;
  });
  net.catch(() => {});
  const slow = new Promise((ok) => setTimeout(ok, 4000));
  e.respondWith(Promise.race([net, slow]).then((r) => r || hit().then((h) => h || net), () => hit().then((h) => h || Response.error())));
});

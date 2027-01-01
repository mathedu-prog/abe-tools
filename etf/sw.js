/* ETF 配息月曆的離線快取。只清自己 etf- 開頭的快取，版本由 tools/sync-etf.js 產生 */
const V = "etf-6e8d512e";
const CORE = ["./", "./data.js", "./manifest.json", "./icon-192.png", "./icon-512.png"];
self.addEventListener("install", (e) => e.waitUntil(caches.open(V).then((c) => c.addAll(CORE.map((u) => new Request(u, { cache: "reload" })))).then(() => self.skipWaiting())));
self.addEventListener("activate", (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((n) => n.startsWith("etf-") && n !== V).map((n) => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener("fetch", (e) => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== "GET") return;
  /* APK 不進快取 */
  if (!r.url.startsWith(self.registration.scope) || u.pathname.endsWith(".apk")) return;
  const hit = () => caches.open(V).then(async (c) => (await c.match(r, { ignoreSearch: true })) || (r.mode === "navigate" ? c.match("./") : undefined));
  const save = (res) => { if (res.status >= 500) throw new Error("server"); if (res.ok) { const copy = res.clone(); e.waitUntil(caches.open(V).then((c) => c.put(r, copy)).catch(() => {})); } return res; };
  /* 頁面與配息資料：網路優先，離線才用快取，確保金額是最新的 */
  /* 網路太慢時，4 秒後先用快取，背景仍會更新 */
  const net = fetch(r).then(save), slow = new Promise((ok) => setTimeout(async () => { const m = await hit(); if (m) ok(m); }, 4000));
  e.waitUntil(net.catch(() => {}));
  e.respondWith(Promise.race([net, slow]).catch(async () => (await hit()) || Response.error()));
});

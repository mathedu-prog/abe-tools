/* ETF 配息月曆的離線快取。只清自己 etf- 開頭的快取，版本由 tools/sync-etf.js 產生 */
const V = "etf-c1d7ec81";
const CORE = ["./", "./data.js", "./manifest.json", "./icon-192.png", "./icon-512.png"];
self.addEventListener("install", (e) => e.waitUntil(caches.open(V).then((c) => c.addAll(CORE.map((u) => new Request(u, { cache: "reload" })))).then(() => self.skipWaiting())));
self.addEventListener("activate", (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((n) => n.startsWith("etf-") && n !== V).map((n) => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener("fetch", (e) => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== "GET") return;
  const font = /^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname), own = r.url.startsWith(self.registration.scope);
  if (!font && !own) return;
  const hit = () => caches.open(V).then(async (c) => (await c.match(r, { ignoreSearch: own })) || (r.mode === "navigate" ? c.match("./") : undefined));
  const save = (res) => { if (res.ok) { const copy = res.clone(); e.waitUntil(caches.open(V).then((c) => c.put(r, copy)).catch(() => {})); } return res; };
  /* 字型：快取優先。頁面與配息資料：網路優先，離線才用快取，確保金額是最新的 */
  if (font) return e.respondWith(hit().then((m) => m || fetch(r).then(save)));
  e.respondWith(fetch(r).then(save).catch(async () => (await hit()) || Response.error()));
});

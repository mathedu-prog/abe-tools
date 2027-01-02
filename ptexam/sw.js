/* 由 tools/sync-ptexam.js 產生，請勿直接修改。
   題目與解析先存好，附圖看過才存；同網域還有其他工具，只能清自己前綴的快取。 */
const V = "ptexam-486179a3", PREFIX = "ptexam-", SCOPE = new URL("./", self.location).href;
const CORE = [
  "./",
  "./app.js?v=486179a3",
  "./manifest.json",
  "./icon-192.png",
  "./icon-512.png",
  "./data/B.json",
  "./data/C.json",
  "./data/G.json",
  "./data/N.json",
  "./data/O.json",
  "./data/T.json",
  "./data/exp115.json",
  "./data/mock1.json"
];
self.addEventListener("install", (e) => e.waitUntil(caches.open(V).then((c) => c.addAll(CORE.map((u) => new Request(u, { cache: "reload" })))).then(() => self.skipWaiting())));
self.addEventListener("activate", (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((n) => n.startsWith(PREFIX) && n !== V).map((n) => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener("fetch", (e) => {
  const r = e.request; if (r.method !== "GET" || !r.url.startsWith(SCOPE) || r.url.endsWith(".apk")) return;
  const save = (res) => { if (res.ok) { const c = res.clone(); e.waitUntil(caches.open(V).then((x) => x.put(r, c)).catch(() => {})); } return res; };
  const mine = (k) => caches.open(V).then((c) => c.match(k));
  if (r.mode === "navigate") e.respondWith(fetch(r).then(save).catch(async () => (await mine(r)) || (await mine("./")) || Response.error()));
  else e.respondWith(mine(r).then((m) => m || fetch(r).then(save)));
});

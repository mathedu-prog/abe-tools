/* ═══════════════════════════════════════════════════════════
   阿伯 ê 家私 — Service Worker
   策略：
   ─ 頁面導覽：網路優先，離線退回快取
   ─ 靜態資源：先回快取，背景更新（stale-while-revalidate）
   ─ 每次更新請遞增 VERSION，已安裝的使用者才會收到更新提示
   ═══════════════════════════════════════════════════════════ */
const VERSION = "abe-v1.2.2";
const CACHE = "abe-jiasu-" + VERSION;

/* 預先快取的核心檔案（相對路徑，部署在子目錄也能運作） */
const CORE = [
  "./",
  "./index.html",
  "./install.html",
  "./manifest.json",
  "./icon-192.png",
  "./icon-512.png",
  "./icon-maskable-512.png",
  "./apple-touch-icon.png",
  "./qr-install.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((c) => c.addAll(CORE))
      .catch((e) => console.error("[sw] 預先快取失敗", e))
  );
  /* 不自動 skipWaiting：等使用者在畫面上按「立即更新」 */
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith("abe-jiasu-") && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

/* 畫面按下「立即更新」後送來的訊息 */
self.addEventListener("message", (event) => {
  if (event.data === "SKIP_WAITING") self.skipWaiting();
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;   // 外部網站不攔截

  /* 頁面導覽：網路優先 → 失敗退回快取 */
  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
          return res;
        })
        .catch(() => caches.match(req).then((r) => r || caches.match("./index.html")))
    );
    return;
  }

  /* 靜態資源：先回快取，背景更新 */
  event.respondWith(
    caches.match(req).then((cached) => {
      const net = fetch(req)
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
          }
          return res;
        })
        .catch(() => cached);
      return cached || net;
    })
  );
});

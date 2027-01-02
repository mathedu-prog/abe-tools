/* ═══════════════════════════════════════════════════════════
   阿伯 ê 家私 — Service Worker
   策略：
   ─ 頁面導覽：網路優先，離線或 4 秒沒回應就退回快取
   ─ 靜態資源：先回快取，背景更新（stale-while-revalidate）
   ─ 自我修復：同網域的其他工具可能清掉這裡的快取，發現缺檔就補回來
   ─ 每次更新請遞增 VERSION，已安裝的使用者才會收到更新提示
   ═══════════════════════════════════════════════════════════ */
const VERSION = "abe-v1.17.1";
const PREFIX = "abe-jiasu-";
const CACHE = PREFIX + VERSION;
const SCOPE = new URL("./", self.location).href;
const NAV_TIMEOUT = 4000;

/* 預先快取的核心檔案（相對路徑，部署在子目錄也能運作） */
const CORE = [
  "./",
  "./index.html",
  "./install.html",
  "./privacy.html",
  "./isles.html",
  "./manifest.json",
  "./icon-192.png",
  "./icon-512.png",
  "./icon-maskable-512.png",
  "./apple-touch-icon.png",
  "./qr-install.png"
];

/* 略過瀏覽器的 HTTP 快取，確保拿到剛發佈的檔案 */
const fresh = (u) => new Request(u, { cache: "reload" });

/* 任何一個檔案抓失敗就讓安裝失敗，瀏覽器下次會重試；不留下缺檔的半套快取 */
self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(CORE.map(fresh))));
  /* 不自動 skipWaiting：等使用者在畫面上按「立即更新」 */
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith(PREFIX) && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

/* 補回缺少的核心檔案；離線時抓不到就算了，下次再補 */
async function heal() {
  try {
    const c = await caches.open(CACHE);
    const have = new Set((await c.keys()).map((r) => r.url));
    const miss = CORE.filter((u) => !have.has(new URL(u, SCOPE).href));
    await Promise.all(miss.map((u) => c.add(fresh(u))));
  } catch (e) { /* 離線 */ }
}

/* 畫面送來的訊息：立即更新／檢查離線檔案 */
self.addEventListener("message", (event) => {
  if (event.data === "SKIP_WAITING") self.skipWaiting();
  if (event.data === "HEAL") event.waitUntil(heal());
});

/* 只存成功且未轉址的回應；去掉 ?參數，避免同一頁存很多份 */
async function save(url, res) {
  if (!res.ok || res.redirected) return;
  const copy = res.clone();
  try { await (await caches.open(CACHE)).put(url, copy); } catch (e) { /* 空間不足 */ }
}

async function navigate(event, key) {
  const net = fetch(event.request).then((res) => { event.waitUntil(save(key, res).then(heal)); return res; });
  const cached = async () => {
    const c = await caches.open(CACHE);
    return (await c.match(key)) || (await c.match("./index.html"));
  };
  const slow = new Promise((ok) => setTimeout(ok, NAV_TIMEOUT));
  try {
    const first = await Promise.race([net, slow]);
    if (first) return first;
  } catch (e) { return (await cached()) || Response.error(); }
  /* 網路太慢：有快取先用，沒有就繼續等網路 */
  net.catch(() => {});
  return (await cached()) || net;
}

async function asset(event, key) {
  const hit = await (await caches.open(CACHE)).match(key);
  const net = fetch(event.request).then((res) => { event.waitUntil(save(key, res)); return res; });
  if (!hit) return net;
  event.waitUntil(net.catch(() => {}));
  return hit;
}

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET" || !req.url.startsWith(SCOPE)) return;   // 只管陳列處自己的檔案
  const key = req.url.split(/[?#]/)[0];
  event.respondWith(req.mode === "navigate" ? navigate(event, key) : asset(event, key));
});

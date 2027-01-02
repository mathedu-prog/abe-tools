#!/usr/bin/env node
/* 更新物理治療師國考題庫：
     node tools/sync-ptexam.js <App 專案的 assets/www 資料夾>
   ptexam/index.html、app.js、data/ 和 sw.js 是產生的，不要直接改。
   離線快取的版本由檔案內容算出，內容有變就會自動更新。 */
"use strict";
const fs = require("fs"), path = require("path"), crypto = require("crypto");
const src = process.argv[2], out = path.join(__dirname, "../ptexam");
const die = (m) => { console.error(m); process.exit(1); };
if (!src || !fs.existsSync(path.join(src, "app.js"))) die("用法：node tools/sync-ptexam.js <assets/www 資料夾>");
const edit = (s, pairs) => pairs.reduce((t, [find, text]) => {
  if (t.split(find).length !== 2) die("原始檔結構已改變，找不到唯一的：" + find.slice(0, 70));
  return t.replace(find, () => text);
}, s);
const NAME = "物理治療師國考題庫", BASE = "https://mathedu-prog.github.io/abe-tools/ptexam/";
const DESC = "民國 108 至 115 年物理治療師國考 7,680 題，可刷題、計時模擬考、機考模式與錯題複習。紀錄只存在你的裝置。";

/* 題庫檢查：格式不對就停止，不覆蓋舊檔 */
const names = fs.readdirSync(path.join(src, "data")).filter((f) => f.endsWith(".json")).sort();
const data = Object.fromEntries(names.map((f) => [f, fs.readFileSync(path.join(src, "data", f), "utf8")]));
for (const k of "BGTNOC") {
  const q = JSON.parse(data[k + ".json"] || die("缺少 " + k + ".json"));
  if (new Set(q.map((x) => x.i)).size !== q.length || q.some((x) => !/^[ABCD]{1,4}$/.test(x.a) || x.o.length !== 4 || !x.q)) die(k + ".json 資料格式有錯");
}
for (const f of names) JSON.parse(data[f]);

let app = edit(fs.readFileSync(path.join(src, "app.js"), "utf8"), [
  ["作答紀錄只存在這支手機，移除 App 就會消失。換手機或重裝前請先匯出。", "作答紀錄只存在這個瀏覽器，不會上傳。清除瀏覽器資料會一起刪掉，請定期匯出備份。"],
  ["else ask('無法匯出','請在 App 裡使用這個功能。',[['知道了']])", "else{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([t],{type:'application/json'}));a.download=n;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),6e4)}"],
  ["之後可在新手機匯入", "之後可在其他裝置匯入"],
  ["手機上較新的紀錄會保留", "這台裝置上較新的紀錄會保留"]
]);
let html = edit(fs.readFileSync(path.join(src, "index.html"), "utf8"), [
  [`<title>${NAME}</title>`, `<title>${NAME}｜歷屆試題與模擬考</title>
<!-- 由 tools/sync-ptexam.js 產生，請勿直接修改 -->
<meta name="description" content="${DESC}">
<link rel="canonical" href="${BASE}">
<link rel="manifest" href="./manifest.json">
<link rel="icon" type="image/png" href="./icon-192.png">
<link rel="apple-touch-icon" href="./apple-touch-icon.png">
<meta property="og:type" content="website">
<meta property="og:locale" content="zh_TW">
<meta property="og:title" content="${NAME}">
<meta property="og:description" content="${DESC}">
<meta property="og:url" content="${BASE}">
<meta property="og:image" content="${BASE}og.png">
<meta name="twitter:card" content="summary_large_image">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="PT 國考題庫">
<meta name="theme-color" content="#f3d3b5" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#432a1e" media="(prefers-color-scheme: dark)">`],
  ['<p class="m" id="sync"', `<p class="m" style="margin-top:10px">這是個人製作的練習工具，不是考選部的網站。</p>
   <p class="row" style="margin-top:6px;gap:4px 20px"><a href="../" style="min-height:44px;display:inline-flex;align-items:center">回陳列處</a><a href="./app.html" style="min-height:44px;display:inline-flex;align-items:center">下載 Android App</a><a href="./privacy.html" style="min-height:44px;display:inline-flex;align-items:center">隱私權說明</a><a href="https://github.com/mathedu-prog/abe-tools/issues" target="_blank" rel="noopener" style="min-height:44px;display:inline-flex;align-items:center">回報錯題</a></p>
   <p class="m" id="sync"`]
]);
if (/claude\.ai|fonts\.googleapis/.test(html)) die("index.html 含有不該公開的外部連結");

const h = crypto.createHash("sha256").update(app).update(html);
for (const f of names) h.update(data[f]);
for (const f of ["manifest.json", "icon-192.png", "icon-512.png"]) h.update(fs.readFileSync(path.join(out, f)));
const ver = "ptexam-" + h.digest("hex").slice(0, 8);
html = edit(html, [['<script src="app.js"></script>', `<script src="app.js?v=${ver.slice(7)}"></script>
<script>if("serviceWorker" in navigator&&isSecureContext)addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}))</script>`]]);
const core = ["./", "./app.js?v=" + ver.slice(7), "./manifest.json", "./icon-192.png", "./icon-512.png", ...names.filter((f) => !f.startsWith("fig")).map((f) => "./data/" + f)];
const sw = `/* 由 tools/sync-ptexam.js 產生，請勿直接修改。
   題目與解析先存好，附圖看過才存；同網域還有其他工具，只能清自己前綴的快取。 */
const V = "${ver}", PREFIX = "ptexam-", SCOPE = new URL("./", self.location).href;
const CORE = ${JSON.stringify(core, null, 2)};
self.addEventListener("install", (e) => e.waitUntil(caches.open(V).then((c) => c.addAll(CORE.map((u) => new Request(u, { cache: "reload" })))).then(() => self.skipWaiting())));
self.addEventListener("activate", (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((n) => n.startsWith(PREFIX) && n !== V).map((n) => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener("fetch", (e) => {
  const r = e.request; if (r.method !== "GET" || !r.url.startsWith(SCOPE) || r.url.endsWith(".apk")) return;
  const save = (res) => { if (res.ok) { const c = res.clone(); e.waitUntil(caches.open(V).then((x) => x.put(r, c)).catch(() => {})); } return res; };
  const mine = (k) => caches.open(V).then((c) => c.match(k));
  if (r.mode === "navigate") e.respondWith(fetch(r).then(save).catch(async () => (await mine(r)) || (await mine("./")) || Response.error()));
  else e.respondWith(mine(r).then((m) => m || fetch(r).then(save)));
});
`;
try { new Function(app); new Function(sw); } catch (e) { die("產生的程式語法錯誤：" + e.message); }
fs.rmSync(path.join(out, "data"), { recursive: true, force: true });
fs.mkdirSync(path.join(out, "data"), { recursive: true });
for (const f of names) fs.writeFileSync(path.join(out, "data", f), data[f]);
fs.writeFileSync(path.join(out, "app.js"), app);
fs.writeFileSync(path.join(out, "index.html"), html);
fs.writeFileSync(path.join(out, "sw.js"), sw);
console.log(`✓ 已更新 ptexam/（${ver}，${names.length} 個資料檔）`);

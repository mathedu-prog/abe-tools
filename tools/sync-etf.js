#!/usr/bin/env node
/* 由「ETF 配息月曆」的完成版產生公開頁：node tools/sync-etf.js <含 index.html 與 data.js 的資料夾>
   只更新配息資料時，資料夾裡只放 data.js 也可以。離線快取版本會依內容自動更新。 */
"use strict";
const fs = require("fs"), path = require("path"), crypto = require("crypto");
const src = process.argv[2], out = path.join(__dirname, "..", "etf"), URL_ = "https://mathedu-prog.github.io/abe-tools/etf/";
if (!src) { console.error("用法：node tools/sync-etf.js <資料夾>"); process.exit(1); }

/* 1. 資料檔：先檢查格式，有錯就不更新 */
const data = fs.readFileSync(path.join(src, "data.js"), "utf8"), win = {};
new Function("window", data)(win);
const D = win.ETF_DATA, codes = new Set(D.list.split("\n").map((l) => l.split("|")[0])), seen = new Set(), errs = [];
for (const l of D.recs.split("\n")) {
  const [c, ex, pay, amt, e] = l.split(" "), k = c + (ex || "").slice(0, 7);
  if (!codes.has(c)) errs.push(`清單沒有 ${c}`);
  if (!/^\d{4}-\d\d-\d\d$/.test(ex) || !/^\d{4}-\d\d-\d\d$/.test(pay) || pay < ex || !(+amt > 0) || (e && e !== "e")) errs.push(`格式錯誤：${l}`);
  if (seen.has(k)) errs.push(`重複：${l}`); seen.add(k);
}
for (const l of D.px.split("\n")) { const [c, p] = l.split(" "); if (!codes.has(c) || !(+p > 0)) errs.push(`股價錯誤：${l}`); }
for (const l of (D.vol || "").split("\n").filter(Boolean)) { const [c, v] = l.split(" "); if (!codes.has(c) || !/^\d+$/.test(v)) errs.push(`成交量錯誤：${l}`); }
if (errs.length) { console.error(errs.join("\n")); process.exit(1); }
fs.writeFileSync(path.join(out, "data.js"), data);

/* 2. 頁面：補上安裝、分享與回陳列處 */
const page = path.join(src, "index.html");
if (fs.existsSync(page)) {
  const desc = "台股 ETF 的最後買進日、除息日、入帳日與年化殖利率，填入持股就能看每月會領多少。持股只存在你的瀏覽器。";
  let h = fs.readFileSync(page, "utf8");
  const put = (a, b) => { if (h.split(a).length !== 2) throw new Error("找不到或重複：" + a.slice(0, 50)); h = h.replace(a, () => b); };
  h = h.replace(/<meta name="claude:search"[^>]*>\n?/, "");
  put("<title>ETF 配息月曆</title>", `<title>ETF 配息月曆｜台股除息日與現金流</title>
<!-- 由 tools/sync-etf.js 產生，請勿直接修改 -->
<meta name="description" content="${desc}">
<link rel="canonical" href="${URL_}">
<link rel="manifest" href="./manifest.json">
<link rel="icon" type="image/png" href="./icon-192.png">
<link rel="apple-touch-icon" href="./apple-touch-icon.png">
<meta property="og:type" content="website">
<meta property="og:title" content="ETF 配息月曆">
<meta property="og:description" content="${desc}">
<meta property="og:url" content="${URL_}">
<meta property="og:image" content="${URL_}og.png">
<meta name="twitter:card" content="summary_large_image">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="ETF 配息">
<meta name="theme-color" content="#c4122f">
<meta name="format-detection" content="telephone=no">`);
  put("<details><summary>計算設定", '<div style="display:flex;flex-wrap:wrap;column-gap:20px"><a class="web" href="../" style="display:inline-flex;align-items:center;min-height:44px;font-weight:700">‹ 回陳列處</a><a class="web" id="getApp" href="./app.html" style="display:inline-flex;align-items:center;min-height:44px;font-weight:700">下載 Android App</a><script>if(window.EtfApp)document.querySelectorAll(".web").forEach(function(a){a.remove()})</script><a href="./privacy.html" style="display:inline-flex;align-items:center;min-height:44px;font-weight:700">隱私權政策</a></div><p class="mut" style="margin-bottom:16px">持股、追蹤與設定只存在這台裝置，不會上傳。清除瀏覽器資料或解除安裝會一起刪掉，請定期備份。</p>\n<details><summary>計算設定');
  put("</body></html>", '<script>if("serviceWorker"in navigator&&location.protocol==="https:")navigator.serviceWorker.register("./sw.js").catch(()=>{})</script>\n</body></html>');
  fs.writeFileSync(path.join(out, "index.html"), h);
}

/* 3. 離線快取版本 */
const hash = crypto.createHash("sha256");
for (const f of ["index.html", "data.js", "manifest.json"]) hash.update(fs.readFileSync(path.join(out, f)));
const sw = path.join(out, "sw.js"), v = "etf-" + hash.digest("hex").slice(0, 8);
fs.writeFileSync(sw, fs.readFileSync(sw, "utf8").replace(/const V = "[^"]+"/, `const V = "${v}"`));
console.log(`✓ 已更新 etf/，資料日期 ${D.asOf}，股價 ${D.pxDate}，快取 ${v}`);

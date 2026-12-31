#!/usr/bin/env node
/* 把山海十六的網頁版放進 shanhai16/：
     node tools/sync-shanhai16.js ../app
   遊戲原始碼在另一個私人 repo，請在那裡修改，不要直接改 shanhai16/ 裡的檔案。
   這支腳本複製 www/，並補上陳列處需要的部分：分享預覽、安裝識別碼、回陳列處連結。
   離線快取的版本由檔案內容算出，內容有變就會自動更新，不必手動升版。 */
"use strict";
const fs = require("fs"), path = require("path"), crypto = require("crypto");
const app = process.argv[2];
if (!app || !fs.existsSync(path.join(app, "www/index.html"))) { console.error("用法：node tools/sync-shanhai16.js <山海十六 repo 的資料夾>"); process.exit(1); }
const out = path.join(__dirname, "../shanhai16");
fs.rmSync(out, { recursive: true, force: true });
fs.cpSync(path.join(app, "www"), out, { recursive: true });
fs.copyFileSync(path.join(app, "store/feature-1024x500.png"), path.join(out, "og.png"));

const edit = (f, pairs) => {
  const p = path.join(out, f); let s = fs.readFileSync(p, "utf8");
  for (const [find, text] of pairs) {
    if (s.split(find).length !== 2) { console.error(`${f} 結構已改變，找不到唯一的：${find}`); process.exit(1); }
    s = s.replace(find, () => text);
  }
  fs.writeFileSync(p, s);
};
const BASE = "https://mathedu-prog.github.io/abe-tools/shanhai16/";
const DESC = "台灣十六張麻將，與十二位臺灣原生動物化身的燈靈同桌。離線可玩，無廣告、無內購。";

edit("index.html", [
  ["<title>山海十六</title>", `<title>山海十六</title>
<!-- 由 tools/sync-shanhai16.js 產生，請勿直接修改 -->
<link rel="canonical" href="${BASE}">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="山海十六">
<meta property="og:type" content="website">
<meta property="og:title" content="山海十六：台灣十六張麻將">
<meta property="og:description" content="${DESC}">
<meta property="og:url" content="${BASE}">
<meta property="og:image" content="${BASE}og.png">
<meta name="twitter:card" content="summary_large_image">`],
  ["</body>", `<!-- 陳列處附加：只在遊戲主選單顯示「回陳列處」 -->
<style>#abeBack{position:fixed;z-index:5;right:calc(14px + env(safe-area-inset-right));top:calc(14px + env(safe-area-inset-top));min-height:44px;padding:0 14px;display:inline-flex;align-items:center;border-radius:12px;background:#2c1230d9;color:#ffeccb;font:600 15px/1 "PingFang TC","Noto Sans TC","Microsoft JhengHei",system-ui,sans-serif;text-decoration:none}#abeBack[hidden]{display:none}#abeBack:focus-visible{outline:2px solid #ffd35c}</style>
<a id="abeBack" href="../" hidden>回陳列處</a>
<script>
(function(){
  var a = document.getElementById("abeBack"), v = document.getElementById("view"), m = document.getElementById("modal");
  function sync(){ a.hidden = !v.querySelector(".home") || !!m.innerHTML; }
  var o = new MutationObserver(sync); o.observe(v, {childList:true, subtree:true}); o.observe(m, {childList:true}); sync();
})();
</script>
</body>`]
]);
let html = fs.readFileSync(path.join(out, "index.html"), "utf8");
fs.writeFileSync(path.join(out, "index.html"), html.replace(/<meta name="claude:search"[^>]*>\n?/, ""));

/* 原本的 "./" 會被解析成網域根目錄，和其他工具混淆 */
edit("manifest.webmanifest", [['"id":"./"', '"id":"/abe-tools/shanhai16/"']]);

const h = crypto.createHash("sha256");
const walk = (d) => fs.readdirSync(d).sort().forEach((n) => { const p = path.join(d, n); fs.statSync(p).isDirectory() ? walk(p) : h.update(n).update(fs.readFileSync(p)); });
walk(out);
const sw = fs.readFileSync(path.join(out, "sw.js"), "utf8");
const ver = (sw.match(/const V = '(shanhai16-[^']+)'/) || [])[1];
if (!ver) { console.error("sw.js 找不到版本 V"); process.exit(1); }
edit("sw.js", [
  [`const V = '${ver}'`, `const V = '${ver}-${h.digest("hex").slice(0, 8)}'`],
  ["c.addAll(FILES)", "c.addAll(FILES.map(u => new Request(u, { cache: 'reload' })))"]
]);
console.log("✓ 已更新 shanhai16/");

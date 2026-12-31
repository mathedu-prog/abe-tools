#!/usr/bin/env node
/* 把掃描 App 放進 scan/，公開名稱是「阿伯掃描」：
     node tools/sync-scan.js ../microsoft-lens-app-v3
   原始碼在另一個私人 repo，請在那裡修改，不要直接改 scan/index.html 和 scan/sw.js。
   原名含有微軟的商標，公開版一律改名；改完若還找得到原名，腳本會停下來。
   離線快取的版本由檔案內容算出，內容有變就會自動更新。 */
"use strict";
const fs = require("fs"), path = require("path"), crypto = require("crypto");
const src = process.argv[2];
if (!src || !fs.existsSync(path.join(src, "index.html"))) { console.error("用法：node tools/sync-scan.js <掃描 App repo 的資料夾>"); process.exit(1); }
const out = path.join(__dirname, "../scan");
const NAME = "阿伯掃描", BASE = "https://mathedu-prog.github.io/abe-tools/scan/";
const DESC = "拍文件、白板或名片，自動拉正並轉成 PDF、Word、PowerPoint，支援中英文字辨識。影像只在你的裝置上處理。";
const die = (m) => { console.error(m); process.exit(1); };
const edit = (s, pairs) => pairs.reduce((t, [find, text]) => {
  if (t.split(find).length !== 2) die("原始檔結構已改變，找不到唯一的：" + find.slice(0, 70));
  return t.replace(find, () => text);
}, s);

let html = fs.readFileSync(path.join(src, "index.html"), "utf8")
  .replaceAll("Microsoft Lens 還原版", NAME).replaceAll("Lens 還原版", NAME).replaceAll("Lens Scanner", "Abe Scan");
html = edit(html, [
  [`<title>${NAME}</title>`, `<title>${NAME}｜文件掃描、文字辨識</title>
<!-- 由 tools/sync-scan.js 產生，請勿直接修改 -->
<link rel="canonical" href="${BASE}">
<link rel="manifest" href="./manifest.json">
<link rel="icon" type="image/png" href="./icon-192.png">
<link rel="apple-touch-icon" href="./apple-touch-icon.png">
<meta property="og:type" content="website">
<meta property="og:title" content="${NAME}">
<meta property="og:description" content="${DESC}">
<meta property="og:url" content="${BASE}">
<meta property="og:image" content="${BASE}og.png">
<meta name="twitter:card" content="summary_large_image">`],
  /* 已有正式的 manifest 與圖示檔，不再於執行時動態產生 */
  ["function setupPwa() {\n  try {", "function setupPwa() {\n  if (!document.querySelector('link[rel=manifest]')) try {"],
  /* 設定選單加上回陳列處 */
  [`<span class="t">加入主畫面</span><svg class="i"><use href="#i-right"/></svg></button>`, `<span class="t">加入主畫面</span><svg class="i"><use href="#i-right"/></svg></button>
   <a class="setRow" id="abeBack" href="../" style="color:inherit;text-decoration:none"><svg class="i" viewBox="0 0 24 24"><path d="m15 18-6-6 6-6"/></svg><span class="t">回陳列處</span><svg class="i"><use href="#i-right"/></svg></a>`]
]);
const left = html.match(/.{0,30}(Microsoft Lens|Lens 還原).{0,20}/);
if (left) die("還有原名沒改到：" + left[0]);

const hash = crypto.createHash("sha256").update(html);
for (const f of ["manifest.json", "icon-192.png", "icon-512.png"]) hash.update(fs.readFileSync(path.join(out, f)));   // 圖示換了也要更新快取
const ver = "scan-" + hash.digest("hex").slice(0, 8);
const sw = edit(fs.readFileSync(path.join(src, "sw.js"), "utf8"), [
  ["const V = 'lens-v1';", `const V = '${ver}';`],
  ["n.startsWith('lens-')", "n.startsWith('scan-')"],
  ["c.add('./')", "c.addAll(['./', './manifest.json', './icon-192.png', './icon-512.png'].map(u => new Request(u, { cache: 'reload' })))"]
]);
fs.mkdirSync(out, { recursive: true });
fs.writeFileSync(path.join(out, "index.html"), html);
fs.writeFileSync(path.join(out, "sw.js"), sw);
console.log(`✓ 已更新 scan/（${ver}）`);

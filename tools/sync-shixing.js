#!/usr/bin/env node
/* 把蝕星突擊的完成版放進 shixing/：
     node tools/sync-shixing.js <遊戲資料夾>
   遊戲原始碼在 Claude 的「蝕星突擊」頁面，請在那裡修改，不要直接改 shixing/ 裡的遊戲檔。
   這支腳本補上陳列處需要的部分：安裝資訊、分享預覽、離線、回陳列處連結，並更新離線快取版本。 */
"use strict";
const fs = require("fs"), path = require("path"), crypto = require("crypto");
const src = process.argv[2], out = path.join(__dirname, "../shixing");
if (!src) { console.error("用法：node tools/sync-shixing.js <遊戲資料夾>"); process.exit(1); }
const JS = ["atlas.js", "maps.js", "sounds.js", "render.js", "audio.js", "game.js"];
const ART = ["atlas0.webp", "atlas1.webp", "noise.webp", "logo.webp", ...[1, 2, 4, 5, 6].flatMap((k) => [`t${k}a.webp`, `t${k}b.webp`, `b${k}.webp`]), "t3a.webp"];
const SOUND = ["sfx.mp3", ...["title", "stage1", "stage2", "stage3", "stage4", "stage5", "stage6", "boss", "last", "clear", "over", "ending"].map((k) => `m_${k}.mp3`)];
const OWN = ["manifest.json", "icon-192.png", "icon-512.png", "apple-touch-icon.png", "oxanium-700.woff2"];
const die = (m) => { console.error("✗ " + m); process.exit(1); };
for (const f of ["index.html", ...JS, ...ART, ...SOUND]) if (!fs.existsSync(path.join(src, f))) die("缺少檔案：" + f);
const edit = (name, s, pairs) => { for (const [find, text] of pairs) { if (s.split(find).length !== 2) die(`${name} 結構已改變，找不到唯一的：${find.slice(0, 60)}`); s = s.replace(find, () => text); } return s; };
const BASE = "https://mathedu-prog.github.io/abe-tools/shixing/";
const DESC = "橫向捲軸太空射擊遊戲：六關戰役，可拆裝的護核、三段蓄力砲與三種晶體雷射，沿著巨艦一路打到蝕核。支援觸控、鍵盤與手把，可離線遊玩。";

let html = fs.readFileSync(path.join(src, "index.html"), "utf8").replace(/<meta name="claude:search"[^>]*>\n?/, "").replace(/<link rel="stylesheet" href="https:\/\/fonts[^>]*>\n?/, "");
html = edit("index.html", html, [
  ["<title>蝕星突擊</title>", `<title>蝕星突擊</title>
<!-- 由 tools/sync-shixing.js 產生，請勿直接修改。字型與音源授權見 CREDITS.txt -->
<meta name="description" content="${DESC}">
<link rel="canonical" href="${BASE}">
<link rel="manifest" href="./manifest.json">
<link rel="icon" type="image/png" href="./icon-192.png">
<link rel="apple-touch-icon" href="./apple-touch-icon.png">
<meta name="theme-color" content="#070b18">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="蝕星突擊">
<meta property="og:type" content="website">
<meta property="og:title" content="蝕星突擊">
<meta property="og:description" content="${DESC}">
<meta property="og:url" content="${BASE}">
<meta property="og:image" content="${BASE}og.png">
<meta name="twitter:card" content="summary_large_image">
<style>@font-face{font-family:"Oxanium";font-weight:700;font-display:swap;src:url(./oxanium-700.woff2) format("woff2")}</style>`],
  ["#ov .two{display:grid;grid-template-columns:1fr 1fr;gap:12px}", "#ov .two{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}#ov a.alt{display:grid;place-content:center;color:inherit;text-decoration:none}"],
  ["</body>", `<script>
/* 離線與更新：新版先在背景下載好，按下按鈕才換，遊戲進行中不受影響 */
(function(){
  if(!("serviceWorker" in navigator) || !(location.protocol==="https:" || location.hostname==="localhost" || location.hostname==="127.0.0.1")) return;
  var ov=document.getElementById("ov"), next=null;
  function offer(){
    var box=ov.classList.contains("title") && ov.querySelector(".mn");
    if(!next || !box || document.getElementById("upd")) return;
    var b=document.createElement("button"); b.id="upd"; b.className="alt"; b.textContent="有新版本，按這裡更新";
    b.onclick=function(){ b.textContent="更新中"; next.postMessage("SKIP_WAITING"); }; box.appendChild(b);
  }
  new MutationObserver(offer).observe(ov,{childList:true});
  var had=!!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener("controllerchange",function(){ if(had) location.reload(); had=true; });
  navigator.serviceWorker.register("./sw.js").then(function(r){
    function ready(w){ if(w && navigator.serviceWorker.controller){ next=w; offer(); } }
    ready(r.waiting);
    r.addEventListener("updatefound",function(){ var w=r.installing; w.addEventListener("statechange",function(){ if(w.state==="installed") ready(w); }); });
  }).catch(function(e){ console.error("SW 註冊失敗", e); });
})();
</script>
</body>`]]);
/* 測試用的接口不放上公開站 */
let game = fs.readFileSync(path.join(src, "game.js"), "utf8").replace(/\nif\(location\.hash=='#test'\)[^\n]*/, "");
game = game.split("window.__god||").join("").split("&&!window.__sim").join("").split("if(!window.__sim)").join("");
/* 標題畫面加上回陳列處 */
game = edit("game.js", game, [['<button class="alt" id="rk">排行榜</button>', '<button class="alt" id="rk">排行榜</button><a class="alt" href="../">回陳列處</a>']]);
if (/__dbg|__god|__sim/.test(game)) die("game.js 仍含測試接口");
try { new Function(game); } catch (e) { die("game.js 語法錯誤：" + e.message); }

fs.mkdirSync(out, { recursive: true });
fs.writeFileSync(path.join(out, "index.html"), html);
fs.writeFileSync(path.join(out, "game.js"), game);
for (const f of [...JS.filter((f) => f !== "game.js"), ...ART, ...SOUND]) fs.copyFileSync(path.join(src, f), path.join(out, f));

/* 內容有變，快取版本就跟著變 */
const list = ["index.html", ...JS, ...ART, ...SOUND, ...OWN], h = crypto.createHash("sha256");
for (const f of list) { const p = path.join(out, f); if (!fs.existsSync(p)) die("shixing/ 缺少 " + f); h.update(f).update(fs.readFileSync(p)); }
const swp = path.join(out, "sw.js"), core = ["./", ...[...JS, ...ART, "sfx.mp3", ...OWN].map((f) => "./" + f)];
let sw = fs.readFileSync(swp, "utf8");
if (!/const VERSION = "[^"]*";/.test(sw) || !/const CORE = \[[\s\S]*?\];/.test(sw)) die("sw.js 結構已改變");
sw = sw.replace(/const VERSION = "[^"]*";/, `const VERSION = "${h.digest("hex").slice(0, 10)}";`).replace(/const CORE = \[[\s\S]*?\];/, "const CORE = " + JSON.stringify(core) + ";");
fs.writeFileSync(swp, sw);
console.log("✓ 已更新 shixing/，離線快取版本 " + sw.match(/VERSION = "([^"]+)"/)[1]);

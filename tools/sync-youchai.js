#!/usr/bin/env node
/* 把《星際郵差》的完成版放進陳列處：
     node tools/sync-youchai.js <遊戲的 index.html>
   遊戲原始碼在 Claude 的同名頁面，請在那裡修改，不要直接改 youchai/index.html。
   這支腳本補上陳列處需要的部分：安裝資訊、分享預覽、離線、回陳列處連結，並更新離線快取版本。 */
"use strict";
const fs = require("fs"), path = require("path"), crypto = require("crypto");
const die = (m) => { console.error("✗ " + m); process.exit(1); };
const src = process.argv[2];
if (!src) { console.error("用法：node tools/sync-youchai.js <遊戲的 index.html>"); process.exit(1); }
const NAME = "星際郵差", THEME = "#c8392b", BASE = "https://mathedu-prog.github.io/abe-tools/youchai/", out = path.join(__dirname, "../youchai");
const DESC = "原創太空郵務彈珠台：接任務、收集郵戳、升上九個軍階，還有環形航道和三球齊發。支援觸控與鍵盤，可離線遊玩。";
const OWN = ["manifest.json", "icon-192.png", "icon-512.png", "apple-touch-icon.png", "saira-stencil-one.woff2"];

let html = fs.readFileSync(src, "utf8");
const edit = (find, text) => { if (html.split(find).length !== 2) die("遊戲結構已改變，找不到唯一的：" + find.slice(0, 60)); html = html.replace(find, () => text); };
html = html.replace(/<meta name="claude:search"[^>]*>\n?/, "").replace(/<link rel="stylesheet" href="https:\/\/fonts[^>]*>\n?/, "")
  .replace(/\nwindow\.pinball=[^\n]*/, "");   // 測試用的接口不放上公開站
edit("<title>星際郵差彈珠台</title>", `<title>星際郵差彈珠台</title>
<!-- 由 tools/sync-youchai.js 產生，請勿直接修改。字型授權見 CREDITS.txt -->
<meta name="description" content="${DESC}">
<link rel="canonical" href="${BASE}">
<link rel="manifest" href="./manifest.json">
<link rel="icon" type="image/png" href="./icon-192.png">
<link rel="apple-touch-icon" href="./apple-touch-icon.png">
<meta name="theme-color" content="${THEME}">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="${NAME}">
<meta property="og:type" content="website">
<meta property="og:title" content="星際郵差彈珠台">
<meta property="og:description" content="${DESC}">
<meta property="og:url" content="${BASE}">
<meta property="og:image" content="${BASE}og.png">
<meta name="twitter:card" content="summary_large_image">
<style>@font-face{font-family:"Saira Stencil One";font-weight:400;font-display:swap;src:url(./saira-stencil-one.woff2) format("woff2")}
#card .alt{display:block;width:100%;min-height:44px;margin-top:10px;padding:10px;border-radius:6px;background:#e6d5ae;color:var(--ink);font-weight:700;font-size:16px;line-height:24px;text-decoration:none}</style>`);
edit('<button id="go">開始送信</button>', '<button id="go">開始送信</button><a class="alt" href="../">回陳列處</a>');
/* 數字字型載入後才重畫檯面 */
edit("document.fonts?.load('900 20px \"Noto Sans TC\"','派件靶包裹郵局環形航道風車回送')", "document.fonts?.load('400 20px \"Saira Stencil One\"','0123456789')");
edit("</body>", `<script>
/* 離線與更新：新版先在背景下載好，按下按鈕才換，遊戲進行中不受影響 */
(function(){
  if(!("serviceWorker" in navigator) || !(location.protocol==="https:" || location.hostname==="localhost" || location.hostname==="127.0.0.1")) return;
  var had=!!navigator.serviceWorker.controller;
  function offer(w){
    if(!w || !navigator.serviceWorker.controller || document.getElementById("upd")) return;
    var b=document.createElement("button"); b.id="upd"; b.className="alt"; b.textContent="有新版本，按這裡更新";
    b.onclick=function(){ b.textContent="更新中"; w.postMessage("SKIP_WAITING"); }; document.getElementById("go").after(b);
  }
  navigator.serviceWorker.addEventListener("controllerchange",function(){ if(had) location.reload(); had=true; });
  navigator.serviceWorker.register("./sw.js").then(function(r){
    offer(r.waiting);
    r.addEventListener("updatefound",function(){ var w=r.installing; w.addEventListener("statechange",function(){ if(w.state==="installed") offer(w); }); });
  }).catch(function(e){ console.error("SW 註冊失敗", e); });
})();
</script>
</body>`);
if (/window\.pinball/.test(html)) die("仍含測試接口");
for (const m of html.matchAll(/<script>([\s\S]*?)<\/script>/g)) try { new Function(m[1]); } catch (e) { die("語法錯誤：" + e.message); }

fs.writeFileSync(path.join(out, "index.html"), html);
fs.writeFileSync(path.join(out, "manifest.json"), JSON.stringify({ id: "/abe-tools/youchai/", name: "星際郵差彈珠台", short_name: NAME, description: DESC, lang: "zh-Hant", start_url: "./", scope: "./", display: "fullscreen", display_override: ["fullscreen", "standalone"], orientation: "any", background_color: THEME, theme_color: THEME, categories: ["games"],
  icons: [["192", "any"], ["512", "any"], ["512", "maskable"]].map(([s, purpose]) => ({ src: `./icon-${s}.png`, sizes: `${s}x${s}`, type: "image/png", purpose })) }, null, 2) + "\n");

/* 內容有變，快取版本就跟著變 */
const h = crypto.createHash("sha256");
for (const f of ["index.html", ...OWN]) { const p = path.join(out, f); if (!fs.existsSync(p)) die("youchai/ 缺少 " + f); h.update(f).update(fs.readFileSync(p)); }
const ver = h.digest("hex").slice(0, 10);
fs.writeFileSync(path.join(out, "sw.js"), `/* ${NAME} — Service Worker（由 tools/sync-youchai.js 產生）
   先回快取，新版整套下載完才換。 */
const VERSION = "${ver}";
const CORE = ${JSON.stringify(["./", ...OWN.map((f) => "./" + f)])};
const PREFIX = "youchai-v", CACHE = PREFIX + VERSION;
` + fs.readFileSync(path.join(__dirname, "../nuhai/sw.js"), "utf8").replace(/^[\s\S]*?(?=const SCOPE)/, ""));
console.log("✓ 已更新 youchai/，離線快取版本 " + ver);

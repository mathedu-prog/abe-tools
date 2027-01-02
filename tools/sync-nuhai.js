#!/usr/bin/env node
/* 把怒海戰鷹的完成版放進 nuhai/：
     node tools/sync-nuhai.js <遊戲資料夾>
   遊戲原始碼在 Claude 的「怒海戰鷹」頁面，請在那裡修改，不要直接改 nuhai/ 裡的遊戲檔。
   這支腳本補上陳列處需要的部分：安裝資訊、分享預覽、離線、回陳列處連結，並更新離線快取版本。
   Claude 版的雙人連線用頁面的房間功能，公開站沒有，所以這裡換成 net-p2p.js（WebRTC，用 PeerJS 配對）。 */
"use strict";
const fs = require("fs"), path = require("path"), crypto = require("crypto");
const src = process.argv[2], out = path.join(__dirname, "../nuhai");
if (!src) { console.error("用法：node tools/sync-nuhai.js <遊戲資料夾>"); process.exit(1); }
const JS = ["sounds.js", "audio.js", "peerjs.min.js", "net-p2p.js", "atlas.js", "render.js", "game.js"];
const ART = ["atlas0.webp", "atlas1.webp", "atlas2.webp", "atlas3.webp", "water.webp", "noise.webp", "logo.webp",
  ...["pl", "p51", "p47", "p38", "zero", "shiden"].map((k) => `sel_${k}.webp`)];
const SOUND = ["sfx.mp3", ...["title", "stage1", "stage2", "stage3", "boss", "clear", "over"].map((k) => `m_${k}.mp3`)];
const OWN = ["manifest.json", "icon-192.png", "icon-512.png", "apple-touch-icon.png", "chakra-petch-700.woff2"];
const die = (m) => { console.error("✗ " + m); process.exit(1); };
for (const f of ["index.html", ...JS.filter((f) => f !== "peerjs.min.js"), ...ART, ...SOUND]) if (!fs.existsSync(path.join(src, f))) die("缺少檔案：" + f);
const edit = (name, s, pairs) => { for (const [find, text] of pairs) { if (s.split(find).length !== 2) die(`${name} 結構已改變，找不到唯一的：${find.slice(0, 60)}`); s = s.replace(find, () => text); } return s; };
const BASE = "https://mathedu-prog.github.io/abe-tools/nuhai/";
const DESC = "二戰太平洋直向射擊遊戲：十關戰役、六架名機，迎戰長門、赤城與大和，可雙人連線合作。支援觸控、鍵盤與手把，可離線遊玩。";

/* 兩位玩家的版本不同時不能連線，用遊戲程式的雜湊分辨 */
const V = crypto.createHash("sha256").update(fs.readFileSync(path.join(src, "game.js"))).update(fs.readFileSync(path.join(src, "net-p2p.js"))).digest("hex").slice(0, 10);

let html = fs.readFileSync(path.join(src, "index.html"), "utf8").replace(/<meta name="claude:search"[^>]*>\n?/, "").replace(/<link rel="stylesheet" href="https:\/\/fonts[^>]*>\n?/, "");
html = edit("index.html", html, [
  ["<title>怒海戰鷹</title>", `<title>怒海戰鷹</title>
<!-- 由 tools/sync-nuhai.js 產生，請勿直接修改。字型與音源授權見 CREDITS.txt -->
<meta name="description" content="${DESC}">
<link rel="canonical" href="${BASE}">
<link rel="manifest" href="./manifest.json">
<link rel="icon" type="image/png" href="./icon-192.png">
<link rel="apple-touch-icon" href="./apple-touch-icon.png">
<meta name="theme-color" content="#0b1d25">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="怒海戰鷹">
<meta property="og:type" content="website">
<meta property="og:title" content="怒海戰鷹">
<meta property="og:description" content="${DESC}">
<meta property="og:url" content="${BASE}">
<meta property="og:image" content="${BASE}og.png">
<meta name="twitter:card" content="summary_large_image">
<style>@font-face{font-family:"Chakra Petch";font-weight:700;font-display:swap;src:url(./chakra-petch-700.woff2) format("woff2")}</style>`],
  ['<script src="net.js"></script>\n', `<script>window.HOME={href:"../",text:"回陳列處"};window.GAME_V="${V}";</script>
<script src="peerjs.min.js"></script>
<script src="net-p2p.js"></script>\n`],
  ["</body>", `<script>
/* 離線與更新：新版先在背景下載好，按下按鈕才換，遊戲進行中不受影響 */
(function(){
  if(!("serviceWorker" in navigator) || !(location.protocol==="https:" || location.hostname==="localhost" || location.hostname==="127.0.0.1")) return;
  var ov=document.getElementById("ov"), next=null;
  function offer(){
    var box=ov.querySelector("#go") && ov.querySelector(".stack");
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
if (game.includes("__dbg")) die("game.js 仍含測試接口");
try { new Function(game); } catch (e) { die("game.js 語法錯誤：" + e.message); }

fs.mkdirSync(out, { recursive: true });
fs.writeFileSync(path.join(out, "index.html"), html);
fs.writeFileSync(path.join(out, "game.js"), game);
for (const f of [...JS.filter((f) => f !== "game.js" && f !== "peerjs.min.js"), ...ART, ...SOUND]) fs.copyFileSync(path.join(src, f), path.join(out, f));

/* 內容有變，快取版本就跟著變 */
const list = ["index.html", ...JS, ...ART, ...SOUND, ...OWN], h = crypto.createHash("sha256");
for (const f of list) { const p = path.join(out, f); if (!fs.existsSync(p)) die("nuhai/ 缺少 " + f); h.update(f).update(fs.readFileSync(p)); }
const swp = path.join(out, "sw.js"), core = ["./", ...[...JS, ...ART, "sfx.mp3", ...OWN].map((f) => "./" + f)];
let sw = fs.readFileSync(swp, "utf8");
if (!/const VERSION = "[^"]*";/.test(sw) || !/const CORE = \[[\s\S]*?\];/.test(sw)) die("sw.js 結構已改變");
sw = sw.replace(/const VERSION = "[^"]*";/, `const VERSION = "${h.digest("hex").slice(0, 10)}";`).replace(/const CORE = \[[\s\S]*?\];/, "const CORE = " + JSON.stringify(core) + ";");
fs.writeFileSync(swp, sw);
console.log("✓ 已更新 nuhai/，離線快取版本 " + sw.match(/VERSION = "([^"]+)"/)[1]);

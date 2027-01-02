#!/usr/bin/env node
/* 把《怒海戰鷹・改》或《烈風旋翼》的完成版放進陳列處：
     node tools/sync-arcade.js <nuhaikai|liefeng> <遊戲資料夾>
   遊戲原始碼在 Claude 的同名頁面，請在那裡修改，不要直接改這兩個資料夾裡的遊戲檔。
   這支腳本補上陳列處需要的部分：安裝資訊、分享預覽、離線、回陳列處連結，並更新離線快取版本。 */
"use strict";
const fs = require("fs"), path = require("path"), crypto = require("crypto");
const die = (m) => { console.error("✗ " + m); process.exit(1); };
const planes = ["pl", "p51", "p47", "p38", "zero", "shiden"];
const GAMES = {
  nuhaikai: { name: "怒海戰鷹・改", theme: "#0b1d25", atlas: 5,
    desc: "架空科幻直向射擊遊戲：撿零件改造戰機、融合武器、貼彈集氣，八關戰役，最後迎戰會變形的大和改。支援觸控、鍵盤與手把，可離線遊玩。",
    art: [...planes, ...planes.map((k) => "k" + k)].map((k) => `sel_${k}.webp`),
    music: ["title", "hangar", ...[1, 2, 3, 4, 5, 6, 7, 8].map((n) => "stage" + n), "boss", "final", "clear", "over", "ending"],
    html: [["<script src=\"atlas.js\"></script>", "<script>window.HOME={href:\"../\",text:\"回陳列處\"};</script>\n<script src=\"atlas.js\"></script>"]], game: [] },
  liefeng: { name: "烈風旋翼", theme: "#1c1f1a", atlas: 1,
    desc: "原創直升機縱向射擊遊戲：四種武器，還能用鋼索同時吊起兩座敵砲替你開火，再砸回去當炸彈。十關戰役、十個巨大頭目。支援觸控、鍵盤與手把，可離線遊玩。",
    art: ["hero.webp", ...[0, 1, 2, 3, 4].map((n) => `set${n}.webp`)], music: ["title", ...[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => "stage" + n), "boss", "final", "clear", "over", "ending"],
    html: [], game: [['<button class="alt" id="hp">玩法說明</button>', '<button class="alt" id="hp">玩法說明</button><a class="alt" href="../">回陳列處</a>']] },
};
const [id, src] = process.argv.slice(2), G = GAMES[id];
if (!G || !src) { console.error("用法：node tools/sync-arcade.js <" + Object.keys(GAMES).join("|") + "> <遊戲資料夾>"); process.exit(1); }
const out = path.join(__dirname, "..", id), BASE = `https://mathedu-prog.github.io/abe-tools/${id}/`;
const JS = ["sounds.js", "audio.js", "atlas.js", "render.js", "game.js"];
const ART = [...Array.from({ length: G.atlas }, (_, i) => `atlas${i}.webp`), "water.webp", "noise.webp", "logo.webp", ...G.art];
const SOUND = ["sfx.mp3", ...G.music.map((k) => `m_${k}.mp3`)];
const OWN = ["manifest.json", "icon-192.png", "icon-512.png", "apple-touch-icon.png", "chakra-petch-700.woff2"];
for (const f of ["index.html", ...JS, ...ART, ...SOUND]) if (!fs.existsSync(path.join(src, f))) die("缺少檔案：" + f);
const edit = (name, s, pairs) => { for (const [find, text] of pairs) { if (s.split(find).length !== 2) die(`${name} 結構已改變，找不到唯一的：${find.slice(0, 60)}`); s = s.replace(find, () => text); } return s; };

let html = fs.readFileSync(path.join(src, "index.html"), "utf8").replace(/<meta name="claude:search"[^>]*>\n?/, "").replace(/<link rel="stylesheet" href="https:\/\/fonts[^>]*>\n?/, "");
html = edit("index.html", html, [
  [`<title>${G.name}</title>`, `<title>${G.name}</title>
<!-- 由 tools/sync-arcade.js 產生，請勿直接修改。字型與音源授權見 CREDITS.txt -->
<meta name="description" content="${G.desc}">
<link rel="canonical" href="${BASE}">
<link rel="manifest" href="./manifest.json">
<link rel="icon" type="image/png" href="./icon-192.png">
<link rel="apple-touch-icon" href="./apple-touch-icon.png">
<meta name="theme-color" content="${G.theme}">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="${G.name}">
<meta property="og:type" content="website">
<meta property="og:title" content="${G.name}">
<meta property="og:description" content="${G.desc}">
<meta property="og:url" content="${BASE}">
<meta property="og:image" content="${BASE}og.png">
<meta name="twitter:card" content="summary_large_image">
<style>@font-face{font-family:"Chakra Petch";font-weight:700;font-display:swap;src:url(./chakra-petch-700.woff2) format("woff2")}</style>`],
  ...G.html,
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
game = edit("game.js", game.split("&&!window.__sim").join("").split("if(!window.__sim)").join(""), G.game);
if (/__dbg|__god|__sim/.test(game)) die("game.js 仍含測試接口");
try { new Function(game); } catch (e) { die("game.js 語法錯誤：" + e.message); }

fs.mkdirSync(out, { recursive: true });
fs.writeFileSync(path.join(out, "index.html"), html);
fs.writeFileSync(path.join(out, "game.js"), game);
for (const f of [...JS.filter((f) => f !== "game.js"), ...ART, ...SOUND]) fs.copyFileSync(path.join(src, f), path.join(out, f));
fs.writeFileSync(path.join(out, "manifest.json"), JSON.stringify({ id: `/abe-tools/${id}/`, name: G.name, short_name: G.name, description: G.desc, lang: "zh-Hant", start_url: "./", scope: "./", display: "fullscreen", display_override: ["fullscreen", "standalone"], orientation: "any", background_color: G.theme, theme_color: G.theme, categories: ["games"],
  icons: [["192", "any"], ["512", "any"], ["512", "maskable"]].map(([s, purpose]) => ({ src: `./icon-${s}.png`, sizes: `${s}x${s}`, type: "image/png", purpose })) }, null, 2) + "\n");

/* 內容有變，快取版本就跟著變 */
const list = ["index.html", ...JS, ...ART, ...SOUND, ...OWN], h = crypto.createHash("sha256");
for (const f of list) { const p = path.join(out, f); if (!fs.existsSync(p)) die(`${id}/ 缺少 ${f}`); h.update(f).update(fs.readFileSync(p)); }
const ver = h.digest("hex").slice(0, 10), core = ["./", ...[...JS, ...ART, "sfx.mp3", ...OWN].map((f) => "./" + f)];
fs.writeFileSync(path.join(out, "sw.js"), `/* ${G.name} — Service Worker（由 tools/sync-arcade.js 產生）
   同一版的檔案必須一起用，所以先回快取，新版整套下載完才換。配樂檔案較大，第一次播放時才存。 */
const VERSION = "${ver}";
const CORE = ${JSON.stringify(core)};
const PREFIX = "${id}-v", CACHE = PREFIX + VERSION;
` + fs.readFileSync(path.join(__dirname, "../nuhai/sw.js"), "utf8").replace(/^[\s\S]*?(?=const SCOPE)/, ""));
console.log(`✓ 已更新 ${id}/，離線快取版本 ${ver}`);

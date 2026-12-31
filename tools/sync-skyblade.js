#!/usr/bin/env node
/* 把天刃 SKYBLADE 的完成版放進 skyblade/：
     node tools/sync-skyblade.js ../raiden-action/index.html
   遊戲原始碼在另一個私人 repo，請在那裡修改並建置，不要直接改 skyblade/index.html。
   這支腳本只補上陳列處需要的部分：安裝資訊、分享預覽、離線、回陳列處連結。
   更新遊戲後，skyblade/sw.js 的 VERSION 要加 1。 */
"use strict";
const fs = require("fs"), path = require("path");
const src = process.argv[2];
if (!src) { console.error("用法：node tools/sync-skyblade.js <遊戲的 index.html>"); process.exit(1); }
let s = fs.readFileSync(src, "utf8");
const put = (find, text) => {
  if (s.split(find).length !== 2) { console.error("遊戲檔結構已改變，找不到唯一的：" + find.slice(0, 60)); process.exit(1); }
  s = s.replace(find, () => text);
};
const BASE = "https://mathedu-prog.github.io/abe-tools/skyblade/";
const DESC = "直向捲軸街機射擊遊戲：五關戰役、五艘首領、三種難度，支援觸控、鍵盤、滑鼠與手把，可離線遊玩。";

put("<title>天刃 SKYBLADE</title>", `<title>天刃 SKYBLADE</title>
<!-- 由 tools/sync-skyblade.js 產生，請勿直接修改。內嵌字型授權見 FONTS.txt -->
<meta name="description" content="${DESC}">
<link rel="canonical" href="${BASE}">
<link rel="manifest" href="./manifest.json">
<link rel="icon" type="image/png" href="./icon-192.png">
<link rel="apple-touch-icon" href="./apple-touch-icon.png">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="天刃">
<meta property="og:type" content="website">
<meta property="og:title" content="天刃 SKYBLADE">
<meta property="og:description" content="${DESC}">
<meta property="og:url" content="${BASE}">
<meta property="og:image" content="${BASE}og.png">
<meta name="twitter:card" content="summary_large_image">`);
s = s.replace(/<meta name="claude:search"[^>]*>\n?/, "");

put("</body>\n</html>", `<!-- 陳列處附加：只在標題畫面顯示「回陳列處」 -->
<style>#abeBack{position:absolute;z-index:11;right:14px;bottom:calc(14px + env(safe-area-inset-bottom));min-height:44px;padding:0 14px;display:inline-flex;align-items:center;border-radius:12px;background:#190a0ccc;color:#fff3e0;font:600 15px/1 "PingFang TC","Noto Sans TC","Microsoft JhengHei",system-ui,sans-serif;text-decoration:none}#abeBack:focus-visible{outline:2px solid #ffc53a}</style>
<script>
(function(){
  var a = document.createElement("a"), ui = document.getElementById("ui");
  a.id = "abeBack"; a.href = "../"; a.textContent = "回陳列處"; a.hidden = true;
  document.getElementById("cab").appendChild(a);
  function sync(){ a.hidden = !document.getElementById("new") || ui.hidden; }
  new MutationObserver(sync).observe(ui, {childList:true, attributes:true}); sync();
  /* Enter 等按鍵停在這個連結上時，不要讓遊戲攔走 */
  a.addEventListener("keydown", function(e){ if(e.key === "Enter") e.stopPropagation(); });
  if("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost"))
    navigator.serviceWorker.register("./sw.js").catch(function(e){ console.error("SW 註冊失敗", e); });
})();
</script>
</body>
</html>`);
fs.writeFileSync(path.join(__dirname, "../skyblade/index.html"), s);
console.log("✓ 已更新 skyblade/index.html，記得把 skyblade/sw.js 的 VERSION 加 1");

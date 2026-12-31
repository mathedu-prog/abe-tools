#!/usr/bin/env node
/* 發佈前檢查：node tools/check.js　加 --live 會連線確認每個工具網址都開得起來 */
"use strict";
const fs = require("fs"), path = require("path");
const root = path.join(__dirname, "..");
const read = (f) => fs.readFileSync(path.join(root, f), "utf8");
const errs = [], bad = (m) => errs.push(m);

const html = read("index.html"), sw = read("sw.js"), man = JSON.parse(read("manifest.json"));

/* 1. 內嵌與獨立腳本語法 */
for (const f of ["index.html", "install.html", "privacy.html", "isles.html"])
  for (const m of read(f).replace(/<!--[\s\S]*?-->/g, "").matchAll(/<script>([\s\S]*?)<\/script>/g))
    try { new Function(m[1]); } catch (e) { bad(`${f} 語法錯誤：${e.message}`); }
try { new Function(sw); } catch (e) { bad(`sw.js 語法錯誤：${e.message}`); }

/* 2. 兩處版本號同步 */
const v1 = (html.match(/APP_VERSION = "([^"]+)"/) || [])[1], v2 = (sw.match(/VERSION = "abe-v([^"]+)"/) || [])[1];
if (!v1 || v1 !== v2) bad(`版本不同步：index.html ${v1}、sw.js ${v2}`);

/* 3. 工具資料 */
const pick = (n, o, c) => new Function("return " + html.match(new RegExp(`const ${n} = (\\${o}[\\s\\S]*?\\n\\${c});`))[1])();
const APPS = pick("APPS", "[", "]"), ICONS = pick("ICONS", "{", "}"), seen = new Set();
for (const a of APPS) {
  for (const k of ["id", "name", "cat", "icon", "desc"]) if (!a[k]) bad(`${a.id || a.name} 缺少 ${k}`);
  if (seen.has(a.id)) bad(`id 重複：${a.id}`); seen.add(a.id);
  if (!ICONS[a.icon]) bad(`${a.id} 的圖示 ${a.icon} 不存在`);
  if (a.url && !a.url.startsWith("https://")) bad(`${a.id} 的網址不是 https`);
}

/* 4. 引用的檔案都存在 */
const files = [...sw.match(/CORE = \[([\s\S]*?)\]/)[1].matchAll(/"\.\/([^"]+)"/g)].map((m) => m[1])
  .concat([...man.icons, ...man.screenshots].map((i) => i.src), [...html.matchAll(/(?:href|src)="\.\/([^"?#]+)"/g)].map((m) => m[1]), "og.png");
for (const f of new Set(files)) if (!fs.existsSync(path.join(root, f))) bad(`找不到檔案：${f}`);

(async () => {
  if (process.argv.includes("--live"))
    await Promise.all(APPS.filter((a) => a.url).map(async (a) => {
      try { const r = await fetch(a.src || a.url); if (!r.ok) bad(`${a.name} 回應 ${r.status}`); } catch (e) { bad(`${a.name} 連不上：${e.message}`); }
    }));
  if (errs.length) { console.error(errs.map((e) => "✗ " + e).join("\n")); process.exit(1); }
  console.log(`✓ v${v1}，${APPS.length} 項工具，檢查通過`);
})();

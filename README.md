# 阿伯 ê 家私

個人 APP 與網頁小工具陳列處（單檔 PWA），部署在 GitHub Pages。

- 首頁：<https://mathedu-prog.github.io/abe-tools/>
- 安裝教學：<https://mathedu-prog.github.io/abe-tools/install.html>

## 新增或修改工具

1. 編輯 `index.html` 的 `APPS` 陣列：`{ id, name, cat, icon, desc, url, kw?, added? }`。`kw` 是搜尋同義詞，`added` 是上架日，30 天內會顯示「新上架」。
   `src` 只在 `url` 是入口頁時才填（例如 `isles.html` 內嵌科學之母島），指向實際內容。
2. `icon` 用 `ICONS` 裡已有的名稱，沒有就新增一組 Lucide 路徑。
3. 同時升 `index.html` 的 `APP_VERSION` 和 `sw.js` 的 `VERSION`，已安裝的使用者才會收到更新提示。
4. 執行 `node tools/check.js --live`，檢查語法、版本同步、圖示、檔案與網址。
5. 推到 `main`，約 1 到 2 分鐘後生效。

## 天刃 SKYBLADE

`skyblade/index.html` 是從私人 repo 的完成版產生的，不要直接改。更新時執行 `node tools/sync-skyblade.js <遊戲的 index.html>`，再把 `skyblade/sw.js` 的 `VERSION` 加 1。

## 蝕星突擊

`shixing/` 裡的遊戲檔是產生的，不要直接改。更新時執行 `node tools/sync-shixing.js <遊戲資料夾>`，離線快取版本會自動更新。圖示、分享圖、字型和 `CREDITS.txt` 直接放在 `shixing/`。

## 怒海戰鷹

`nuhai/` 裡的遊戲檔是產生的，不要直接改。更新時執行 `node tools/sync-nuhai.js <遊戲資料夾>`，離線快取版本會自動更新。雙人連線用 WebRTC：PeerJS 的公用伺服器只負責配對（`0.peerjs.com`），之後兩台裝置對連，連不到時改走 PeerJS 的中繼。兩邊的遊戲版本必須相同。圖示、分享圖、字型、`peerjs.min.js` 和 `CREDITS.txt` 直接放在 `nuhai/`。

## 怒海戰鷹・改、烈風旋翼

`nuhaikai/` 和 `liefeng/` 裡的遊戲檔是產生的，不要直接改。更新時執行 `node tools/sync-arcade.js nuhaikai <遊戲資料夾>` 或 `node tools/sync-arcade.js liefeng <遊戲資料夾>`，`manifest.json`、`sw.js` 和離線快取版本會自動更新。圖示、分享圖、字型和 `CREDITS.txt` 直接放在各自的資料夾。

## 星艦曙光號

`shuguang/` 裡的遊戲檔、`manifest.json` 和 `sw.js` 是產生的，不要直接改。更新時執行 `node tools/sync-shuguang.js <遊戲資料夾>`，離線快取版本會自動更新。圖示、分享圖、字型和 `CREDITS.txt` 直接放在 `shuguang/`。`youchai/` 是改版前的舊網址，只負責轉址和清掉舊快取。

## 山海十六

`shanhai16/` 是從私人 repo 的 `www/` 產生的，不要直接改。更新時執行 `node tools/sync-shanhai16.js <repo 資料夾>`，離線快取版本會自動更新。

## 阿伯掃描

`scan/index.html` 和 `scan/sw.js` 是從私人 repo 產生的，不要直接改。更新時執行 `node tools/sync-scan.js <repo 資料夾>`。原名含微軟商標，腳本會自動改成「阿伯掃描」。

## ETF 配息月曆

`etf/index.html`、`etf/data.js` 和 `etf/sw.js` 是產生的，不要直接改。更新時執行 `node tools/sync-etf.js <資料夾>`；只更新配息或股價時，資料夾裡只放新的 `data.js` 即可。資料格式有錯時腳本會停止，不會覆蓋舊檔。

## 物理治療師國考題庫

`ptexam/index.html`、`app.js`、`data/` 和 `sw.js` 是產生的，不要直接改。更新時執行 `node tools/sync-ptexam.js <App 專案的 assets/www>`，離線快取版本會自動更新。

Android App 的下載頁是 `ptexam/app.html`，題庫包在 APK 裡，所以改題目或程式時網頁版和 APK 要一起更新。換掉 `ptexam/pt-exam.apk` 時，同時改下載頁的版本、大小和 SHA-256；必須用同一把金鑰簽署，金鑰不在這個 repo，也不要放進來。隱私權說明是 `ptexam/privacy.html`。

## 檔案總管（Android）

`files/` 是 APK 的下載頁。更新時換掉 `files/file-manager.apk`，並改 `files/index.html` 的版本、大小和 SHA-256。新 APK 必須用同一把金鑰簽署，金鑰不在這個 repo，也不要放進來。

Android App 的下載頁是 `etf/app.html`。App 只是外殼，內容讀 `etf/`，改網頁不用重出 APK。要換 `etf/etf-calendar.apk` 時，同時改下載頁的版本、大小和 SHA-256；必須用同一把金鑰簽署，金鑰不在這個 repo，也不要放進來。

隱私權政策是 `etf/privacy.html`，商店審查會看這一頁。App 新增權限、外部連線或資料蒐集時，要先更新它。頁面裡的 `window.EtfApp`（存檔、提醒、外觀）只有 App 才有；1.0 版只有存檔，所以呼叫前要先檢查功能是否存在。

## 同網域的離線快取

所有工具共用 `mathedu-prog.github.io` 這個網域，快取也共用。每個工具的 `sw.js` 清舊快取時，**只能刪自己前綴的快取**，否則會清掉其他工具的離線資料。陳列處會自動補回自己的檔案，其他工具不一定會。

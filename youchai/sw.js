/* 舊版《星際郵差》的離線程式：清掉自己的快取並退場，改由 shuguang/ 接手 */
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(caches.keys()
  .then((ks) => Promise.all(ks.filter((k) => k.startsWith("youchai-v")).map((k) => caches.delete(k))))
  .then(() => self.registration.unregister()).then(() => self.clients.matchAll({ type: "window" })).then((cs) => cs.forEach((c) => c.navigate(c.url)))));

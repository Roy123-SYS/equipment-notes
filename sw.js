/* 设备手记 · 离线缓存（车间无网也可查阅笔记与工具） */
const CACHE = "equipment-notes-v1";
const ASSETS = [
  "./",
  "./index.html",
  "./style.css",
  "./data.js",
  "./data-extra.js",
  "./app.js",
  "./static-article.js",
  "./feed.xml",
  "./manifest.webmanifest",
  "./assets/og-cover.png",
  "./articles/improvement-return-to-standard.html",
  "./articles/tpu-temperature-root-cause.html",
  "./articles/thermal-history-screw-ld.html",
  "./articles/engineer-growth-map.html",
  "./articles/scientific-injection-verification.html",
  "./articles/fault-statistics-coding.html",
  "./articles/ai-maintenance-kb.html",
  "./articles/clear-six-sources.html",
  "./articles/tpm-three-steps.html",
  "./articles/low-cost-digital-workbench.html",
  "./articles/ai-ops-roadmap.html",
  "./articles/five-dimension-defects.html",
  "./articles/injection-five-elements.html",
  "./articles/competency-matrix.html",
  "./articles/inspection-standard.html",
  "./articles/ai-sop-assistant.html",
  "./articles/injection-defects.html",
  "./articles/knowledge-habits.html",
  "./articles/fault-closure.html",
  "./articles/screw-barrel-care.html",
  "./articles/ai-pdm-first-mile.html",
  "./articles/spare-and-acceptance.html"
];
self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;
  e.respondWith(
    caches.match(e.request).then(hit => hit || fetch(e.request).then(res => {
      const copy = res.clone();
      caches.open(CACHE).then(c => c.put(e.request, copy));
      return res;
    }).catch(() => caches.match("./index.html")))
  );
});

/* S-labo 水平思考クイズ  Service Worker
 * ・本棚・演出・効果音・問題データはオフラインでも動くように保存
 * ・AI（/api/）は保存しない（常にネット経由）
 * ・内容を更新したら VERSION の数字を上げると、確実に新しい版へ切り替わる */
const VERSION = "suihei-v6";
const SHELL = ["/", "/index.html", "/puzzles.js", "/qcheck.js", "/config.js", "/privacy.html", "/howto.html", "/about.html", "/page.css", "/page.js", "/manifest.webmanifest",
  "/icon-192.png", "/icon-512.png", "/apple-touch-icon.png", "/favicon-64.png"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin === location.origin && url.pathname.startsWith("/api/")) return;

  // ページ本体：まずネット、つながらなければ保存した版
  if (req.mode === "navigate") {
    e.respondWith(fetch(req).then((res) => {
      const copy = res.clone(); caches.open(VERSION).then((c) => c.put("/index.html", copy)); return res;
    }).catch(() => caches.match(req).then((r) => r || caches.match("/index.html"))));
    return;
  }
  // Google Fonts：一度読んだら保存して使う
  if (/fonts\.(googleapis|gstatic)\.com$/.test(url.hostname)) {
    e.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((res) => {
      const copy = res.clone(); caches.open(VERSION).then((c) => c.put(req, copy)); return res;
    })));
    return;
  }
  // 同じサイトのファイル：保存した版をすぐ返し、裏で新しい版に更新
  if (url.origin === location.origin) {
    e.respondWith(caches.match(req).then((hit) => {
      const net = fetch(req).then((res) => {
        if (res.ok) { const copy = res.clone(); caches.open(VERSION).then((c) => c.put(req, copy)); }
        return res;
      }).catch(() => hit);
      return hit || net;
    }));
  }
});

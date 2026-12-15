/* S-labo 水平思考クイズ  Service Worker
 * ・本棚・演出・効果音・問題データはオフラインでも動くように保存
 * ・AI（/api/）は保存しない（常にネット経由）
 * ・内容を更新したら VERSION の数字を上げると、確実に新しい版へ切り替わる */
const VERSION = "suihei-v20";
/* ページは「/howto」のように .html なしで保存する（サイト側で .html 付きは .html なしへ転送されるため） */
const SHELL = ["/", "/puzzles.js", "/qcheck.js", "/config.js", "/privacy", "/howto", "/about", "/terms", "/tokushoho", "/page.css", "/page.js", "/manifest.webmanifest",
  "/icon-192.png", "/icon-512.png", "/apple-touch-icon.png", "/favicon-64.png", "/gate.webp?v=2"];

const pageKey = (url) => {
  let p = url.pathname.replace(/\.html$/, "");
  if (p === "/index") p = "/";
  return p;
};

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
  // （/index.html → /、/howto.html → /howto のように、保存する名前をそろえる）
  if (req.mode === "navigate") {
    const key = pageKey(url);
    e.respondWith(fetch(req).then((res) => {
      if (res.ok && !res.redirected && res.type === "basic" && url.origin === location.origin && !/^\/(q\/|admin)/.test(url.pathname)) {
        const copy = res.clone(); caches.open(VERSION).then((c) => c.put(key, copy));
      }
      return res;
    }).catch(() => caches.match(key).then((r) => r || caches.match("/"))));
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

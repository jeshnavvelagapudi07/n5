// Offline support. App files: cache first, refreshed in the background.
// Bump VERSION when files change so old caches are cleared.
const VERSION = "n5-v1";
const SHELL = [
  "./", "index.html", "manifest.webmanifest", "app/icon.svg", "app/css/style.css",
  "app/js/main.js", "app/js/router.js", "app/js/ui.js", "app/js/util.js", "app/js/store.js", "app/js/srs.js",
  "app/js/gen.js", "app/js/data.js", "app/js/tts.js", "app/js/quiz.js", "app/js/theme.js",
  "app/js/views/home.js", "app/js/views/lesson.js", "app/js/views/reviews.js", "app/js/views/exam.js",
  "app/js/views/search.js", "app/js/views/settings.js", "data/n5/lessons.json", "data/n5/kanji.json",
];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin) return;
  e.respondWith(caches.open(VERSION).then(async (cache) => {
    const hit = await cache.match(e.request, { ignoreSearch: true });
    const net = fetch(e.request).then((res) => {
      if (res.ok) cache.put(e.request, res.clone());
      return res;
    });
    if (hit) { net.catch(() => {}); e.waitUntil?.(net.catch(() => {})); return hit; }
    return net;
  }));
});

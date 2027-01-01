// Offline support. Reuse versioned assets on refresh. Keep documents and editable data network-first.
// Bump VERSION when the list of app files changes so old caches are cleared.
const VERSION = "n5-v83";
const SHELL = [
  "app/js/romaji.js",
  "app/js/views/import.js",
  "app/js/coach.js",
  "app/js/views/score.js", "app/js/views/speak.js", "app/js/shadow.js", "app/js/pronunciation.js", "data/shadow.json",
  "app/js/views/diary.js", "data/diary-prompts.json",
  "app/js/views/missions.js", "app/js/feedback.js", "data/missions.json",
  "data/badges.json",
  "app/fonts/parts.woff2",
  "data/kanji-parts.json",
  "data/n5/grammar-reviews.json", "data/n4/grammar-reviews.json", "data/n3/grammar-reviews.json",
  "./", "index.html", "manifest.webmanifest", "app/icon.svg", "app/css/app.css", "app/js/boot.js", "app/fonts/figtree-var.woff2", "app/fonts/zen-kaku-gothic-new-Regular.woff2",
  "app/js/main.js", "app/js/router.js", "app/js/ui.js", "app/js/util.js", "app/js/store.js", "app/js/srs.js",
  "app/js/lookup.js", "app/js/gen.js", "app/js/data.js", "app/js/tts.js", "app/js/quiz.js", "app/js/theme.js", "app/js/kana.js", "app/js/kanacourse.js", "app/js/views/kana.js",
  "app/js/config.js", "app/js/auth.js", "app/js/cloud.js", "app/js/sync.js",
  "app/js/views/reading.js", "data/stories.json", "app/js/views/home.js", "app/js/views/lesson.js", "app/js/views/reviews.js", "app/js/views/exam.js",
  "app/js/views/search.js", "app/js/views/settings.js", "app/js/views/account.js", "app/js/views/jlpt.js",
  "app/js/views/progress.js", "app/js/views/styleguide.js", "app/js/icons.js", "app/js/fx.js", "app/js/furigana.js", "app/js/audio.js", "app/js/plan.js", "app/js/studyplan.js", "app/js/remind.js", "app/js/install.js", "app/js/strokes.js", "app/js/ai.js", "app/js/appcheck.js", "app/js/pictures.js", "app/js/aiui.js", "app/js/views/chat.js", "app/js/adminmode.js", "app/js/github.js", "app/js/tutor.js", "app/js/voice.js", "data/strokes.json", "app/vendor/motion.js", "data/n5/paraphrase.json",
  "data/n5/lessons.json", "data/n4/lessons.json", "data/n3/lessons.json", "data/n3/kana.json", "data/n4/kana.json", "data/n3/kanji.json", "data/n4/kanji.json", "data/n5/kanji.json", "data/n5/kana.json", "data/kana-reading.json",
];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(SHELL.map(path => new Request(path, { cache: "reload" })))).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  // Only our own files; login and cloud saves always go straight to the network.
  if (e.request.method !== "GET" || url.origin !== location.origin) return;
  e.respondWith(caches.open(VERSION).then(async (cache) => {
    if (!url.search && /\/app\/(?:js|css|fonts|vendor)\//.test(url.pathname) && !url.pathname.endsWith("/config.js")) {
      const asset = await cache.match(e.request);
      if (asset) return asset;
    }
    try {
      const res = await fetch(e.request, { cache: "no-cache" });
      if (res.status === 200) cache.put(e.request, res.clone()); // not 206 (partial audio)
      return res;
    } catch (err) {
      const hit = await cache.match(e.request, { ignoreSearch: true });
      if (hit) return hit;
      throw err;
    }
  }));
});

// Streak reminders (tools/reminders.mjs sends them; app/js/remind.js subscribes).
self.addEventListener("push", (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch { d = { body: e.data?.text() || "" }; }
  e.waitUntil(self.registration.showNotification(d.title || "Nihongo Michi", {
    body: d.body || "Time for Japanese.", icon: "app/icon-192.png", badge: "app/icon-192.png", tag: "streak", data: { url: d.url || "./" },
  }));
});
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((list) => {
    const open = list.find((c) => "focus" in c);
    return open ? open.focus() : self.clients.openWindow(e.notification.data?.url || "./");
  }));
});

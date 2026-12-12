import { route, start } from "./router.js";
import { h, page, btnLink, errorBox, loading } from "./ui.js";
import * as store from "./store.js";
import { applyTheme } from "./theme.js";
import * as tts from "./tts.js";
import { home } from "./views/home.js";
import * as L from "./views/lesson.js";
import { reviews } from "./views/reviews.js";
import { checkpoint, mock } from "./views/exam.js";
import { search } from "./views/search.js";
import { settings } from "./views/settings.js";

store.load();
applyTheme();

route("/", home);
route("/lesson/:n", L.overview);
route("/lesson/:n/goal", L.goal);
route("/lesson/:n/vocab/:p", L.vocab);
route("/lesson/:n/grammar/:id", L.grammar);
route("/lesson/:n/kanji", L.kanji);
route("/lesson/:n/practice", L.practice);
route("/lesson/:n/test", L.lessonTest);
route("/lesson/:n/self", L.selfCheck);
route("/reviews", reviews);
route("/checkpoint/:k", checkpoint);
route("/mock", mock);
route("/search", search);
route("/settings", settings);

const main = document.getElementById("main");
const badge = document.getElementById("due-badge");
let seq = 0;

function updateBadge() {
  const n = store.dueKeys().length;
  badge.textContent = n ? String(n) : "";
  badge.hidden = !n;
  badge.setAttribute("aria-label", `${n} reviews due`);
}
store.onChange(updateBadge);
setInterval(updateBadge, 60_000);

async function render(handler, params, path) {
  const my = ++seq;
  tts.stop();
  document.querySelectorAll(".site-nav a").forEach((a) => a.toggleAttribute("aria-current", a.getAttribute("href") === `#${path}` || (path === "/" && a.getAttribute("href") === "#/")));
  if (!handler) {
    show(page("Page not found", h("p", {}, "That page doesn't exist."), btnLink("#/", "Go home", "primary")));
    return;
  }
  const slow = setTimeout(() => my === seq && main.replaceChildren(loading()), 150);
  try {
    const el = await handler(params);
    if (my === seq) show(el);
  } catch (err) {
    if (my !== seq) return;
    if (err.notFound) { show(page("Page not found", h("p", {}, err.message), btnLink("#/", "Go home", "primary"))); return; }
    console.error(err);
    show(page("Couldn't load this page", errorBox(err, () => render(handler, params, path))));
  } finally {
    clearTimeout(slow);
  }
}

function show(el) {
  main.replaceChildren(el);
  const title = el.querySelector("h1")?.textContent;
  document.title = title ? `${title} · N5 Japanese` : "N5 Japanese";
  window.scrollTo(0, 0);
  // Move focus to the heading so screen readers announce the new page.
  el.querySelector("h1")?.focus({ preventScroll: true });
  const err = store.lastSaveError();
  if (err) main.prepend(h("p", { class: "notice error", role: "alert" }, err));
}

updateBadge();
start(render);

if ("serviceWorker" in navigator && location.protocol !== "file:" && !/[?&]nosw\b/.test(location.search)) {
  navigator.serviceWorker.register("sw.js").catch(() => {});
}

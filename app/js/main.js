import { route, start, go } from "./router.js";
import { accountsEnabled } from "./config.js";
import * as auth from "./auth.js";
import * as sync from "./sync.js";
import * as A from "./views/account.js";
import { h, page, btnLink, errorBox, loading } from "./ui.js";
import * as store from "./store.js";
import { applyTheme } from "./theme.js";
import * as kana from "./kana.js";
import * as D from "./data.js";
import * as tts from "./tts.js";
import { home, levels } from "./views/home.js";
import * as KV from "./views/kana.js";
import * as L from "./views/lesson.js";
import { reviews } from "./views/reviews.js";
import { checkpoint } from "./views/exam.js";
import * as J from "./views/jlpt.js";
import { search } from "./views/search.js";
import { settings } from "./views/settings.js";

store.load();
applyTheme();
kana.setMode(store.settings().script);
store.onChange((s) => kana.setMode(s.settings.script));

route("/", levels);
route("/n5", home);
route("/kana", KV.kanaHome);
route("/kana/read", KV.readingList);
route("/kana/read/:id", KV.readingSession);
route("/kana/:s", KV.scriptPage);
route("/kana/:s/test/:n", KV.fixedTest);
route("/kana/:s/final", KV.finalTest);
route("/kana/:s/:u", KV.unitPage);
route("/kana/:s/:u/practice", (p) => KV.unitQuiz(p, "practice"));
route("/kana/:s/:u/test", (p) => KV.unitQuiz(p, "test"));
route("/lesson/:n", L.overview);
route("/lesson/:n/goal", L.goal);
route("/lesson/:n/vocab/:p", L.vocab);
route("/lesson/:n/grammar/:id", L.grammar);
route("/lesson/:n/kanji", L.kanji);
route("/lesson/:n/practice", L.practice);
route("/lesson/:n/test", L.lessonTest);
route("/lesson/:n/kanji-test", L.kanjiTest);
route("/lesson/:n/self", L.selfCheck);
route("/reviews", reviews);
route("/checkpoint/:k", checkpoint);
route("/mock", J.examList);
route("/mock/:n", J.exam);
route("/search", search);
route("/settings", settings);
route("/login", A.login);
route("/signup", A.signup);
route("/reset", A.reset);
route("/account", A.account);

const PUBLIC = new Set(["/login", "/signup", "/reset"]);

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
  // Accounts: everything except the login pages needs a logged-in user.
  if (accountsEnabled()) {
    const u = auth.user();
    if (!u && !PUBLIC.has(path)) {
      if (!["#/login", "#/", ""].includes(location.hash)) sessionStorage.setItem("n5-after-login", location.hash);
      return go("/login");
    }
    if (u && PUBLIC.has(path)) return go("/");
  } else if (PUBLIC.has(path) || path === "/account") return go("/");
  document.body.classList.toggle("signed-out", accountsEnabled() && !auth.user());
  updateAccount();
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
  document.title = title ? `${title} · Nihongo Michi` : "Nihongo Michi";
  window.scrollTo(0, 0);
  // Move focus to the heading so screen readers announce the new page.
  el.querySelector("h1")?.focus({ preventScroll: true });
  const err = store.lastSaveError();
  if (err) main.prepend(h("p", { class: "notice error", role: "alert" }, err));
}

function updateAccount() {
  const a = document.getElementById("account-link");
  const u = accountsEnabled() && auth.user();
  a.hidden = !u;
  if (u) a.querySelector(".name").textContent = u.name || "Account";
}
const dot = document.getElementById("sync-dot");
sync.onStatus((st) => {
  dot.dataset.status = st;
  dot.title = { saved: "All progress saved", saving: "Saving…", offline: "Offline — will save later", error: "Problem saving — see Account", idle: "" }[st];
  dot.setAttribute("aria-label", dot.title);
});
auth.onAuth((u) => { if (!u && accountsEnabled()) { sync.end({ keepLocal: true }).finally(() => { store.load(null); go("/login"); }); } });

updateBadge();
// The kana table is small; load it before the first page so text never flips script.
const ready = [D.kanaTable().then(kana.setTable, () => {})];
if (accountsEnabled() && auth.user()) ready.push(sync.begin(auth.user().uid).catch(() => {}));
Promise.all(ready).finally(() => start(render));

if ("serviceWorker" in navigator && location.protocol !== "file:" && !/[?&]nosw\b/.test(location.search)) {
  navigator.serviceWorker.register("sw.js").catch(() => {});
}

import { watchLearning, stopLookup } from "./lookup.js";
import { route, start, go, dispatch } from "./router.js";
import { accountsEnabled } from "./config.js";
import * as auth from "./auth.js";
import * as sync from "./sync.js";
import * as A from "./views/account.js";
import * as remind from "./remind.js";
import { h, toast, page, btnLink, errorBox, skeleton, icon, empty } from "./ui.js";
import * as store from "./store.js";
import { applyTheme } from "./theme.js";
import * as kana from "./kana.js";
import * as D from "./data.js";
import * as tts from "./tts.js";
import * as audio from "./audio.js";
import * as fx from "./fx.js";
import * as adminmode from "./adminmode.js";
import "./install.js"; // catches the browser's install prompt early
import { home, homeN4, homeN3, levels, practice } from "./views/home.js";
import { reviews } from "./views/reviews.js";
import { settings } from "./views/settings.js";

// Bigger pages load their code the first time they're opened (the service worker keeps them for offline use).
const lazy = (load) => new Proxy({}, { get: (_, name) => (...args) => load().then((m) => m[name](...args)) });
const KV = lazy(() => import("./views/kana.js"));
const L = lazy(() => import("./views/lesson.js"));
const J = lazy(() => import("./views/jlpt.js"));
const C = lazy(() => import("./views/chat.js"));
const X = lazy(() => import("./views/exam.js"));
const S = lazy(() => import("./views/search.js"));
const P = lazy(() => import("./views/progress.js"));
const G = lazy(() => import("./views/styleguide.js"));
const AD = lazy(() => import("./views/admin.js"));
const CE = lazy(() => import("./views/content.js"));
const PL = lazy(() => import("./views/placement.js"));
const W = lazy(() => import("./views/write.js"));
const MN = lazy(() => import("./views/mistakes.js"));
const SP = lazy(() => import("./views/speak.js"));
const checkpoint = X.checkpoint, search = S.search, progress = P.progress, styleguide = G.styleguide;

store.load();
applyTheme();
kana.setMode(store.settings().script);
store.onChange((s) => kana.setMode(s.settings.script));

route("/", levels);
route("/practice", practice);
route("/courses", () => levels(true));
route("/n5", home);
route("/n4", homeN4);
route("/n3", homeN3);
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
route("/kanji/part/:p", L.kanjiPart);
route("/lesson/:n/practice", L.practice);
route("/lesson/:n/test", L.lessonTest);
route("/lesson/:n/kanji-test", L.kanjiTest);
route("/lesson/:n/self", L.selfCheck);
route("/lesson/:n/talk", C.lessonTalk);
const reading = lazy(() => import("./views/reading.js"));
route("/import", lazy(() => import("./views/import.js")).practice);
route("/read", reading.library);
route("/read/:id", reading.story);
route("/reviews", reviews);
route("/checkpoint/:k", checkpoint);
for (const lv of ["n5","n4","n3"]) {
  const base = lv==="n5" ? "/mock" : "/"+lv+"/mock";
  route(base+"/drills",()=>J.drillList(lv));
  route(base+"/listening",()=>J.drillList(lv,true));
}
route("/mock", J.examList);
route("/mock/drill/:kind", J.drill);
route("/mock/:n", J.exam);
for (const lv of ["n4", "n3"]) {
  route(`/${lv}/mock`, (p) => J.examList(p, lv));
  route(`/${lv}/mock/drill/:kind`, (p) => J.drill(p, lv));
  route(`/${lv}/mock/:n`, (p) => J.exam(p, lv));
}
route("/progress", progress);
route("/progress/badges", P.badges);
route("/progress/league", P.league);
route("/progress/:kind", P.learned);
route("/admin", AD.admin);
route("/admin/content", CE.contentHome);
route("/admin/content/:file", CE.editFile);
route("/admin/preview", () => { adminmode.preview(true); go("/"); return new Promise(() => {}); });
route("/placement", PL.placement);
route("/lesson/:n/write", W.lessonWrite);
route("/kana/:s/:u/write", W.kanaWrite);
route("/mistakes", MN.mistakes);
route("/lesson/:n/speak", SP.speak);
route("/lesson/:n/pronunciation", lazy(() => import("./views/score.js")).score);
const missions = lazy(() => import("./views/missions.js"));
route("/diary", lazy(() => import("./views/diary.js")).diary);
route("/missions", missions.list);
route("/missions/:id", missions.play);
route("/chat", C.chatList);
route("/chat/:id", C.chat);
route("/search", search);
route("/settings", settings);
route("/styleguide", styleguide);
route("/login", A.login);
route("/signup", A.signup);
route("/reset", A.reset);
route("/account", A.account);
route("/action", A.action);
route("/verify", A.verify);

const PUBLIC = new Set(["/login", "/signup", "/reset", "/action"]);
/** Skeleton shape while a page loads. */
const SKELETON = [[/^\/$/, "dash"], [/^\/(n5|n4|n3|kana\/[hk]|mock|kana\/read)$/, "path"], [/\/(vocab|kanji)\b|^\/kana\/[hk]\/\d+$/, "cards"], [/\/(test|practice|final)$/, "quiz"]];

const main = document.getElementById("main");
const badge = document.getElementById("due-badge");
let seq = 0;

/* ---------- shell ---------- */

for (const a of document.querySelectorAll("[data-icon]")) {
  const name = a.dataset.icon;
  a.prepend(name === "kana" ? h("span", { class: "ico glyph", lang: "ja", "aria-hidden": "true" }, "あ") : icon(name, { size: 20 }));
}

function updateBadge() {
  const n = store.dueKeys().length;
  badge.textContent = n ? String(n) : "";
  badge.hidden = !n;
  badge.setAttribute("aria-label", `${n} reviews due`);
}

let shellQueued = false;
function updateShell() {
  if (shellQueued) return;
  shellQueued = true;
  requestAnimationFrame(() => { shellQueued = false; updateBadge(); });
}
store.onChange(updateShell);
let reached = store.dailyXP() >= store.settings().goal;
store.onChange(() => {
  const complete = store.dailyXP() >= store.settings().goal;
  if (!reached && complete) toast("★ Daily goal reached!");
  reached = complete;
});
// Refresh the open queue at local midnight, including tabs waking from sleep.
function watchReviewDay() {
  let day = new Date().toDateString(), timer;
  function check() {
    const now = new Date();
    if (day !== now.toDateString()) {
      day = now.toDateString();
      updateBadge();
      if (/^(#\/(reviews|progress|n[345])?\/?|#|)$/.test(location.hash)) dispatch();
    }
    clearTimeout(timer);
    timer = setTimeout(check, new Date(now.getFullYear(), now.getMonth(), now.getDate()+1) - now + 50);
  }
  document.addEventListener("visibilitychange", check);
  window.addEventListener("pageshow", check);
  check();
}

/* ---------- routing ---------- */

async function render(handler, params, path) {
  stopLookup();
  // Leaving an exam by any link (Home, the logo, the back button): show the sidebar again and stop any sound.
  // Pages that need exam mode turn it back on themselves.
  if (document.body.classList.contains("in-exam")) { document.body.classList.remove("in-exam"); tts.stop(); audio.stop(); }
  // Accounts: everything except the login pages needs a logged-in user.
  if (accountsEnabled()) {
    const u = auth.user();
    if (!u && !PUBLIC.has(path)) {
      if (!["#/login", "#/", ""].includes(location.hash)) sessionStorage.setItem("n5-after-login", location.hash);
      return go("/login");
    }
    if (u && PUBLIC.has(path) && path !== "/action") return go(auth.needsVerify() ? "/verify" : "/");
    if (u && auth.needsVerify() && path !== "/verify" && path !== "/action") return go("/verify");
  } else if (PUBLIC.has(path) || path === "/account") return go("/");
  // The admin account sees only the admin pages (unless previewing the site in this tab).
  const u = accountsEnabled() && auth.user();
  let adm = false;
  if (u && !auth.needsVerify()) {
    adm = adminmode.cached(u.uid);
    if (adm === undefined) adm = await adminmode.check(u.uid);
    if (adm && !adminmode.previewing() && !adminmode.adminPath(path)) return go("/admin");
  }
  document.body.classList.toggle("admin-mode", !!adm);
  document.body.classList.toggle("admin-preview", !!adm && adminmode.previewing());
  document.body.classList.toggle("signed-out", accountsEnabled() && !auth.user());
  updateAccount();
  const my = ++seq;
  tts.stop();
  const section = path === "/" ? "/" : `/${path.split("/")[1]}`;
  const practicing = ["/read","/chat","/diary","/missions","/import","/mistakes","/mock"].includes(section)
    || /^\/n[34]\/mock|\/(speak|pronunciation|write|talk)$/.test(path);
  const navFor = path.startsWith("/admin/content") ? "/admin/content" : practicing ? "/practice"
    : ["/lesson", "/checkpoint", "/n5", "/n4", "/n3", "/kana"].includes(section) ? "/courses" : section;
  document.querySelectorAll(".site-nav a").forEach((a) => a.toggleAttribute("aria-current", a.getAttribute("href") === `#${navFor}`));
  if (!handler) {
    show(page({ title: "Page not found", eyebrow: "404" }, empty({ title: "This station doesn't exist", text: "The page you were looking for isn't on the line.", action: btnLink("#/", "Go home", "primary") })));
    return;
  }
  const kind = (SKELETON.find(([re]) => re.test(path)) || [null, "page"])[1];
  const slow = setTimeout(() => my === seq && main.replaceChildren(skeleton(kind)), 120);
  try {
    const el = await handler(params);
    if (my === seq) show(el, path);
  } catch (err) {
    if (my !== seq) return;
    if (err.notFound) { show(page({ title: "Page not found", eyebrow: "404" }, empty({ title: err.message, action: btnLink("#/", "Go home", "primary") }))); return; }
    console.error(err);
    show(page("Couldn't load this page", errorBox(err, () => render(handler, params, path))));
  } finally {
    clearTimeout(slow);
  }
}

function show(el, path = "") {
  const swap = () => {
    main.replaceChildren(el);
    watchLearning(el, path);
    const title = el.querySelector("h1")?.textContent;
    document.title = title ? `${title} · Nihongo Michi` : "Nihongo Michi";
    window.scrollTo(0, 0);
    // Move focus to the heading so screen readers announce the new page.
    el.querySelector("h1")?.focus({ preventScroll: true });
    const err = store.lastSaveError();
    if (err) main.prepend(h("p", { class: "notice error", role: "alert" }, err));
    if (document.body.classList.contains("admin-preview")) {
      main.prepend(h("p", { class: "notice info admin-banner" }, "You're viewing the site as a learner sees it. ",
        h("a", { href: "#/admin", onclick: () => adminmode.preview(false) }, "Back to admin")));
    }
    // stagger the page's first blocks in
    [...el.children].slice(0, 8).forEach((c, i) => c.style.setProperty("--i", i));
  };
  if (document.startViewTransition && !fx.reduced() && document.visibilityState === "visible" && main.firstElementChild?.matches(".page, .skeleton")) {
    // A newer navigation can skip this transition: the page still updates, so the rejection is expected.
    const vt = document.startViewTransition(swap);
    for (const pr of [vt.ready, vt.finished, vt.updateCallbackDone]) pr.catch(() => {});
  } else swap();
}

function updateAccount() {
  const u = accountsEnabled() && auth.user();
  for (const id of ["account-link", "top-account"]) {
    const a = document.getElementById(id);
    a.hidden = !u;
    if (u) a.querySelector(".avatar").textContent = (u.name || u.email || "?").trim()[0].toUpperCase();
  }
  if (u) document.querySelector("#account-link .name").textContent = u.name || "Account";
}
const dot = document.getElementById("sync-dot");
sync.onStatus((st) => {
  dot.dataset.status = st;
  dot.title = { saved: "All progress saved", saving: "Saving…", offline: "Offline — will save later", error: "Problem saving — see Account", idle: "" }[st];
  dot.setAttribute("aria-label", dot.title);
});
auth.onAuth((u) => { if (!u && accountsEnabled()) { sync.end({ keepLocal: true }).finally(() => { A.forgetPerson(); store.load(null); updateShell(); go("/login"); }); } });

// "/" jumps to search from anywhere (unless typing).
document.addEventListener("keydown", (e) => {
  if (e.key !== "/" || e.metaKey || e.ctrlKey || e.altKey || e.target.closest?.("input, textarea, select, [contenteditable]")) return;
  if (document.body.classList.contains("in-exam")) return;
  e.preventDefault();
  if (location.hash.startsWith("#/search")) document.querySelector("main input[type=search]")?.focus();
  else go("/search");
});

// Links in Firebase's emails (reset password, confirm email) come back as ?mode=…&oobCode=…: open the action page.
const q = new URLSearchParams(location.search);
if (q.get("mode") && q.get("oobCode")) {
  sessionStorage.setItem("n5-action", location.search);
  history.replaceState(null, "", `${location.pathname}#/action`);
}
// Back from Google's sign-in page.
const googleBack = accountsEnabled() ? auth.googleReturn() : null;

remind.watch();
updateShell();
// The kana table is small; load it before the first page so text never flips script.
const ready = [D.kanaTable().then(kana.setTable, () => {})];
if (googleBack) ready.push((async () => {
  if (auth.user()) await sync.begin(auth.user().uid).catch(() => {}); // adding Google to the logged-in account
  const to = await A.finishGoogle(googleBack);
  history.replaceState(null, "", `${location.pathname}#${to}`);
})());
else if (accountsEnabled() && auth.user()) ready.push(sync.begin(auth.user().uid).catch(() => {}));
Promise.all(ready).finally(() => {
  updateShell();
  start(render);
  watchReviewDay();
  // Check again in the background: the admin mark can be given or taken away on the server.
  const u = accountsEnabled() && auth.user();
  if (u && !auth.needsVerify()) {
    const was = adminmode.cached(u.uid);
    adminmode.check(u.uid).then((now) => { if (was !== undefined && now !== was) location.reload(); });
  }
});

if ("serviceWorker" in navigator && location.protocol !== "file:" && !/[?&]nosw\b/.test(location.search)) {
  navigator.serviceWorker.register("sw.js").catch(() => {});
}

// "Skip to content" moves focus without changing the hash route (kept out of index.html for the CSP).
document.querySelector("a.skip")?.addEventListener("click", (e) => { e.preventDefault(); document.getElementById("main")?.focus(); });

import { weeklyCard } from "../coach.js";
import { planCard } from "./home.js";
// Progress dashboard: what you've learned, how well you remember it, and when you studied.
// Charts follow docs/design-system.md: one hue per chart (validated ramps), tooltips on
// hover and focus, a legend, and a table view for every chart.
import { h, page, stat, empty, btnLink, vizTip, STATUS_LABEL, crumbs, jp, notFound } from "../ui.js";
import { DONE, STAGE_NAMES } from "../srs.js";
import * as D from "../data.js";
import * as store from "../store.js";
import * as cloud from "../cloud.js";
import * as auth from "../auth.js";
import { today } from "../util.js";
import { kanaProgress } from "./kana.js";
import { bestMock } from "./jlpt.js";

const fmtDay = new Intl.DateTimeFormat("en", { weekday: "short", day: "numeric", month: "short" });
const fmtMonth = new Intl.DateTimeFormat("en", { month: "short" });
const plural = (n, w) => `${n.toLocaleString("en")} ${w}${n === 1 ? "" : "s"}`;

export async function progress() {
  const s = store.get();
  // Keep the dashboard focused on the learner's courses. Include earlier levels when
  // placing into a later one, even if no local lesson records exist for them.
  const target = D.LEVELS[s.settings.examLevel]?.last || D.LEVELS.n5.last;
  const levels = Object.keys(D.LEVELS).filter((lv) => {
    const first = D.LEVELS[lv].first;
    return first <= target || first <= s.settings.known || Object.keys(s.lessons).some((n) => n >= first);
  });
  const courses = await Promise.all(levels.map(D.lessons));
  const lessons = courses.flat();
  const totalWords = lessons.reduce((sum, l) => sum + l.vocab.count, 0);
  const totalKanji = lessons.reduce((sum, l) => sum + l.kanji.length, 0);
  const totalGrammar = lessons.reduce((sum, l) => sum + l.grammar.length, 0);
  const c = store.counts();
  const hp = kanaProgress("h"), kp = kanaProgress("k");
  const passed = lessons.filter((l) => store.lessonDone(l.id)).length;
  const active = Object.entries(s.activity).filter(([, n]) => n > 0);
  const month = new Date(); month.setDate(month.getDate() - 29);
  const recent = active.filter(([d]) => d >= today(month)).length;
  const head = { title: "Progress", eyebrow: "Your journey so far", lead: "Everything you've learned, how well you remember it, and when you studied." };
  if (!active.length && !Object.keys(s.srs).length && !Object.keys(s.tests).length && !passed) {
    return page(head, weeklyCard(), planCard(), rewards(), empty({ title: "Nothing here yet", text: "Finish a kana unit or a lesson step and your progress will show up here.", action: btnLink("#/", "Start learning →", "primary") }));
  }
  return page(head, weeklyCard(), planCard(), rewards(),
    h("div", { class: "kpis" },
      tileLink("words", stat({ label: "Words", value: c.vocab, sub: `of ${totalWords.toLocaleString("en")} ${levels.length === 1 ? "N5 " : ""}words`, ico: "book-open", tone: "shu" })),
      tileLink("kanji", stat({ label: "Kanji", value: c.kanji, sub: `of ${totalKanji}`, ico: "pen-line", tone: "ai" })),
      tileLink("grammar", stat({ label: "Grammar", value: c.grammar, sub: `of ${totalGrammar} points`, ico: "list-checks", tone: "matcha" })),
      stat({ label: s.settings.known ? "Lessons done" : "Lessons passed", value: passed, sub: `of ${lessons.length}`, ico: "train-front" }),
      stat({ label: "Kana units", value: hp.done + kp.done, sub: `of ${hp.total + kp.total}`, ico: "languages" }),
      stat({ label: "Study days", value: active.length, sub: `${recent} in the last 30 days`, ico: "calendar-days" })),
    heatCard(s.activity),
    h("div", { class: "viz-two" }, memoryCard(s.srs), lessonsCard(courses[0])),
    courses.slice(1).map((ls) => lessonsCard(ls, `${ls[0].level} lessons`)),
    testsCard());
}

/* ---------- when you studied: calendar heatmap ---------- */

const level = (n) => (n <= 0 ? 0 : n < 5 ? 1 : n < 15 ? 2 : n < 40 ? 3 : 4);

function heatCard(activity) {
  const WEEKS = 20;
  const now = new Date(); now.setHours(12, 0, 0, 0);
  const start = new Date(now); start.setDate(now.getDate() - ((now.getDay() + 6) % 7) - (WEEKS - 1) * 7);
  const grid = h("div", { class: "heat", role: "group", "aria-label": `Study activity over the last ${WEEKS} weeks` });
  const rows = [];
  let lastMonth = -1, lastLabel = -9, total = 0;
  for (let w = 0; w < WEEKS; w++) {
    const first = new Date(start); first.setDate(start.getDate() + w * 7);
    const label = first.getMonth() !== lastMonth && w - lastLabel >= 3 && w < WEEKS - 1;
    grid.append(h("span", { class: "mlabel", "aria-hidden": "true" }, label ? fmtMonth.format(first) : ""));
    if (label) lastLabel = w;
    lastMonth = first.getMonth();
    for (let d = 0; d < 7; d++) {
      const day = new Date(first); day.setDate(first.getDate() + d);
      const n = activity[today(day)] || 0;
      const future = day > now;
      const label = `${fmtDay.format(day)}: ${n ? plural(n, "study action") : "no study"}`;
      const cell = h("span", { class: `cell l${level(n)} ${future ? "future" : ""} ${today(day) === today() ? "today" : ""}`,
        role: future ? null : "img", "aria-label": future ? null : label, "aria-hidden": future ? "true" : null, tabindex: n ? "0" : null });
      if (!future) vizTip(cell, () => [n ? plural(n, "study action") : "No study", fmtDay.format(day)]);
      grid.append(cell);
      if (n) { rows.push([fmtDay.format(day), n]); total += n; }
    }
  }
  return h("section", { class: "card viz-card" },
    h("h2", {}, "When you studied"),
    h("p", { class: "sub" }, `${plural(rows.length, "day")} with study in the last ${WEEKS} weeks · ${plural(total, "study action")} (answers, reviews and finished steps).`),
    h("div", { class: "heat-wrap" },
      h("div", { class: "heat-days", "aria-hidden": "true" }, ["Mon", "", "Wed", "", "Fri", "", "Sun"].map((d) => h("span", {}, d))),
      grid),
    h("ul", { class: "legend", "aria-label": "Legend" },
      h("li", {}, "Less"), [0, 1, 2, 3, 4].map((l) => h("li", {}, h("span", { class: `sw l${l}`, "aria-hidden": "true" }), h("span", { class: "visually-hidden" }, ["none", "1–4", "5–14", "15–39", "40 or more"][l]))), h("li", {}, "More")),
    tableView(["Day", "Study actions"], rows.reverse(), "No study days in this period yet."));
}

/* ---------- how well you remember: spaced-review stages ---------- */

const GROUPS = [["New", [1, 2], "a few hours to a day"], ["Learning", [3, 4], "1–2 days"], ["Familiar", [5, 6], "1–2 weeks"], ["Strong", [7, 8], "1–4 months"], ["Mastered", [9], "no more reviews"]];

function memoryCard(srs) {
  const items = Object.values(srs);
  const counts = GROUPS.map(([name, st]) => items.filter((it) => st.includes(it.s)).length);
  const due = store.dueKeys().length;
  const segs = counts.map((n, i) => n ? vizTip(h("span", { class: `s${i + 1}`, style: `flex:${n} 1 0;--n:${i}`, tabindex: "0", role: "img", "aria-label": `${GROUPS[i][0]}: ${plural(n, "item")}` }),
    () => [plural(n, "item"), `${GROUPS[i][0]} · next review in ${GROUPS[i][2]}`]) : null);
  return h("section", { class: "card viz-card" },
    h("h2", {}, "How well you remember"),
    h("p", { class: "sub" }, items.length ? `${plural(items.length, "item")} in your reviews · ${due ? `${due} due now` : "none due now"}.` : "Items join your reviews when you finish a lesson step or kana unit."),
    items.length ? h("div", { class: "seg-bar" }, segs) : h("div", { class: "seg-bar" }, h("span", { style: "flex:1;background:var(--paper-2)" })),
    h("ul", { class: "legend", "aria-label": "Legend" }, GROUPS.map(([name], i) => h("li", {}, h("span", { class: `sw s${i + 1}`, "aria-hidden": "true" }), `${name} ${counts[i]}`))),
    tableView(["Stage", "Items", "Next review"], GROUPS.map(([name, , wait], i) => [name, counts[i], wait])),
    due ? h("div", { class: "row" }, btnLink("#/reviews", `Review ${due} now →`, "primary small")) : null);
}

/* ---------- lessons: status grid ---------- */

function lessonsCard(lessons, title = "N5 lessons") {
  const st = lessons.map((l) => store.lessonStatus(l.id));
  const n = (k) => st.filter((x) => x === k).length;
  return h("section", { class: "card viz-card" },
    h("h2", {}, title),
    h("p", { class: "sub" }, `${n("passed") + n("mastered")} of ${lessons.length} passed${n("mastered") ? ` · ${n("mastered")} mastered (90%+ on the test)` : ""}${n("skipped") ? ` · ${n("skipped")} studied before` : ""}.`),
    h("div", { class: "mastery" }, lessons.map((l, i) => vizTip(h("a", { class: st[i], href: `#/lesson/${l.id}`, "aria-label": `Lesson ${l.id}, ${l.theme}: ${STATUS_LABEL[st[i]]}` }, l.id),
      () => [`Lesson ${l.id} · ${STATUS_LABEL[st[i]]}`, l.theme]))),
    h("ul", { class: "legend", "aria-label": "Legend" }, ["new", "started", "skipped", "passed", "mastered"].filter((k) => k !== "skipped" || n(k)).map((k) => h("li", {}, h("span", { class: `sw st-${k}`, "aria-hidden": "true" }), `${STATUS_LABEL[k]} ${n(k)}`))),
    tableView(["Lesson", "Theme", "Status", "Best test"], lessons.map((l, i) => [l.id, l.theme, STATUS_LABEL[st[i]], store.get().lessons[l.id]?.scores?.test != null ? `${store.get().lessons[l.id].scores.test}%` : "—"])));
}

/* ---------- tests: best scores against the pass mark ---------- */

function testsCard() {
  const rows = Array.from({ length: D.LAST_LESSON / 5 }, (_, i) => i + 1).filter((k) => k <= 5 || store.testInfo(`cp${k}`)).map((k) => ({ name: `Checkpoint ${k}`, t: store.testInfo(`cp${k}`), href: `#/checkpoint/${k}` }));
  const mocks = [["n5", 80], ["n4", 90], ["n3", 95]].map(([lv, pass]) => ({
    lv, name: lv === "n5" ? "Mock exam" : `${lv.toUpperCase()} mock exam`, href: lv === "n5" ? "#/mock" : `#/${lv}/mock`,
    pass, result: bestMock(lv),
  })).filter(({ result, lv }) => lv === "n5" || result);
  const latestN3 = Object.entries(store.get().tests)
    .filter(([k]) => k.startsWith("jlpt-n3-"))
    .flatMap(([, t]) => t.history || []).sort((a, b) => b.date - a.date)[0];
  const meter = (value, ref, label) => h("div", { class: "meter", role: "img", "aria-label": label },
    h("span", { style: `width:${Math.max(0, Math.min(100, value))}%` }), h("i", { class: "ref", style: `left:${ref}%`, "aria-hidden": "true" }));
  return h("section", { class: "card viz-card" },
    h("h2", {}, "Tests"),
    h("p", { class: "sub" }, "Your best score on each checkpoint and on the JLPT mock exams."),
    h("ul", { class: "meters" },
      rows.map(({ name, t, href }) => h("li", {},
        h("a", { class: "name", href }, name),
        meter(t?.best ?? 0, 70, `${name}: ${t ? `best ${t.best}%` : "not taken"}, pass mark 70%`),
        h("span", { class: "val" }, t ? `${t.best}%` : "—"))),
      mocks.map(({ name, href, pass, result }) => h("li", {},
        h("a", { class: "name", href }, name),
        meter(((result?.best ?? 0) / 180) * 100, (pass / 180) * 100, `${name}: ${result ? `best ${result.best} of 180` : "not taken"}, pass mark ${pass} of 180`),
        h("span", { class: "val" }, result ? `${result.best}/180` : "—")))),
    h("p", { class: "ref-note" }, "Checkpoints need 70%. Mock exams need 80/180 for N5, 90/180 for N4 and 95/180 for N3, plus the minimum in each section."),
    latestN3?.reading != null ? h("p", { class: "sub" },
      `Latest N3 mock · language knowledge ${latestN3.lang}/60 · reading ${latestN3.reading}/60 · listening ${latestN3.listen}/60. Each section needs 19 points.`) : null);
}

/** A chart's data as a plain table, folded away under the chart. */
function tableView(cols, rows, none = "Nothing yet.") {
  return h("details", { class: "table-view" }, h("summary", {}, "Show as a table"),
    rows.length ? h("div", { class: "scroll" }, h("table", {},
      h("thead", {}, h("tr", {}, cols.map((c) => h("th", { scope: "col" }, c)))),
      h("tbody", {}, rows.map((r) => h("tr", {}, r.map((v) => h("td", {}, String(v)))))))) : h("p", { class: "sub" }, none));
}

/* ---------- what you've learned: #/progress/words | kanji | grammar ---------- */

const KINDS = {
  words: { t: "v", title: "Words you've learned", one: "word" },
  kanji: { t: "k", title: "Kanji you've learned", one: "kanji" },
  grammar: { t: "g", title: "Grammar you've learned", one: "grammar point" },
};

/** A progress tile that opens the list of what it counts. */
function tileLink(kind, tile) {
  return h("a", { href: `#/progress/${kind}`, class: "stat-link", "aria-label": `${tile.querySelector(".stat-label").textContent}: see the list` }, tile);
}

const lessonOf = (key) => Number(/-l(\d+)-/.exec(key)?.[1]);

/** Every word, kanji or grammar point in your reviews, by lesson, with how well you know it, for revising. */
export async function learned({ kind }) {
  const k = KINDS[kind];
  if (!k) throw notFound("There's no such list.");
  const srs = store.get().srs;
  const keys = Object.keys(srs).filter((x) => x[0] === k.t);
  const head = { title: k.title, eyebrow: "Progress", lead: `${plural(keys.length, k.one)} in your reviews. Tap one to open its lesson page and revise.` };
  if (!keys.length) return page(head, crumbs(["#/progress", "Progress"], k.title), empty({ title: "Nothing here yet", text: "Finish a lesson step and what you learned shows up here.", action: btnLink("#/", "Start learning →", "primary") }));
  const strength = (key) => STAGE_NAMES[srs[key].s] || "New";
  let rows;
  if (k.t === "k") {
    const all = new Map((await D.kanjiAll()).map((x) => [x.char, x]));
    rows = keys.map((key) => ({ key, item: all.get(key.slice(2)) })).filter((r) => r.item).map((r) => ({ ...r, n: r.item.lesson }));
  } else {
    const ns = [...new Set(keys.map(lessonOf))].filter(Boolean);
    const lists = await Promise.all(ns.map((n) => (k.t === "v" ? D.vocab(n) : D.grammar(n))));
    const byId = new Map(lists.flat().map((x) => [x.id, x]));
    rows = keys.map((key) => ({ key, item: byId.get(key.slice(2)), n: lessonOf(key) })).filter((r) => r.item);
  }
  rows.sort((a, b) => a.n - b.n);
  const filter = h("input", { type: "search", id: "learned-filter", placeholder: "Filter: a word, reading or meaning…", "aria-label": `Filter the ${k.one} list`, autocomplete: "off" });
  const line = (r) => {
    const x = r.item;
    if (k.t === "k") return h("a", { href: `#/lesson/${r.n}/kanji`, class: "learned-row" }, h("span", { class: "learned-ja big", lang: "ja" }, x.char),
      h("span", { class: "learned-en" }, x.meanings.slice(0, 3).join(", "), h("span", { class: "sub", lang: "ja" }, ` ${[...x.on, ...x.kun].slice(0, 4).join("・")}`)), h("span", { class: "learned-st" }, strength(r.key)));
    if (k.t === "g") return h("a", { href: `#/lesson/${r.n}/grammar/${x.id}`, class: "learned-row" }, h("span", { class: "learned-ja", lang: "ja" }, x.pattern),
      h("span", { class: "learned-en" }, x.title), h("span", { class: "learned-st" }, strength(r.key)));
    return h("a", { href: `#/lesson/${r.n}/vocab/${x.part || 1}`, class: "learned-row" }, h("span", { class: "learned-ja" }, jp(x.kanji || x.kana, x.kana, { tag: "span" })),
      h("span", { class: "learned-en" }, x.meaning), h("span", { class: "learned-st" }, strength(r.key)));
  };
  const text = (r) => JSON.stringify(r.item).toLowerCase();
  const list = h("div", {});
  const draw = () => {
    const q = filter.value.trim().toLowerCase();
    const shown = rows.filter((r) => !q || text(r).includes(q));
    const groups = new Map();
    for (const r of shown) groups.set(r.n, [...(groups.get(r.n) || []), r]);
    list.replaceChildren(...[...groups].map(([n, rs]) => h("section", { class: "card learned-group" },
      h("h2", {}, `Lesson ${n}`, h("span", { class: "sub" }, ` · ${D.levelOf(n).toUpperCase()} · ${rs.length}`)),
      h("div", { class: "learned-list" }, rs.map(line)))),
    shown.length ? "" : h("p", { class: "sub" }, "Nothing matches."));
  };
  filter.addEventListener("input", draw);
  draw();
  return page(head, crumbs(["#/progress", "Progress"], k.title), h("div", { class: "row learned-tools" }, filter), list);
}

export function badgeCounts(s, n5) {
  const items = Object.entries(s.srs);
  const result = {
    lessons: Object.values(s.lessons).filter(l => l.scores?.test >= 70 && l.scores.ktest >= 70).length,
    words: items.filter(([key, it]) => key.startsWith("v:") && it.s >= DONE).length,
    streak: s.bestStreak,
    stories: Object.values(s.reading).filter(r => r.done).length,
    reviews: items.reduce((sum, [, it]) => sum + (it.ok || 0), 0),
    kanji: n5.filter(k => s.srs["k:" + k.char]).length,
  };
  for (const lv of ["n5", "n4", "n3"]) {
    result[lv] = Number(Object.entries(s.tests).some(([id, t]) => id.startsWith("jlpt-" + lv + "-") && t.passed));
  }
  return result;
}

export async function badges() {
  const [list, n5] = await Promise.all([D.json("badges.json", "."), D.json("kanji.json")]);
  const totals = badgeCounts(store.get(), n5);
  const earned = list.filter(b => totals[b.metric] >= b.target);
  return page("Badges", crumbs(["#/progress", "Progress"], "Badges"),
    h("p", { class: "sub" }, earned.length + " of " + list.length + " earned"),
    h("ul", { class: "cards" }, list.map(b => {
      const n = totals[b.metric], done = n >= b.target;
      return h("li", { class: "card" },
        h("p", { class: "eyebrow" }, done ? "★ Earned" : n + " of " + b.target),
        h("strong", {}, b.title));
    })));
}

export async function league() {
  const uid = auth.user()?.uid;
  const trail = crumbs(["#/progress", "Progress"], "Weekly league");
  if (!uid || store.settings().league?.name !== cloud.leagueName(uid)) {
    return page("Weekly league", trail, btnLink(uid ? "#/settings" : "#/login", uid ? "Join in Settings" : "Log in to join"));
  }
  try {
    const board = await cloud.leaderboard(uid, store.get());
    return page("Weekly league", trail,
      h("p", { class: "sub" }, "Week of " + board.week + " · Top 30 · Equal scores share a rank"),
      h("h2", {}, "Your rank #" + board.rank + " · " + board.score + " XP"),
      h("ol", { class: "cards" }, board.players.map(p =>
        h("li", { class: "card" }, "#" + (1 + board.players.filter(x => x.xp > p.xp).length) + " ",
          h("strong", {}, p.name + (p.mine ? " (you)" : "")), " · " + p.xp + " XP"))));
  } catch {
    return page("Weekly league", trail, h("p", {}, "The leaderboard is unavailable. Your XP is still saved locally. Try again later."));
  }
}

function rewards() {
  return h("div", { class: "row" }, btnLink("#/progress/badges", "Badges", "ghost"),
    store.settings().league ? btnLink("#/progress/league", "Weekly league", "ghost") : null);
}

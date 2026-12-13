// Progress dashboard: what you've learned, how well you remember it, and when you studied.
// Charts follow docs/design-system.md: one hue per chart (validated ramps), tooltips on
// hover and focus, a legend, and a table view for every chart.
import { h, page, stat, empty, btnLink, vizTip, STATUS_LABEL } from "../ui.js";
import * as D from "../data.js";
import * as store from "../store.js";
import { today } from "../util.js";
import { kanaProgress } from "./kana.js";
import { bestMock } from "./jlpt.js";

const TOTAL = { vocab: 1027, kanji: 120, grammar: 134 };
const fmtDay = new Intl.DateTimeFormat("en", { weekday: "short", day: "numeric", month: "short" });
const fmtMonth = new Intl.DateTimeFormat("en", { month: "short" });
const plural = (n, w) => `${n.toLocaleString("en")} ${w}${n === 1 ? "" : "s"}`;

export async function progress() {
  const [lessons, n4] = await Promise.all([D.lessons(), D.lessons("n4")]);
  const s = store.get();
  const n4Started = n4.some((l) => s.lessons[l.id]);
  const c = store.counts();
  const hp = kanaProgress("h"), kp = kanaProgress("k");
  const passed = lessons.filter((l) => store.lessonDone(l.id)).length;
  const active = Object.entries(s.activity).filter(([, n]) => n > 0);
  const month = new Date(); month.setDate(month.getDate() - 29);
  const recent = active.filter(([d]) => d >= today(month)).length;
  const head = { title: "Progress", eyebrow: "Your journey so far", lead: "Everything you've learned, how well you remember it, and when you studied." };
  if (!active.length && !Object.keys(s.srs).length && !Object.keys(s.tests).length) {
    return page(head, empty({ title: "Nothing here yet", text: "Finish a kana unit or a lesson step and your progress will show up here.", action: btnLink("#/", "Start learning →", "primary") }));
  }
  return page(head,
    h("div", { class: "kpis" },
      stat({ label: "Words", value: c.vocab, sub: `of ${TOTAL.vocab.toLocaleString("en")} N5 words`, ico: "book-open", tone: "shu" }),
      stat({ label: "Kanji", value: c.kanji, sub: `of ${TOTAL.kanji}`, ico: "pen-line", tone: "ai" }),
      stat({ label: "Grammar", value: c.grammar, sub: `of ${TOTAL.grammar} points`, ico: "list-checks", tone: "matcha" }),
      stat({ label: "Lessons passed", value: passed, sub: "of 25", ico: "train-front" }),
      stat({ label: "Kana units", value: hp.done + kp.done, sub: `of ${hp.total + kp.total}`, ico: "languages" }),
      stat({ label: "Study days", value: active.length, sub: `${recent} in the last 30 days`, ico: "calendar-days" })),
    heatCard(s.activity),
    h("div", { class: "viz-two" }, memoryCard(s.srs), lessonsCard(lessons)),
    n4Started ? lessonsCard(n4, "N4 lessons") : null,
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
    tableView(["Lesson", "Theme", "Status", "Best test"], lessons.map((l, i) => [l.id, l.theme, STATUS_LABEL[st[i]], store.lesson(l.id).scores.test != null ? `${store.lesson(l.id).scores.test}%` : "—"])));
}

/* ---------- tests: best scores against the pass mark ---------- */

function testsCard() {
  const rows = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].filter((k) => k <= 5 || store.testInfo(`cp${k}`)).map((k) => ({ name: `Checkpoint ${k}`, t: store.testInfo(`cp${k}`), href: `#/checkpoint/${k}` }));
  const mock = bestMock();
  const mock4 = bestMock("n4");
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
      h("li", {},
        h("a", { class: "name", href: "#/mock" }, "Mock exam"),
        meter(mock ? (mock.best / 180) * 100 : 0, (80 / 180) * 100, `Mock exam: ${mock ? `best ${mock.best} of 180` : "not taken"}, pass mark 80 of 180`),
        h("span", { class: "val" }, mock ? `${mock.best}/180` : "—")),
      mock4 ? h("li", {},
        h("a", { class: "name", href: "#/n4/mock" }, "N4 mock exam"),
        meter((mock4.best / 180) * 100, (90 / 180) * 100, `N4 mock exam: best ${mock4.best} of 180, pass mark 90 of 180`),
        h("span", { class: "val" }, `${mock4.best}/180`)) : null),
    h("p", { class: "ref-note" }, "Pass mark: 70% for checkpoints, 80 of 180 for the mock exam"));
}

/** A chart's data as a plain table, folded away under the chart. */
function tableView(cols, rows, none = "Nothing yet.") {
  return h("details", { class: "table-view" }, h("summary", {}, "Show as a table"),
    rows.length ? h("div", { class: "scroll" }, h("table", {},
      h("thead", {}, h("tr", {}, cols.map((c) => h("th", { scope: "col" }, c)))),
      h("tbody", {}, rows.map((r) => h("tr", {}, r.map((v) => h("td", {}, String(v)))))))) : h("p", { class: "sub" }, none));
}

import { h, fill, page, btnLink, link, chip, bar, ring, station, icon, crumbs, STATUS_LABEL } from "../ui.js";
import * as D from "../data.js";
import * as store from "../store.js";
import { steps, nextStep } from "./lesson.js";
import { fmtDuration, pct } from "../util.js";
import { nextDue } from "../srs.js";
import { kanaProgress } from "./kana.js";
import { bestMock } from "./jlpt.js";
import { accountsEnabled } from "../config.js";
import * as auth from "../auth.js";
import { nextExamDates, makePlan, iso, parseIso } from "../plan.js";

/** The single most useful thing to do next on a line (N5 by default; lessons tell which). */
export function recommend(lessons) {
  const lv = D.levelOf(lessons[0]?.id || 1);
  for (const l of lessons) {
    const st = store.lessonStatus(l.id);
    if (st !== "passed" && st !== "mastered") {
      const s = nextStep(l) || { href: `#/lesson/${l.id}/test`, title: "Lesson test" };
      return { href: s.href, title: `Lesson ${l.id}: ${s.title}`, sub: l.theme, no: l.id, lesson: l.id };
    }
    if (l.checkpointAfter && !store.testInfo(`cp${l.id / 5}`)?.passed) {
      return { href: `#/checkpoint/${l.id / 5}`, title: `Checkpoint test ${l.id / 5}`, sub: `Lessons ${l.id - 4}–${l.id}`, no: `C${l.id / 5}` };
    }
  }
  if (lv === "n4") return bestMock("n4")?.passed ? { href: "#/reviews", title: "Keep reviewing", sub: "N4 complete: keep your words and kanji fresh", no: "✓" }
    : { href: "#/n4/mock", title: "JLPT N4 mock exam", sub: "The full exam format, timing and scoring", no: "試" };
  if (!bestMock()?.passed) return { href: "#/mock", title: "JLPT N5 mock exam", sub: "The full exam format, timing and scoring", no: "試" };
  return { href: "#/n4", title: "On to N4", sub: "N5 complete: start lesson 26", no: "N4" };
}

/* ---------- home: dashboard + the route of levels ---------- */

const LEVELS = [
  { id: "n3", name: "N3", title: "Intermediate", desc: "The bridge to real Japanese: headlines and natural speed. About 3,750 words." },
  { id: "n2", name: "N2", title: "Upper intermediate", desc: "Work and university level. About 6,000 words and 1,000 kanji." },
  { id: "n1", name: "N1", title: "Advanced", desc: "Complex texts and fast speech. About 10,000 words and 2,000 kanji." },
];

function greeting() {
  const hr = new Date().getHours();
  return hr >= 5 && hr < 11 ? ["おはよう", "Good morning"] : hr >= 11 && hr < 18 ? ["こんにちは", "Good afternoon"] : ["こんばんは", "Good evening"];
}

/** Landing page: what to do now, and every level as a line on the route map. */
export async function levels() {
  const [lessons, n4] = await Promise.all([D.lessons(), D.lessons("n4")]);
  const n4Passed = n4.filter((l) => ["passed", "mastered"].includes(store.lessonStatus(l.id))).length;
  const startedN4 = n4.some((l) => store.get().lessons[l.id]);
  const hp = kanaProgress("h"), kp = kanaProgress("k");
  const kanaDone = hp.done + kp.done, kanaTotal = hp.total + kp.total;
  const passedLessons = lessons.filter((l) => ["passed", "mastered"].includes(store.lessonStatus(l.id))).length;
  const startedN5 = lessons.some((l) => store.get().lessons[l.id]);
  const due = store.dueKeys().length;
  const nd = nextDue(store.get().srs, Date.now());
  const rec = startedN4 && passedLessons === lessons.length ? recommend(n4) : recommend(lessons);
  const recLine = startedN4 && passedLessons === lessons.length ? "n4" : "n5";
  const [jaHi, enHi] = greeting();
  const name = accountsEnabled() && auth.user()?.name ? auth.user().name.trim().split(/\s+/)[0] : "";
  const nextKana = !hp.done || hp.done < hp.total ? "h" : "k";

  const cont = startedN5
    ? { eyebrow: `Continue on the ${recLine.toUpperCase()} line`, title: rec.title, sub: rec.sub, href: rec.href, plate: station(recLine, rec.no, "lg"), glyph: "道", cta: "Continue →" }
    : kanaDone && kanaDone < kanaTotal
      ? { eyebrow: "Continue the kana course", title: nextKana === "h" ? "Hiragana" : "Katakana", sub: `${kanaDone} of ${kanaTotal} units passed`, href: `#/kana/${nextKana}`, plate: station("kana", kanaDone + 1, "lg"), glyph: nextKana === "h" ? "あ" : "ア", cta: "Continue →" }
      : { eyebrow: "Start here", title: kanaDone ? "Start the N5 course" : "Learn hiragana first", sub: kanaDone ? "Lesson 1 is waiting: greetings, names and jobs." : "The first Japanese alphabet, five sounds at a time, with audio and typing practice.", href: kanaDone ? "#/n5" : "#/kana/h", plate: station(kanaDone ? "n5" : "kana", 1, "lg"), glyph: kanaDone ? "道" : "あ", cta: "Let's go →" };

  return page({ title: [h("span", { class: "jpg", lang: "ja" }, jaHi), " ", `${enHi}${name ? `, ${name}` : ""}.`], eyebrow: new Date().toLocaleDateString("en", { weekday: "long", day: "numeric", month: "long" }), cls: "hello" },
    h("div", { class: "hero-grid" },
      h("a", { class: "card continue", href: cont.href, "data-glyph": cont.glyph },
        cont.plate,
        h("div", {},
          h("p", { class: "eyebrow" }, cont.eyebrow),
          h("p", { class: "big-title" }, cont.title),
          h("p", { class: "sub" }, cont.sub),
          h("span", { class: "btn btn-primary primary" }, h("span", { class: "lbl" }, cont.cta.replace(" →", "")), " ", h("span", { class: "arr" }, "→")))),
      h("div", { class: "card today" },
        h("div", {},
          h("p", { class: "eyebrow" }, "Reviews"),
          h("p", { class: "big" }, due ? String(due) : icon("circle-check", { size: 40, label: "All caught up" })),
          h("p", { class: "sub" }, due ? `${due === 1 ? "item is" : "items are"} due. A few minutes keeps them fresh.` : nd ? `All caught up. Next review in ${fmtDuration(nd - Date.now())}.` : "Finish a lesson step or kana unit to start your reviews."),
          due ? h("div", { class: "row" }, btnLink("#/reviews", "Review now →", "primary small")) : null),
        h("a", { class: "btn btn-block progress-btn", href: "#/progress" }, icon("chart-column", { size: 18 }), h("span", { class: "lbl" }, "See your progress"), h("span", { class: "arr", "aria-hidden": "true" }, "→")))),
    planCard(25 - passedLessons),
    h("div", { class: "section-title" }, h("h2", {}, "Your route"), h("p", { class: "sub" }, "Start with kana, then ride the N5 line lesson by lesson.")),
    h("div", { class: "levels stagger" },
      h("a", { class: "card level-card kana", href: "#/kana", style: "--i:0" },
        h("div", { class: "lc-top" }, h("span", { class: "line-badge", lang: "ja" }, "あ"), h("span", { class: "lc-rail" })),
        h("span", { class: "art", lang: "ja", "aria-hidden": "true" }, "あア"),
        h("p", { class: "eyebrow" }, "Step 0 · Beginner"),
        h("p", { class: "big-title" }, "Hiragana & Katakana"),
        h("p", { class: "sub" }, "The two Japanese alphabets. 25 short units with reading, listening and typing practice."),
        h("div", { class: "lc-foot" },
          ring(kanaDone / kanaTotal, { size: 44, stroke: 9, label: `${kanaDone} of ${kanaTotal} kana units passed` }),
          h("span", { class: "lc-n" }, h("strong", {}, `${kanaDone}/${kanaTotal}`), "units passed"),
          h("span", { class: "go" }, kanaDone ? (kanaDone === kanaTotal ? "Review" : "Continue") : "Start here", icon("arrow-right", { size: 16 })))),
      h("a", { class: "card level-card n5", href: "#/n5", style: "--i:1" },
        h("div", { class: "lc-top" }, h("span", { class: "line-badge" }, "N5"), h("span", { class: "lc-rail" })),
        h("span", { class: "art", lang: "ja", "aria-hidden": "true" }, "五"),
        h("p", { class: "eyebrow" }, "Line 1 · JLPT N5"),
        h("p", { class: "big-title" }, "Basic Japanese"),
        h("p", { class: "sub" }, "25 lessons in Minna no Nihongo order: 1,027 words, 134 grammar points, 120 kanji, JLPT-style tests and full mock exams."),
        h("div", { class: "lc-foot" },
          ring(passedLessons / 25, { size: 44, stroke: 9, label: `${passedLessons} of 25 lessons passed` }),
          h("span", { class: "lc-n" }, h("strong", {}, `${passedLessons}/25`), "lessons passed"),
          h("span", { class: "go" }, startedN5 ? "Continue" : "Start N5", icon("arrow-right", { size: 16 })))),
      h("a", { class: "card level-card n4", "data-line": "n4", href: "#/n4", style: "--i:2" },
        h("div", { class: "lc-top" }, h("span", { class: "line-badge" }, "N4"), h("span", { class: "lc-rail" }), chip("New", "started")),
        h("span", { class: "art", lang: "ja", "aria-hidden": "true" }, "四"),
        h("p", { class: "eyebrow" }, "Line 2 · JLPT N4"),
        h("p", { class: "big-title" }, "Elementary Japanese"),
        h("p", { class: "sub" }, `Lessons 26–50 in Minna no Nihongo order: ${n4.reduce((a, l) => a + l.vocab.count, 0).toLocaleString("en")} words and ${n4.reduce((a, l) => a + l.grammar.length, 0)} grammar points and ${n4.reduce((a, l) => a + l.kanji.length, 0)} kanji. Checkpoints and mock exams are being added.`),
        h("div", { class: "lc-foot" },
          ring(n4Passed / n4.length, { size: 44, stroke: 9, label: `${n4Passed} of ${n4.length} lessons passed` }),
          h("span", { class: "lc-n" }, h("strong", {}, `${n4Passed}/${n4.length}`), "lessons passed"),
          h("span", { class: "go" }, startedN4 ? "Continue" : "Start N4", icon("arrow-right", { size: 16 })))),
      LEVELS.map((lv, i) => h("div", { class: "card level-card soon", "data-line": lv.id, "aria-disabled": "true", style: `--i:${i + 3}` },
        h("div", { class: "lc-top" }, h("span", { class: "line-badge" }, lv.name), h("span", { class: "lc-rail" }), chip("Coming soon", "locked")),
        h("p", { class: "eyebrow" }, `JLPT ${lv.name}`),
        h("p", { class: "big-title" }, lv.title),
        h("p", { class: "sub" }, lv.desc)))));
}

/* ---------- exam goal: countdown and pace ---------- */

const longDate = (d) => d.toLocaleDateString("en", { weekday: "short", day: "numeric", month: "long", year: "numeric" });
const shortDate = (d) => d.toLocaleDateString("en", { day: "numeric", month: "long" });

export function planCard(lessonsLeft) {
  const card = h("section", { class: "card plan", "aria-label": "Exam goal" });
  const set = (v) => { store.setSetting("examDate", v); draw(); };
  const draw = () => {
    const date = parseIso(store.get().settings.examDate);
    const p = date && makePlan(date, lessonsLeft);
    if (!p || p.past) {
      const [a, b] = nextExamDates();
      const other = h("input", { type: "date", class: "answer-input", "aria-label": "Another exam date", min: iso(new Date()),
        onchange: (e) => e.target.value && set(e.target.value) });
      return fill(card,
        h("div", { class: "plan-ico", "aria-hidden": "true" }, icon("calendar-days", { size: 26 })),
        h("div", { class: "plan-body" },
          h("p", { class: "eyebrow" }, p?.past ? "Your exam day has passed" : "Exam goal"),
          h("p", { class: "big-title" }, "Taking the JLPT N5?"),
          h("p", { class: "sub" }, "Pick your exam day for a countdown and a weekly pace that finishes the lessons with time left for mock exams. The JLPT is held on the first Sunday of July and December (dates can differ outside Japan)."),
          h("div", { class: "row" },
            [a, b].map((d) => h("button", { type: "button", class: "btn small", onclick: () => set(iso(d)) }, longDate(d))),
            h("label", { class: "plan-other" }, "or ", other))));
    }
    const msg = lessonsLeft === 0
      ? "All 25 lessons passed. Now take the mock exams, drill the もんだい types you miss, and keep up your reviews."
      : p.mocksFrom
        ? `Pace: ${p.perWeek} lesson${p.perWeek > 1 ? "s" : ""} a week to finish the ${lessonsLeft} left by ${shortDate(p.finishBy)}, then mock exams until the day.`
        : `Pace: ${p.perWeek} lesson${p.perWeek > 1 ? "s" : ""} a week to finish the ${lessonsLeft} left before the exam.`;
    return fill(card,
      h("div", { class: "plan-count" }, h("span", { class: "n" }, String(p.days)), h("span", { class: "u" }, p.days === 1 ? "day" : "days")),
      h("div", { class: "plan-body" },
        h("p", { class: "eyebrow" }, `to JLPT N5 · ${longDate(date)}`),
        h("p", { class: "plan-msg" }, msg),
        p.tight && lessonsLeft ? h("p", { class: "sub" }, icon("triangle-alert", { size: 16 }), " That's a fast pace. Do a little every day, and keep reviews short.") : null,
        h("div", { class: "row" },
          lessonsLeft ? null : btnLink("#/mock", "Mock exams →", "primary small"),
          h("button", { type: "button", class: "btn ghost small", onclick: () => set(null) }, "Change date"))));
  };
  draw();
  return card;
}

/* ---------- a line's course page (N5 or N4) ---------- */

const LINE = {
  n5: { title: "JLPT N5", eyebrow: "The N5 line · Basic Japanese", lead: "25 short lessons that follow the Minna no Nihongo order: words, then grammar, then kanji. After each lesson there's a JLPT-style test, plus spaced reviews so you don't forget." },
  n4: { title: "JLPT N4", eyebrow: "The N4 line · Elementary Japanese", lead: "Lessons 26–50 follow on from N5 in the Minna no Nihongo order: plain form, giving and receiving, conditionals, passive, causative and polite speech. Words, grammar and kanji are ready; grammar questions, checkpoints and the N4 mock exam are being added." },
};

/** Counts of learned items that belong to a level: words and grammar by id, kanji by lesson. */
function levelCounts(lv, lessons) {
  const srs = Object.keys(store.get().srs);
  const ks = new Set(lessons.flatMap((l) => l.kanji));
  return {
    vocab: srs.filter((k) => k.startsWith(`v:${lv}-`)).length,
    grammar: srs.filter((k) => k.startsWith(`g:${lv}-`)).length,
    kanji: srs.filter((k) => k.startsWith("k:") && ks.has(k.slice(2))).length,
  };
}

export const home = () => course("n5");
export const homeN4 = () => course("n4");

async function course(lv) {
  const lessons = await D.lessons(lv);
  const L = LINE[lv];
  const total = { vocab: lessons.reduce((a, l) => a + l.vocab.count, 0), grammar: lessons.reduce((a, l) => a + l.grammar.length, 0), kanji: lessons.reduce((a, l) => a + l.kanji.length, 0) };
  const s = store.get();
  const fresh = !lessons.some((l) => s.lessons[l.id]);
  const first = lessons[0].id;
  const rec = recommend(lessons);
  const due = store.dueKeys().length;
  const c = levelCounts(lv, lessons);
  const nd = nextDue(s.srs, Date.now());
  const streak = store.streak();
  const passed = lessons.filter((l) => ["passed", "mastered"].includes(store.lessonStatus(l.id))).length;

  return page({ title: L.title, eyebrow: L.eyebrow, crumbs: crumbs(["#/", "Home"], lv.toUpperCase()), cls: `course line-${lv}`,
    lead: fresh ? L.lead : null },
    fresh && lv === "n5" ? h("p", { class: "sub" }, "New to Japanese? Learn hiragana and katakana first: ", link("#/kana", "the kana course"), ".") : null,
    fresh && lv === "n4" ? h("p", { class: "sub" }, "Coming from another course? N4 assumes everything in N5: ", link("#/n5", "the N5 line"), " is there to review.") : null,
    h("div", { class: "course-top" },
      h("div", { class: "card next" },
        h("div", { class: "next-row" },
          station(lv, rec.no, "lg"),
          h("div", {},
            h("p", { class: "eyebrow" }, fresh ? "Start here" : "Up next"),
            h("p", { class: "big-title" }, rec.title),
            h("p", { class: "sub" }, rec.sub),
            btnLink(rec.href, fresh ? `Start lesson ${first} →` : "Continue →", "primary")))),
      h("div", { class: "card course-stats" },
        ring(passed / lessons.length, { size: 104, stroke: 8, label: `${passed} of ${lessons.length} lessons passed`, center: [String(passed), h("small", {}, `of ${lessons.length}`)] }),
        h("div", { class: "stat-rows" }, statRow("Words", c.vocab, total.vocab), total.kanji ? statRow("Kanji", c.kanji, total.kanji) : null, statRow("Grammar", c.grammar, total.grammar)),
        h("div", { class: "foot today-foot" + (streak ? " lit" : "") }, icon("flame", { size: 18 }), streak ? `${streak}-day streak` : "Study today to start a streak.",
          h("span", { style: "margin-left:auto" }, due ? link("#/reviews", `${due} reviews due`) : nd ? `Next review in ${fmtDuration(nd - Date.now())}` : null)))),
    h("div", { class: "section-title" }, h("h2", {}, `The ${lv.toUpperCase()} line`), h("p", { class: "sub" }, lv === "n5" ? "25 stations · 5 checkpoints · the mock exam" : "25 stations · checkpoints and the mock exam are coming")),
    pathView(lessons, rec.lesson));
}

function statRow(label, n, total) {
  return h("div", { class: "stat-row" }, h("span", {}, label), h("span", { class: "n" }, `${n}/${total}`), bar(pct(n, total), label, "thin"));
}

export function pathView(lessons, current = null) {
  const groups = [];
  for (let g = 0; g < 5; g++) groups.push(lessons.slice(g * 5, g * 5 + 5));
  const lv = D.levelOf(lessons[0].id);
  let n = 0;
  return h("ol", { class: `path ${lv}` }, groups.map((ls, g) => [
    ls.map((l) => {
      const st = store.lessonStatus(l.id);
      const all = steps(l);
      const done = all.filter((s) => store.stepDone(l.id, s.key)).length;
      const here = l.id === current;
      return h("li", { class: `node ${st} ${here ? "current" : ""}`, style: `--n:${n++}` }, h("a", { href: `#/lesson/${l.id}`, "aria-current": here ? "step" : null },
        h("span", { class: "num" }, l.id),
        h("span", { class: "info" }, h("span", { class: "t" }, l.theme, here ? h("span", { class: "here" }, "You are here") : null), h("span", { class: "sub" }, l.canDo)),
        h("span", { class: "state" }, chip(STATUS_LABEL[st], st), done && st !== "passed" && st !== "mastered" ? h("span", { class: "sub" }, `${done}/${all.length} steps`) : null)));
    }),
    ls.at(-1)?.checkpointAfter || lv === "n5" ? checkpointNode(ls.at(-1).id / 5, n++) : null,
  ]), mockNode(n, lv));
}

function checkpointNode(k, n) {
  const t = store.testInfo(`cp${k}`);
  return h("li", { class: `node test ${t?.passed ? "passed" : ""}`, style: `--n:${n}` }, h("a", { href: `#/checkpoint/${k}` },
    h("span", { class: "num" }, icon("flag", { size: 18 })),
    h("span", { class: "info" }, h("span", { class: "t" }, `Checkpoint ${k}`), h("span", { class: "sub" }, `Lessons ${k * 5 - 4}–${k * 5}: vocabulary, grammar, reading, listening`)),
    h("span", { class: "state" }, t ? chip(`Best ${t.best}%`, t.passed ? "passed" : "started") : chip("Not taken", "new"))));
}

function mockNode(n, lv = "n5") {
  const t = bestMock(lv);
  return h("li", { class: `node test mock ${t?.passed ? "passed" : ""}`, style: `--n:${n}` }, h("a", { href: lv === "n5" ? "#/mock" : `#/${lv}/mock` },
    h("span", { class: "num" }, icon("graduation-cap", { size: 22 })),
    h("span", { class: "info" }, h("span", { class: "t" }, `JLPT ${lv.toUpperCase()} mock exams`), h("span", { class: "sub" }, lv === "n5" ? "5 full exams + random: real format, timing and scoring" : "A full exam + random: real N4 format, timing and scoring")),
    h("span", { class: "state" }, t ? chip(`Best ${t.best}/180`, t.passed ? "passed" : "started") : chip("Not taken", "new"))));
}

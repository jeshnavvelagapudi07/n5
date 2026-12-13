// Beginner course: learn hiragana and katakana, unit by unit.
import { strokeButton } from "../strokes.js";
import { h, page, crumbs, btn, btnLink, chip, bar, speakBtn, notFound, icon } from "../ui.js";
import * as K from "../kanacourse.js";
import * as store from "../store.js";
import { runQuiz } from "../quiz.js";
import { pct } from "../util.js";

const script = (s) => K.SCRIPTS[s] || (() => { throw notFound("No such alphabet."); })();
const unitOf = (s, id) => script(s).units.find((u) => u.id === Number(id)) || (() => { throw notFound("No such unit."); })();
const passed = (s, id) => !!store.testInfo(K.unitKey(s, id))?.passed;
const best = (s, id) => store.testInfo(K.unitKey(s, id))?.best;
const finalKey = (s) => `kana-${s}-final`;

/** How far a learner is: units passed, characters known (in reviews). */
export function kanaProgress(s) {
  const units = K.SCRIPTS[s].units;
  const done = units.filter((u) => passed(s, u.id)).length;
  const srs = store.get().srs;
  const chars = K.learnedUpTo(s, 99).filter((k) => srs[`n:${k}`]).length;
  return { done, total: units.length, chars, totalChars: K.TOTAL_CHARS[s], final: store.testInfo(finalKey(s)) };
}
/** The next unit to study, or null when all are passed. */
function nextUnit(s) {
  return K.SCRIPTS[s].units.find((u) => !passed(s, u.id)) || null;
}

export function kanaHome() {
  return page("Hiragana & Katakana",
    crumbs(["#/", "Home"], "Kana"),
    h("p", { class: "lead" }, "Japanese uses two phonetic alphabets, called kana. Learn them first: everything else on this site is written in them."),
    h("ol", { class: "how" },
      h("li", {}, h("strong", {}, "Learn"), " a few characters at a time, with their sound."),
      h("li", {}, h("strong", {}, "Practise"), " reading them, picking them and typing them in romaji."),
      h("li", {}, h("strong", {}, "Pass the unit test"), " (80%) to unlock reviews, which bring each character back just before you'd forget it.")),
    h("div", { class: "grid-2" }, ["h", "k"].map((s) => {
      const p = kanaProgress(s), sc = K.SCRIPTS[s], nx = nextUnit(s);
      return h("a", { class: "card level-card", href: `#/kana/${s}` },
        h("p", { class: "big-kana", lang: "ja" }, s === "h" ? "あ" : "ア"),
        h("p", { class: "big-title" }, sc.name, " ", h("span", { lang: "ja", class: "sub" }, sc.jp)),
        h("p", { class: "sub" }, sc.about),
        h("div", { class: "stat-row" }, h("span", {}, "Units"), h("span", { class: "n" }, `${p.done}/${p.total}`), bar(pct(p.done, p.total), `${sc.name} units`)),
        h("p", { class: "go" }, p.done === p.total ? (p.final?.passed ? "Complete ✓ — review any time" : "Take the final test →") : p.done ? `Continue: unit ${nx.id} →` : "Start →"));
    })),
    h("a", { class: "card level-card", href: "#/kana/read" },
      h("p", { class: "eyebrow" }, "After hiragana unit 10"),
      h("p", { class: "big-title" }, "📖 Reading speed practice"),
      h("p", { class: "sub" }, "28 short passages in kana. Read them out loud against the clock and watch your speed grow."),
      h("p", { class: "go" }, "Practise reading →")),
    h("p", { class: "sub" }, "Tip: start with hiragana. Katakana is easier once you know hiragana, because the sounds and rules are the same."));
}

export function scriptPage({ s }) {
  const sc = script(s);
  const p = kanaProgress(s);
  const nx = nextUnit(s);
  return page(`${sc.name} ${sc.jp}`,
    crumbs(["#/", "Home"], ["#/kana", "Kana"], sc.name),
    h("p", { class: "lead" }, sc.about),
    h("div", { class: "stat-row wide" }, h("span", {}, "Units passed"), h("span", { class: "n" }, `${p.done}/${p.total}`), bar(pct(p.done, p.total), "Units passed")),
    nx ? h("div", { class: "row" }, btnLink(`#/kana/${s}/${nx.id}`, p.done ? `Continue: unit ${nx.id}, ${nx.title} →` : `Start unit 1: ${nx.title} →`, "primary")) : null,
    h("ol", { class: "path kana" },
      sc.units.map((u) => {
        const ok = passed(s, u.id), b = best(s, u.id);
        return h("li", { class: `node ${ok ? (b >= 90 ? "mastered" : "passed") : b != null ? "started" : "new"}` }, h("a", { href: `#/kana/${s}/${u.id}` },
          h("span", { class: "num" }, u.id),
          h("span", { class: "info" }, h("span", { class: "t" }, u.title), h("span", { class: "sub", lang: "ja" }, u.chars.length ? u.chars.slice(0, 10).join(" ") + (u.chars.length > 10 ? " …" : "") : "Reading whole words")),
          h("span", { class: "state" }, ok ? chip(`Passed ${b}%`, b >= 90 ? "mastered" : "passed") : b != null ? chip(`Best ${b}%`, "started") : chip("Not started", "new"))));
      }),
      h("li", { class: `node test mock ${p.final?.passed ? "passed" : ""}` }, h("a", { href: `#/kana/${s}/final` },
        h("span", { class: "num" }, icon("graduation-cap", { size: 22 })),
        h("span", { class: "info" }, h("span", { class: "t" }, `${sc.name} final test`), h("span", { class: "sub" }, "30 questions from every unit, 10 minutes")),
        h("span", { class: "state" }, p.final ? chip(`Best ${p.final.best}%`, p.final.passed ? "passed" : "started") : chip("Not taken", "new"))))),
    h("h2", {}, "Practice tests"),
    h("p", {}, "Ten fixed 30-question tests covering the whole alphabet. Take them after the units, and again later to check you still remember."),
    testList(s),
    h("h2", {}, "Chart"),
    chart(s));
}

/** The full table. Characters already in reviews are highlighted. */
function chart(s) {
  const srs = store.get().srs;
  const units = K.SCRIPTS[s].units.filter((u) => u.chars.length);
  const cell = (k) => h("button", { type: "button", class: `kc ${srs[`n:${k}`] ? "known" : ""}`, lang: "ja", title: K.charInfo(k).r, onclick: () => import("../tts.js").then((t) => t.say(k)) },
    h("span", { class: "k" }, k), h("span", { class: "r" }, K.charInfo(k).r));
  return h("div", { class: "chart" }, units.map((u) => h("div", { class: "chart-group" },
    h("p", { class: "eyebrow" }, `${u.id}. ${u.title}`),
    h("div", { class: `chart-row ${u.chars[0].length > 1 ? "wide" : ""}` }, u.chars.map(cell)))),
    h("p", { class: "sub" }, "Tap a character to hear it. Highlighted = learned (in your reviews)."));
}

function exampleWord(s, k) {
  const w = K.WORDS[s].find(([x]) => x.startsWith(k)) || K.WORDS[s].find(([x]) => x.includes(k));
  return w ? h("p", { class: "ex" }, h("span", { lang: "ja" }, w[0]), " ", h("span", { class: "sub" }, `${K.romajiOf(w[0])[0].replace(/'/g, "")} · ${w[1]}`)) : null;
}

export function unitPage({ s, u }) {
  const sc = script(s), unit = unitOf(s, u);
  const next = sc.units.find((x) => x.id === unit.id + 1);
  const words = K.wordsFor(s, unit.id, true).slice(0, 12);
  return page(`Unit ${unit.id}: ${unit.title}`,
    crumbs(["#/", "Home"], ["#/kana", "Kana"], [`#/kana/${s}`, sc.name], `Unit ${unit.id}`),
    h("p", { class: "notice tip" }, "💡 ", unit.note),
    unit.chars.length ? [
      h("h2", {}, "1. Learn the characters"),
      h("p", { class: "sub" }, "Say each one out loud. Tap the speaker to hear it."),
      h("ul", { class: `kana-cards ${unit.chars[0].length > 1 ? "wide" : ""}` }, unit.chars.map((k) => { let li; return li = h("li", { class: "card kana-card" },
        h("div", { class: "kana-big", lang: "ja" }, k),
        h("p", { class: "romaji" }, K.charInfo(k).r, K.charInfo(k).alt.length > 1 ? h("span", { class: "sub" }, ` (also ${K.charInfo(k).alt.slice(1).join(", ")})`) : null, " ", speakBtn(k)),
        exampleWord(s, k),
        strokeButton(k, () => li)); })),
    ] : h("ul", { class: "cards" }, words.map(([w, en]) => h("li", { class: "card word" },
      h("div", { class: "word-head" }, h("span", { lang: "ja", class: "w" }, w), speakBtn(w)),
      h("p", { class: "romaji" }, K.romajiOf(w)[0].replace(/'/g, "")), h("p", { class: "meaning" }, en)))),
    h("h2", {}, unit.chars.length ? "2. Practise" : "Practise"),
    h("p", {}, "Read, pick and type each character. Mistakes are fine here: you see the answer straight away."),
    h("div", { class: "row" }, btnLink(`#/kana/${s}/${unit.id}/practice`, "Practise →"),
      unit.chars.length ? btnLink(`#/kana/${s}/${unit.id}/write`, "Practise writing", "ghost", "pen-line") : null),
    h("h2", {}, unit.chars.length ? "3. Unit test" : "Unit test"),
    h("p", {}, "Mostly typing, with a few earlier characters mixed in. Pass with 80% to add these characters to your reviews.",
      best(s, unit.id) != null ? [" Your best: ", h("strong", {}, `${best(s, unit.id)}%`), "."] : null),
    btnLink(`#/kana/${s}/${unit.id}/test`, "Take the unit test →", "primary"),
    h("div", { class: "row pager" },
      unit.id > 1 ? btnLink(`#/kana/${s}/${unit.id - 1}`, "← Previous unit", "ghost") : btnLink(`#/kana/${s}`, `← ${sc.name}`, "ghost"),
      next ? btnLink(`#/kana/${s}/${next.id}`, "Next unit →", "ghost") : btnLink(`#/kana/${s}/final`, "Final test →", "ghost")));
}

export function unitQuiz({ s, u }, kind) {
  const sc = script(s), unit = unitOf(s, u);
  const root = h("div");
  const back = `#/kana/${s}/${unit.id}`;
  const next = sc.units.find((x) => x.id === unit.id + 1);
  const start = () => runQuiz(root, {
    title: `${sc.name} unit ${unit.id}: ${kind === "test" ? "unit test" : "practice"}`,
    questions: K.unitQuestions(s, unit.id, kind), mode: "practice", passMark: 80,
    onAnswer: (q, ok) => { if (q.srs && store.get().srs[q.srs]) store.review(q.srs, ok); },
    onDone: (res) => {
      if (kind === "test") {
        store.recordTest(K.unitKey(s, unit.id), { score: res.score, passed: res.passed });
        if (res.passed) store.learnItems(unit.chars.map((k) => `n:${k}`));
      }
    },
    onRetry: start,
    backHref: () => (kind === "test" && passed(s, unit.id) ? (next ? `#/kana/${s}/${next.id}` : `#/kana/${s}/final`) : kind === "practice" ? `#/kana/${s}/${unit.id}/test` : back),
    backText: () => (kind === "test" && passed(s, unit.id) ? (next ? `Next: unit ${next.id} →` : "Final test →") : kind === "practice" ? "Take the unit test →" : "Back to the unit"),
  });
  start();
  return page(`Unit ${unit.id}: ${kind === "test" ? "Unit test" : "Practice"}`,
    crumbs(["#/", "Home"], ["#/kana", "Kana"], [`#/kana/${s}`, sc.name], [back, `Unit ${unit.id}`], kind === "test" ? "Test" : "Practice"),
    root);
}

export function finalTest({ s }) {
  const sc = script(s);
  const root = h("div");
  const intro = () => root.replaceChildren(
    h("p", { class: "lead" }, `30 questions from every ${sc.name.toLowerCase()} unit, mostly typing. 10 minutes. Pass with 80%.`),
    store.testInfo(finalKey(s)) ? h("p", {}, `Your best: ${store.testInfo(finalKey(s)).best}%`) : null,
    btn("Start the final test →", start, "primary"));
  const start = () => runQuiz(root, {
    title: `${sc.name} final test`, questions: K.scriptTest(s), mode: "exam", timeLimit: 600, passMark: 80,
    onDone: (res) => { store.recordTest(finalKey(s), { score: res.score, passed: res.passed }); },
    onRetry: start, backHref: () => (s === "h" ? "#/kana/k" : "#/n5"), backText: () => (s === "h" ? "Go to katakana →" : "Start N5 →"),
  });
  intro();
  return page(`${sc.name} final test`, crumbs(["#/", "Home"], ["#/kana", "Kana"], [`#/kana/${s}`, sc.name], "Final test"), root);
}

/* ---------- fixed whole-alphabet tests ---------- */

export function fixedTest({ s, n }) {
  const sc = script(s);
  n = Number(n);
  if (!(n >= 1 && n <= K.FIXED_TESTS)) throw notFound(`There are tests 1 to ${K.FIXED_TESTS}.`);
  const key = `kana-${s}-t${n}`;
  const root = h("div");
  const start = () => runQuiz(root, {
    title: `${sc.name} test ${n}`, questions: K.fixedTest(s, n), mode: "practice", passMark: 80,
    onAnswer: (q, ok) => { if (q.srs && store.get().srs[q.srs]) store.review(q.srs, ok); },
    onDone: (res) => { store.recordTest(key, { score: res.score, passed: res.passed }); },
    onRetry: start,
    backHref: n < K.FIXED_TESTS ? `#/kana/${s}/test/${n + 1}` : `#/kana/${s}`, backText: n < K.FIXED_TESTS ? `Test ${n + 1} →` : `Back to ${sc.name}`,
  });
  const info = store.testInfo(key);
  root.replaceChildren(
    h("p", { class: "lead" }, `30 questions from all of ${sc.name.toLowerCase()}: characters and whole words, read, picked and typed. Test ${n} always has the same questions, so you can see yourself improve.`),
    info ? h("p", {}, "Your best: ", h("strong", {}, `${info.best}%`)) : null,
    btn(`Start test ${n} →`, start, "primary"));
  return page(`${sc.name} test ${n}`, crumbs(["#/", "Home"], ["#/kana", "Kana"], [`#/kana/${s}`, sc.name], `Test ${n}`), root);
}

export function testList(s) {
  return h("div", { class: "test-grid" }, Array.from({ length: K.FIXED_TESTS }, (_, i) => {
    const t = store.testInfo(`kana-${s}-t${i + 1}`);
    return h("a", { class: `test-tile ${t ? (t.passed ? "passed" : "started") : ""}`, href: `#/kana/${s}/test/${i + 1}` },
      h("span", { class: "t" }, `Test ${i + 1}`), h("span", { class: "sub" }, t ? `Best ${t.best}%` : "Not taken"));
  }));
}

/* ---------- reading speed ---------- */

let readingData = null;
const loadReading = async () => (readingData ||= await fetch("data/kana-reading.json").then((r) => { if (!r.ok) throw new Error(`Couldn't load the passages (${r.status}).`); return r.json(); }));
const readKey = (id) => `kread-${id}`;
const ready = (need) => ["h", "k"].every((s) => need[s] === 0 || K.SCRIPTS[s].units.filter((u) => u.id <= need[s]).every((u) => passed(s, u.id)));

export async function readingList() {
  const d = await loadReading();
  const rows = d.passages.map((p) => ({ p, need: K.unitsNeeded(p.text), info: store.testInfo(readKey(p.id)) }));
  const speeds = rows.filter((x) => x.info).map((x) => x.info.best);
  return page("Reading speed practice",
    crumbs(["#/", "Home"], ["#/kana", "Kana"], "Reading practice"),
    h("p", { class: "lead" }, "Read short passages out loud as smoothly as you can. You don't need to understand every word: the goal is to read kana quickly and without stopping."),
    h("p", {}, "Press Start, read, press Done. Your speed is measured in kana per minute. Native children read about 300; a good first goal is 60, then 100."),
    speeds.length ? h("div", { class: "card" }, h("p", { class: "eyebrow" }, "Your speed"),
      h("p", { class: "big-title" }, `Best ${Math.max(...speeds)} kana/min · ${speeds.length} passage${speeds.length > 1 ? "s" : ""} read`), speedChart()) : null,
    h("ol", { class: "path kana" }, rows.map(({ p, need, info }) => {
      const ok = ready(need);
      const req = [need.h ? `hiragana unit ${need.h}` : null, need.k ? `katakana unit ${need.k}` : null].filter(Boolean).join(" + ");
      return h("li", { class: `node ${info ? "passed" : ok ? "" : "locked"}` }, h("a", { href: `#/kana/read/${p.id}` },
        h("span", { class: "num", lang: "ja" }, p.title[0]),
        h("span", { class: "info" }, h("span", { class: "t", lang: "ja" }, p.title), h("span", { class: "sub" }, `${K.kanaCount(p.text)} kana · needs ${req}`)),
        h("span", { class: "state" }, info ? chip(`${info.best}/min`, "passed") : ok ? chip("Ready", "started") : chip("Learn more kana first", "new"))));
    })));
}

/** Speeds over time (every attempt), as a small bar chart. */
function speedChart() {
  const all = Object.entries(store.get().tests).filter(([k]) => k.startsWith("kread-"))
    .flatMap(([, t]) => t.history.map((x) => ({ date: x.date, v: x.score }))).sort((a, b) => a.date - b.date).slice(-20);
  const max = Math.max(60, ...all.map((x) => x.v));
  return h("div", { class: "speed-chart", role: "img", "aria-label": `Reading speeds of your last ${all.length} attempts: ${all.map((x) => x.v).join(", ")} kana per minute` },
    all.map((x) => h("span", { style: `height:${Math.max(4, (x.v / max) * 100)}%`, title: `${x.v} kana/min · ${new Date(x.date).toLocaleDateString()}` })));
}

export async function readingSession({ id }) {
  const d = await loadReading();
  const i = d.passages.findIndex((x) => x.id === id);
  if (i < 0) throw notFound("No such passage.");
  const p = d.passages[i], next = d.passages[i + 1];
  const root = h("div");
  const n = K.kanaCount(p.text);
  let t0 = 0, timer = null;
  const clock = h("span", { class: "timer" }, "0:00");
  const text = h("p", { class: "read-text", lang: "ja" }, p.text);
  const intro = () => {
    clearInterval(timer);
    const info = store.testInfo(readKey(p.id));
    root.replaceChildren(
      h("p", {}, `${n} kana. Read the whole passage out loud, then press Done.`, info ? [" Your best: ", h("strong", {}, `${info.best} kana/min`), "."] : null),
      h("div", { class: "card read-card blurred", "aria-hidden": "true" }, h("p", { class: "read-text", lang: "ja" }, p.text)),
      h("div", { class: "row" }, btn("Start reading →", go, "primary"), speakBtn(p.text, "Hear a native-speed model")));
  };
  const go = () => {
    t0 = performance.now();
    timer = setInterval(() => { const s = (performance.now() - t0) / 1000; clock.textContent = `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`; }, 250);
    root.replaceChildren(h("div", { class: "quiz-head" }, h("span", { class: "sub" }, "Reading… "), clock),
      h("div", { class: "card read-card" }, text),
      h("div", { class: "row" }, btn("Done ✓", done, "primary"), btn("Restart", intro, "ghost")));
    root.querySelector(".btn-primary")?.focus();
  };
  const done = () => {
    clearInterval(timer);
    const sec = Math.max(1, (performance.now() - t0) / 1000);
    const cpm = Math.round(n / (sec / 60));
    const before = store.testInfo(readKey(p.id))?.best;
    store.recordTest(readKey(p.id), { score: cpm, passed: true, seconds: Math.round(sec) });
    root.replaceChildren(
      h("div", { class: "results" },
        h("h2", { tabindex: "-1" }, `${cpm} kana per minute`),
        h("p", {}, `${n} kana in ${Math.round(sec)} seconds.`, before ? (cpm > before ? ` New best! (was ${before})` : ` Your best is ${before}.`) : ""),
        h("p", { class: "sub" }, cpm < 40 ? "Good start. Read it again: the second time is always faster." : cpm < 100 ? "Nice and steady. Try the next passage, then come back to this one later." : "Fast! You're reading kana fluently."),
        h("details", {}, h("summary", {}, "What does it mean? (English)"), h("p", {}, p.en)),
        h("div", { class: "row" }, btn("Read it again", intro), next ? btnLink(`#/kana/read/${next.id}`, "Next passage →", "primary") : btnLink("#/kana/read", "All passages", "primary"))));
    root.querySelector("h2").focus();
  };
  window.addEventListener("hashchange", () => clearInterval(timer), { once: true });
  intro();
  return page(p.title, crumbs(["#/", "Home"], ["#/kana", "Kana"], ["#/kana/read", "Reading practice"], p.title), root);
}

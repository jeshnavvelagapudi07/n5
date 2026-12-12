// Beginner course: learn hiragana and katakana, unit by unit.
import { h, page, crumbs, btn, btnLink, chip, bar, speakBtn, notFound } from "../ui.js";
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
    h("ol", { class: "path" },
      sc.units.map((u) => {
        const ok = passed(s, u.id), b = best(s, u.id);
        return h("li", { class: `node ${ok ? (b >= 90 ? "mastered" : "passed") : b != null ? "started" : "new"}` }, h("a", { href: `#/kana/${s}/${u.id}` },
          h("span", { class: "num" }, u.id),
          h("span", { class: "info" }, h("span", { class: "t" }, u.title), h("span", { class: "sub", lang: "ja" }, u.chars.length ? u.chars.slice(0, 10).join(" ") + (u.chars.length > 10 ? " …" : "") : "Reading whole words")),
          h("span", { class: "state" }, ok ? chip(`Passed ${b}%`, b >= 90 ? "mastered" : "passed") : b != null ? chip(`Best ${b}%`, "started") : chip("Not started", "new"))));
      }),
      h("li", { class: `node test mock ${p.final?.passed ? "passed" : ""}` }, h("a", { href: `#/kana/${s}/final` },
        h("span", { class: "num" }, "🎓"),
        h("span", { class: "info" }, h("span", { class: "t" }, `${sc.name} final test`), h("span", { class: "sub" }, "30 questions from every unit, 10 minutes")),
        h("span", { class: "state" }, p.final ? chip(`Best ${p.final.best}%`, p.final.passed ? "passed" : "started") : chip("Not taken", "new"))))),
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
      h("p", { class: "sub" }, "Say each one out loud. Tap 🔊 to hear it."),
      h("ul", { class: `kana-cards ${unit.chars[0].length > 1 ? "wide" : ""}` }, unit.chars.map((k) => h("li", { class: "card kana-card" },
        h("div", { class: "kana-big", lang: "ja" }, k),
        h("p", { class: "romaji" }, K.charInfo(k).r, K.charInfo(k).alt.length > 1 ? h("span", { class: "sub" }, ` (also ${K.charInfo(k).alt.slice(1).join(", ")})`) : null, " ", speakBtn(k)),
        exampleWord(s, k)))),
    ] : h("ul", { class: "cards" }, words.map(([w, en]) => h("li", { class: "card word" },
      h("div", { class: "word-head" }, h("span", { lang: "ja", class: "w" }, w), speakBtn(w)),
      h("p", { class: "romaji" }, K.romajiOf(w)[0].replace(/'/g, "")), h("p", { class: "meaning" }, en)))),
    h("h2", {}, unit.chars.length ? "2. Practise" : "Practise"),
    h("p", {}, "Read, pick and type each character. Mistakes are fine here: you see the answer straight away."),
    btnLink(`#/kana/${s}/${unit.id}/practice`, "Practise →"),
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

import { h, page, btnLink, link, chip, bar, STATUS_LABEL } from "../ui.js";
import * as D from "../data.js";
import * as store from "../store.js";
import { steps, nextStep } from "./lesson.js";
import { fmtDuration, pct } from "../util.js";
import { nextDue } from "../srs.js";
import { kanaProgress } from "./kana.js";
import { bestMock } from "./jlpt.js";
import { crumbs } from "../ui.js";

const TOTAL = { vocab: 1027, kanji: 120, grammar: 134 };

/** The single most useful thing to do next. */
export function recommend(lessons) {
  for (const l of lessons) {
    const st = store.lessonStatus(l.id);
    if (st !== "passed" && st !== "mastered") {
      const s = nextStep(l) || { href: `#/lesson/${l.id}/test`, title: "Lesson test" };
      return { href: s.href, title: `Lesson ${l.id}: ${s.title}`, sub: l.theme };
    }
    if (l.checkpointAfter && !store.testInfo(`cp${l.id / 5}`)?.passed) {
      return { href: `#/checkpoint/${l.id / 5}`, title: `Checkpoint test ${l.id / 5}`, sub: `Lessons ${l.id - 4}–${l.id}` };
    }
  }
  if (!bestMock()?.passed) return { href: "#/mock", title: "JLPT N5 mock exam", sub: "The full exam format, timing and scoring" };
  return { href: "#/reviews", title: "Keep reviewing", sub: "N5 complete — N4 is coming" };
}

export async function home() {
  const lessons = await D.lessons();
  const s = store.get();
  const fresh = !Object.keys(s.lessons).length && !Object.keys(s.tests).length;
  const rec = recommend(lessons);
  const due = store.dueKeys().length;
  const c = store.counts();
  const nd = nextDue(s.srs, Date.now());
  const streak = store.streak();

  return page("JLPT N5",
    crumbs(["#/", "Home"], "N5"),
    fresh ? h("div", { class: "intro" },
      h("p", { class: "lead" }, "25 short lessons that follow the Minna no Nihongo order: words, then grammar, then kanji. After each lesson there's a JLPT-style test, plus spaced reviews so you don't forget."),
      h("p", { class: "sub" }, "New to Japanese? Learn hiragana and katakana first: ", link("#/kana", "the kana course"), ".")) : null,
    h("div", { class: "dash" },
      h("div", { class: "card next" }, h("p", { class: "eyebrow" }, fresh ? "Start here" : "Up next"),
        h("p", { class: "big-title" }, rec.title), h("p", { class: "sub" }, rec.sub), btnLink(rec.href, fresh ? "Start lesson 1 →" : "Continue →", "primary")),
      h("div", { class: "card" }, h("p", { class: "eyebrow" }, "Reviews"),
        h("p", { class: "big-title" }, due ? `${due} due` : "All caught up ✓"),
        h("p", { class: "sub" }, due ? "A few minutes a day keeps words from slipping." : nd ? `Next review in ${fmtDuration(nd - Date.now())}.` : "Finish a lesson step to add items."),
        due ? btnLink("#/reviews", "Start reviews →", "primary") : null),
      h("div", { class: "card stats" }, h("p", { class: "eyebrow" }, "Progress"),
        stat("Words", c.vocab, TOTAL.vocab), stat("Kanji", c.kanji, TOTAL.kanji), stat("Grammar", c.grammar, TOTAL.grammar),
        h("p", { class: "sub" }, streak ? `🔥 ${streak}-day streak` : "Study today to start a streak."))),
    h("h2", {}, "The N5 path"),
    pathView(lessons));
}

function stat(label, n, total) {
  return h("div", { class: "stat-row" }, h("span", {}, label), h("span", { class: "n" }, `${n}/${total}`), bar(pct(n, total), label));
}

export function pathView(lessons) {
  const groups = [];
  for (let g = 0; g < 5; g++) groups.push(lessons.slice(g * 5, g * 5 + 5));
  return h("ol", { class: "path" }, groups.map((ls, g) => [
    ls.map((l) => {
      const st = store.lessonStatus(l.id);
      const all = steps(l);
      const done = all.filter((s) => store.stepDone(l.id, s.key)).length;
      return h("li", { class: `node ${st}` }, h("a", { href: `#/lesson/${l.id}` },
        h("span", { class: "num" }, l.id),
        h("span", { class: "info" }, h("span", { class: "t" }, l.theme), h("span", { class: "sub" }, l.canDo)),
        h("span", { class: "state" }, chip(STATUS_LABEL[st], st), done && st !== "passed" && st !== "mastered" ? h("span", { class: "sub" }, ` ${done}/${all.length}`) : null)));
    }),
    checkpointNode(g + 1),
  ]), mockNode());
}

function checkpointNode(k) {
  const t = store.testInfo(`cp${k}`);
  return h("li", { class: `node test ${t?.passed ? "passed" : ""}` }, h("a", { href: `#/checkpoint/${k}` },
    h("span", { class: "num" }, "✓"), h("span", { class: "info" }, h("span", { class: "t" }, `Checkpoint ${k}`), h("span", { class: "sub" }, `Lessons ${k * 5 - 4}–${k * 5}: vocabulary, grammar, reading, listening`)),
    h("span", { class: "state" }, t ? chip(`Best ${t.best}%`, t.passed ? "passed" : "started") : chip("Not taken", "new"))));
}

function mockNode() {
  const t = bestMock();
  return h("li", { class: `node test mock ${t?.passed ? "passed" : ""}` }, h("a", { href: "#/mock" },
    h("span", { class: "num" }, "🎓"), h("span", { class: "info" }, h("span", { class: "t" }, "JLPT N5 mock exams"), h("span", { class: "sub" }, "5 full exams + random: real format, timing and scoring")),
    h("span", { class: "state" }, t ? chip(`Best ${t.best}/180`, t.passed ? "passed" : "started") : chip("Not taken", "new"))));
}

const LEVELS = [
  { id: "n4", name: "N4", desc: "Everyday conversations, plain form, more kanji. About 1,500 words and 300 kanji." },
  { id: "n3", name: "N3", desc: "Bridge to real Japanese: newspapers headlines, natural speed. About 3,750 words." },
  { id: "n2", name: "N2", desc: "Work and university level. About 6,000 words and 1,000 kanji." },
  { id: "n1", name: "N1", desc: "Advanced: complex texts and fast speech. About 10,000 words and 2,000 kanji." },
];

/** Landing page: choose what to study. */
export async function levels() {
  const lessons = await D.lessons();
  const hp = kanaProgress("h"), kp = kanaProgress("k");
  const kanaDone = hp.done + kp.done, kanaTotal = hp.total + kp.total;
  const passedLessons = lessons.filter((l) => ["passed", "mastered"].includes(store.lessonStatus(l.id))).length;
  const startedN5 = Object.keys(store.get().lessons).length > 0;
  const due = store.dueKeys().length;
  const rec = recommend(lessons);
  const cont = startedN5 ? { href: rec.href, title: rec.title } : kanaDone && kanaDone < kanaTotal ? { href: "#/kana", title: "Kana course" } : null;
  return page("What do you want to learn?",
    h("p", { class: "lead" }, "Pick a level. Start with kana if you're new to Japanese, then work through N5 lesson by lesson."),
    cont || due ? h("div", { class: "row" },
      cont ? btnLink(cont.href, `Continue: ${cont.title} →`, "primary") : null,
      due ? btnLink("#/reviews", `${due} reviews due →`) : null) : null,
    h("div", { class: "levels" },
      h("a", { class: "card level-card kana", href: "#/kana" },
        h("p", { class: "eyebrow" }, "Step 0 · Beginner"),
        h("p", { class: "level-name", lang: "ja" }, "あ ア"),
        h("p", { class: "big-title" }, "Hiragana & Katakana"),
        h("p", { class: "sub" }, "The two Japanese alphabets. Learn them first: 25 short units with reading, listening and typing practice."),
        h("div", { class: "stat-row" }, h("span", {}, "Units"), h("span", { class: "n" }, `${kanaDone}/${kanaTotal}`), bar(pct(kanaDone, kanaTotal), "Kana units")),
        h("p", { class: "go" }, kanaDone ? (kanaDone === kanaTotal ? "Done ✓ — review" : "Continue →") : "Start here →")),
      h("a", { class: "card level-card n5", href: "#/n5" },
        h("p", { class: "eyebrow" }, "Level 1 · JLPT N5"),
        h("p", { class: "level-name" }, "N5"),
        h("p", { class: "big-title" }, "Basic Japanese"),
        h("p", { class: "sub" }, "25 lessons in Minna no Nihongo order: 1,027 words, 134 grammar points, 120 kanji, JLPT-style tests and a full mock exam."),
        h("div", { class: "stat-row" }, h("span", {}, "Lessons"), h("span", { class: "n" }, `${passedLessons}/25`), bar(pct(passedLessons, 25), "N5 lessons")),
        h("p", { class: "go" }, startedN5 ? "Continue →" : "Start N5 →")),
      LEVELS.map((lv) => h("div", { class: "card level-card soon", "aria-disabled": "true" },
        h("p", { class: "eyebrow" }, "Coming soon"),
        h("p", { class: "level-name" }, lv.name),
        h("p", { class: "sub" }, lv.desc)))));
}

import { h, page, btnLink, link, chip, bar, STATUS_LABEL } from "../ui.js";
import * as D from "../data.js";
import * as store from "../store.js";
import { steps, nextStep } from "./lesson.js";
import { fmtDuration, pct } from "../util.js";
import { nextDue } from "../srs.js";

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
  if (!store.testInfo("mock1")?.passed) return { href: "#/mock", title: "N5 mock exam", sub: "The full JLPT N5 format" };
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

  return page(fresh ? "Learn Japanese from zero to JLPT N5" : "Welcome back",
    fresh ? h("div", { class: "hero" },
      h("p", { class: "lead" }, "25 short lessons that follow the Minna no Nihongo order: words, then grammar, then kanji. After each lesson there's a JLPT-style test, plus spaced reviews so you don't forget."),
      h("p", { class: "sub" }, "No account needed: your progress is saved in this browser. You can export it from Settings.")) : null,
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
  return h("div", { class: "stat" }, h("span", {}, label), h("span", { class: "n" }, `${n}/${total}`), bar(pct(n, total), label));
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
  const t = store.testInfo("mock1");
  return h("li", { class: `node test mock ${t?.passed ? "passed" : ""}` }, h("a", { href: "#/mock" },
    h("span", { class: "num" }, "🎓"), h("span", { class: "info" }, h("span", { class: "t" }, "N5 mock exam"), h("span", { class: "sub" }, "Full JLPT N5 format and timing")),
    h("span", { class: "state" }, t ? chip(`Best ${t.best}/180`, t.passed ? "passed" : "started") : chip("Not taken", "new"))));
}

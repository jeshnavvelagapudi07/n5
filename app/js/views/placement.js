// Placement test (#/placement): finds where a new learner should start. One stage per
// five lessons (1–5, 6–10 … 71–75), five questions each: two word meanings and three questions from
// those lessons' own tests. Pass a stage (4 of 5) to go on to the next; the test stops at the first
// stage that isn't passed. The result sets "Lessons studied before" and the JLPT level, so the
// study plan and Home skip what the learner already knows (their tests stay open).
import { h, page, btn, btnLink, notice, link } from "../ui.js";
import { runQuiz } from "../quiz.js";
import * as D from "../data.js";
import * as G from "../gen.js";
import * as store from "../store.js";
import { rng, shuffle } from "../util.js";

export const STAGES = Array.from({ length: D.LAST_LESSON / 5 }, (_, i) => [i * 5 + 1, i * 5 + 5]);
export const PASS = 4; // of 5

/** The five questions for a stage (lessons a–b). */
export async function stageQuestions(a, b, r) {
  const [words, tests] = await Promise.all([D.vocabRange(a, b), D.testsRange(a, b)]);
  const pool = words.filter((w) => w.meaning);
  const vocab = shuffle(pool, r).slice(0, 2).map((w) => G.meaningQ(w, pool, r));
  const grammar = shuffle(tests.filter((t) => t.type !== "vocab"), r).slice(0, 3).map((t) => G.fromTest(t, r));
  return shuffle([...vocab, ...grammar], r).map((q) => ({ ...q, ref: null })); // no "study this" links mid-test
}

/** Where to start after passing stages up to `passed` (0 = none): the lesson after the last one known. */
export const startLesson = (known) => Math.min(D.LAST_LESSON, known + 1);

export function placement() {
  const root = h("div");
  const r = rng();
  let known = 0;

  const intro = () => root.replaceChildren(
    h("div", { class: "card placement-intro" },
      h("p", {}, "Already know some Japanese? This test finds your starting lesson. It gets harder as you go. You can stop after any stage."),
      h("ul", {},
        h("li", {}, `Up to ${STAGES.length} stages of 5 questions, from lesson 1 to lesson ${D.LAST_LESSON} (N5, N4 and N3).`),
        h("li", {}, "Answer 4 of 5 right to move on. Don't guess: \"I don't know\" is a fine answer, and wrong guesses place you too far ahead."),
        h("li", {}, "Afterwards you can still open every lesson, and change the result in Settings.")),
      h("div", { class: "row" }, btn("Start the test", () => stage(0), "primary", "arrow-right"),
        btnLink("#/kana", "I can't read hiragana yet", "ghost"))));

  async function stage(i) {
    const [a, b] = STAGES[i];
    root.replaceChildren(h("p", { class: "sub" }, "Loading…"));
    const questions = await stageQuestions(a, b, r);
    runQuiz(root, {
      title: `Placement · stage ${i + 1} of ${STAGES.length} (lessons ${a}–${b})`,
      questions: questions.map((q) => ({ ...q, choices: [...q.choices, "I don't know"] })),
      mode: "practice", passMark: 0, notebook: false, // a placement guess isn't a mistake to practise
      onDone: (res) => {
        if (res.ok >= PASS) {
          known = b;
          if (i + 1 < STAGES.length) return between(i, res.ok);
        }
        return result(i, res.ok);
      },
    });
  }

  const between = (i, ok) => h("div", { class: "card placement-step" },
    h("h2", { tabindex: "-1" }, `Stage ${i + 1}: ${ok} of 5 ✓`),
    h("p", {}, `You know lessons 1–${known}. Next: lessons ${STAGES[i + 1][0]}–${STAGES[i + 1][1]}.`),
    h("div", { class: "row" },
      btn("Next stage", () => stage(i + 1), "primary", "arrow-right"),
      btn(`Stop: start at lesson ${startLesson(known)}`, () => root.replaceChildren(result(i, ok, true)), "ghost")));

  function result(i, ok, stopped = false) {
    const start = startLesson(known);
    const all = known === D.LAST_LESSON;
    const level = D.levelOf(start);
    const apply = () => {
      store.setKnown(known);
      store.setSetting("examLevel", level);
      store.setSetting("placed", Date.now());
      location.hash = all ? `#/${level}` : `#/lesson/${start}`;
    };
    return h("div", { class: "card placement-result" },
      h("h2", { tabindex: "-1" }, all ? `You know all ${D.LAST_LESSON} lessons!` : `Start at lesson ${start}`),
      h("p", {}, stopped ? `You stopped after stage ${i + 1}.` : `Stage ${i + 1} (lessons ${STAGES[i][0]}–${STAGES[i][1]}): ${ok} of 5.`,
        " ", known ? `Lessons 1–${known} will count as studied: the plan and Home skip them, and their tests stay open if you want to check yourself.` : "Lesson 1 is the right place to begin."),
      !known && ok <= 1 ? notice("tip", "New to Japanese writing? Start with the ", link("#/kana", "kana course"), ": hiragana and katakana come before lesson 1.") : null,
      h("div", { class: "row" },
        btn(all ? `Go to ${level.toUpperCase()}` : `Start at lesson ${start}`, apply, "primary placement-apply", "arrow-right"),
        btn("Take it again", () => { known = 0; intro(); }, "ghost")));
  }

  intro();
  return page({ title: "Placement test", eyebrow: "Find your level", lead: "Skip what you already know." }, root);
}

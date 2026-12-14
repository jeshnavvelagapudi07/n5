import { h, add, fill, notFound, page, crumbs, btn, chip, bar } from "../ui.js";
import * as D from "../data.js";
import * as G from "../gen.js";
import * as store from "../store.js";
import { runQuiz, results } from "../quiz.js";
import { rng, pct } from "../util.js";
import * as audio from "../audio.js";

const SECTION_LABEL = { kanji: "Kanji", vocab: "Vocabulary", grammar: "Grammar", reading: "Reading", listening: "Listening" };

/* Shared builders */

/** Kanji questions use only words written with kanji learned by lesson `upto`. */
function vocabQs(words, tests, ks, r, { reading, ortho, context }, upto) {
  const learned = G.learnedKanji(ks.list, upto);
  const eligible = G.wordsWithLearnedKanji(words, learned);
  const picked = G.freshWords(eligible, reading + ortho, r);
  const asKanji = (q) => ({ ...q, section: "kanji" });
  return [
    ...picked.slice(0, reading).map((w) => asKanji(G.readingQ(w, eligible, r))),
    ...picked.slice(reading).map((w) => asKanji(G.orthographyQ(w, [...learned], r))),
    ...G.pickFresh(tests.filter((t) => t.type === "vocab"), context, r).map((t) => G.fromTest(t, r)),
  ];
}

function grammarQs(tests, r, { form, order }) {
  // No two questions on the same grammar point if we can avoid it.
  const seen = new Set();
  const take = (list, n) => {
    const out = [], skipped = [];
    for (const t of G.pickFresh(list, list.length, r)) {
      if (out.length === n) break;
      if (store.get().seen[t.id] && t.grammar.some((g) => seen.has(g)) && list.length > n * 2) { skipped.push(t); continue; }
      t.grammar.forEach((g) => seen.add(g));
      out.push(G.fromTest(t, r));
    }
    // Too few different points: top up with repeats rather than give a shorter test.
    for (const t of skipped) if (out.length < n) out.push(G.fromTest(t, r));
    return out;
  };
  return [...take(tests.filter((t) => t.type === "grammar"), form), ...take(tests.filter((t) => t.type === "order"), order)];
}

async function setQs(set, r, level = "n5") {
  const [rd, ls] = await Promise.all([D.reading(set, level), D.listening(set, level)]);
  // Preserve passage boundaries, question counts and section order.
  const selected = (pool, key) => {
    const groups = new Map();
    for (const q of pool) {
      const k = key(q);
      if (!groups.has(k)) groups.set(k, []);
      groups.get(k).push(q);
    }
    return [...groups.values()].flatMap((group) => G.pickFresh(group, group.filter((q) => !q.practice).length, r, (q) => q.questions?.[0].id ?? q.id));
  };
  return {
    reading: selected(rd.passages, (p) => p.type + p.questions.length).flatMap((p) => p.questions.map((q) => G.fromReading(rd, p, q, r))),
    listening: selected(ls.items, (it) => it.type).map((it) => G.fromListening(ls, it)),
  };
}

function sectionTable(bySection) {
  return h("table", { class: "breakdown" }, h("thead", {}, h("tr", {}, h("th", {}, "Section"), h("th", {}, "Score"))),
    h("tbody", {}, Object.entries(bySection).map(([k, v]) => h("tr", {}, h("td", {}, SECTION_LABEL[k] || k), h("td", {}, `${v.ok}/${v.total}`, " ", bar(pct(v.ok, v.total), k))))));
}

function audioCheck() {
  const status = h("span", { role: "status" });
  return h("p", { class: "sub" }, "Listening uses recorded audio. ",
    btn("Test audio", () => {
      fill(status, " Checking your audio…");
      audio.load("ban-1").then(() => audio.playOne("ban-1", () => fill(status, "")))
        .catch(() => fill(status, " Couldn't play the recording. Check your connection and try again."));
    }, "small"), status);
}

/* ---------- checkpoint tests ---------- */

export async function checkpoint({ k }) {
  k = Number(k);
  const last = D.LAST_LESSON / 5;
  if (!(Number.isInteger(k) && k >= 1 && k <= last)) throw notFound(`There are checkpoints 1 to ${last}.`);
  const a = k * 5 - 4, b = k * 5;
  const level = D.levelOf(a), LV = level.toUpperCase();
  const info = store.testInfo(`cp${k}`);
  const root = h("div");
  async function start() {
    root.replaceChildren(h("p", { class: "loading-text", role: "status" }, "Preparing the test…"));
    const r = rng();
    const [words, tests, ks, sets, sents] = await Promise.all([D.vocabRange(a, b), D.testsRange(a, b), D.kanjiSet(a), setQs(`checkpoint-${k}`, r, level), D.sentencesRange(a, b)]);
    const vocab = vocabQs(words, tests, ks, r, { reading: 3, ortho: 2, context: 5 }, b);
    // Fill any gaps in the context pool with sentences, then grammar.
    const byId = Object.fromEntries(words.map((w) => [w.id, w]));
    const extra = 5 - vocab.filter((q) => q.section !== "kanji").length;
    vocab.push(...G.pickFresh(Object.values(sents).filter((s) => byId[s.word]), Math.max(0, extra), r).map((s) => G.sentenceQ(s, byId[s.word], r)));
    const missing = 5 - vocab.filter((q) => q.section !== "kanji").length;
    const qs = [...vocab, ...grammarQs(tests, r, { form: 7 + missing, order: 3 }), ...sets.reading, ...sets.listening];
    const next = k === 5 ? "#/mock" : k === 10 ? "#/n4" : k === 15 ? "#/n3/mock" : `#/lesson/${b + 1}`;
    const nextText = k === 5 || k === 15 ? "On to the mock exam →" : k === 10 ? "Back to N4 →" : `On to lesson ${b + 1} →`;
    runQuiz(root, {
      title: `Checkpoint ${k}`, questions: qs, mode: "exam", timeLimit: 50 * 60, passMark: 70,
      onDone: (res) => {
        store.recordTest(`cp${k}`, { score: res.score, passed: res.passed, sections: res.bySection });
        const el = results(res, { onRetry: start, backHref: res.passed ? next : `#/${level}`, backText: res.passed ? nextText : `Back to ${LV}`, resultTitle: `Checkpoint ${k} results` });
        el.insertBefore(sectionTable(res.bySection), el.querySelector("table"));
        return el;
      },
    });
  }
  add(root,
    h("p", { class: "lead" }, `Lessons ${a}–${b}, mixed together the way the JLPT does it.`),
    h("ul", {},
      h("li", {}, "Kanji: 5 questions (reading and writing, only kanji from these lessons and earlier)"),
      h("li", {}, level === "n4" ? "Vocabulary and grammar: 5 more questions" : "Vocabulary: 5 questions (words in context)"),
      h("li", {}, "Grammar: 10 questions (forms and ★ sentence order)"),
      h("li", {}, "Reading: 5 passages, 10 questions"),
      h("li", {}, "Listening: 9 questions")),
    h("p", {}, "50 minutes. You can go back and change answers before you submit. Pass with 70%."),
    audioCheck(),
    info ? h("p", {}, "Best so far: ", h("strong", {}, `${info.best}%`), " ", info.passed ? chip("Passed", "passed") : null) : null,
    btn("Start the checkpoint →", start, "primary"));
  return page(`Checkpoint ${k}`, crumbs(["#/", "Home"], [`#/${level}`, LV], `Checkpoint ${k}`), root);
}

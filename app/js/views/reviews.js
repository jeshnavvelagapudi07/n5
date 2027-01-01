import { h, add, page, crumbs, btnLink, btn, bar, empty, skeleton } from "../ui.js";
import * as D from "../data.js";
import * as G from "../gen.js";
import * as store from "../store.js";
import { runQuiz } from "../quiz.js";
import { rng, shuffle, pick, hasKanji, fmtDuration } from "../util.js";
import { nextDue, STAGE_NAMES, DONE } from "../srs.js";
import { kanaOnly } from "../kana.js";
import { reviewQ } from "../kanacourse.js";

export async function reviews() {
  const root = h("div");
  const due = store.dueKeys();
  if (!due.length) {
    const s = store.get().srs;
    const nd = nextDue(s, Date.now());
    const byStage = {};
    for (const it of Object.values(s)) { const n = STAGE_NAMES[Math.min(it.s, DONE)]; byStage[n] = (byStage[n] || 0) + 1; }
    const has = Object.keys(s).length;
    add(root,
      empty({ title: has ? "Nothing to review right now." : "Your review queue is empty.",
        text: has ? (nd ? `All caught up. Next review in ${fmtDuration(nd - Date.now())}.` : "Your queue is clear. Study today to review tomorrow.") : "Words, grammar and kanji join your reviews when you pass their quiz in a lesson.",
        action: btnLink(has ? "#/progress" : "#/", has ? "See your progress →" : "Back home", has ? "" : "primary") }),
      Object.keys(byStage).length ? h("ul", { class: "legend stages", "aria-label": "Items by stage" }, Object.entries(byStage).map(([k, v]) => h("li", {}, `${k}: ${v}`))) : null);
    return page("Reviews", crumbs(["#/", "Home"], "Reviews"), root, notebookLink());
  }
  add(root,
    h("div", { class: "card review-hero" },
      h("p", { class: "big-count" }, String(due.length), h("span", {}, `item${due.length > 1 ? "s" : ""} due`)),
      h("p", { class: "sub" }, `A session has up to ${store.settings().batch} items. Review yesterday’s study by 11:59 p.m. Unfinished items leave the queue at midnight.`),
      btn("Start reviews →", () => session(root), "primary lg")));
  return page("Reviews", crumbs(["#/", "Home"], "Reviews"), root, notebookLink());
}

/** The mistake notebook, when it has something in it. */
function notebookLink() {
  const n = store.mistakes().length;
  return n ? h("a", { class: "card placement-cta notebook-cta", href: "#/mistakes" }, h("span", {}, h("strong", {}, "Mistake notebook: "), `${n} question${n > 1 ? "s" : ""} you got wrong in lessons, tests and mock exams.`), h("span", { class: "arr", "aria-hidden": "true" }, "→")) : null;
}

async function session(root) {
  root.replaceChildren(skeleton("quiz"));
  const keys = store.dueKeys().slice(0, store.settings().batch);
  const r = rng();
  const needLessons = new Set(keys.filter((k) => k[0] === "v" || k[0] === "g").map((k) => Number(/-l(\d+)-/.exec(k)[1])));
  const ks = await D.kanjiAll();
  const memory = keys.some(k => k.startsWith("k:")) ? await D.json("kanji-parts.json", ".") : null;
  const kLesson = Object.fromEntries(ks.map((k) => [k.char, k.lesson]));
  // N5-only learners get N5 words as wrong answers; once N4 items are due, N4 words join the pool.
  const upto = Math.max(25, ...needLessons, ...keys.filter((k) => k[0] === "k").map((k) => kLesson[k.slice(2)] || 0));
  const pool = await D.vocabRange(1, upto);
  const grammarLessons = new Set(keys.filter(k => k.startsWith("g:")).map(G.lessonOf));
  const testsByLesson = Object.fromEntries(await Promise.all([...grammarLessons].map(async n => {
    const [tests, extra] = await Promise.all([D.tests(n), D.json("grammar-reviews.json", D.levelOf(n))]);
    return [n, [...tests, ...extra.filter(q => G.lessonOf(q.id) === n)]];
  })));
  const sents = Object.assign({}, ...(await Promise.all([...needLessons].map((n) => D.sentences(n)))));
  const kanjiPool = pool.filter((w) => hasKanji(w.kanji));
  const qs = [];
  for (const key of keys) {
    const id = key.slice(2);
    let q = null;
    if (key[0] === "c") {
      const card = store.get().custom[id];
      if (!card) continue;
      const choices = shuffle([card.meaning, ...shuffle([...new Set(pool.map(w => w.meaning))].filter(m => m && m !== card.meaning), r).slice(0,3)], r);
      q = { id:key, type:"meaning", section:"vocab", label:"Personal card · Choose the meaning",
        prompt:kanaOnly() ? card.reading : card.word, choices, answer:choices.indexOf(card.meaning),
        why:card.reading + " · " + card.meaning };
    } else if (key[0] === "v") {
      const w = pool.find((x) => x.id === id);
      if (!w) continue;
      const kinds = ["meaning", "reverse"];
      if (sents[w.id]) kinds.push("sentence", "sentence");
      if (!kanaOnly() && hasKanji(w.kanji) && !/[～〜…－]/.test(w.kanji)) kinds.push("reading");
      const k = pick(kinds, r);
      q = k === "meaning" ? G.meaningQ(w, pool, r) : k === "reverse" ? G.reverseQ(w, pool, r) : k === "sentence" ? G.sentenceQ(sents[w.id], w, r) : G.readingQ(w, kanjiPool, r);
      q.ref = { ...q.ref, part: w.part };
    } else if (key[0] === "n") {
      q = reviewQ(id, r);
      if (!q) continue;
    } else if (key[0] === "k") {
      const k = ks.find((x) => x.char === id);
      if (!k) continue;
      q = r() < 0.5 ? G.kanjiMeaningQ(k, ks, r) : G.kanjiExampleQ(k, kanjiPool, r);
      q.memoryStory = memory.entries[id].story;
    } else {
      const n = Number(/-l(\d+)-/.exec(id)[1]);
      q = G.grammarReview(id, testsByLesson[n], r);
      if (!q) continue;
    }
    qs.push({ ...q, srsKey: key });
  }
  if (!qs.length) { root.replaceChildren(h("p", {}, "Nothing to review.")); return; }
  runQuiz(root, {
    title: "Reviews", questions: shuffle(qs, r), mode: "practice", passMark: 0, notebook: false, // reviews have their own schedule
    onAnswer: (q, ok) => store.review(q.srsKey, ok),
    onDone: (res) => {
      const left = store.dueKeys().length;
      return h("div", { class: "results" },
        h("h2", { tabindex: "-1" }, "Session done"),
        h("p", { class: "score" }, `${res.ok} / ${res.total} right`), bar(res.score, "Score"),
        res.items.some((x) => !x.right) ? h("p", {}, "Study missed items again to review them tomorrow.") : h("p", {}, "Perfect session!"),
        h("div", { class: "row" }, left ? btn(`Next ${Math.min(left, store.settings().batch)} reviews →`, () => session(root), "primary") : null, btnLink("#/", "Back home")));
    },
  });
}

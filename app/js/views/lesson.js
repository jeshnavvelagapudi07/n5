import { askBox } from "../aiui.js";
import { avatar } from "../tutor.js";
import { strokeButton } from "../strokes.js";
import { h, add, notFound, jp, page, crumbs, btn, btnLink, link, chip, speakBtn, toast, STATUS_LABEL, bar, station, icon } from "../ui.js";
import * as D from "../data.js";
import * as G from "../gen.js";
import * as store from "../store.js";
import { runQuiz } from "../quiz.js";
import { rng, shuffle, pct } from "../util.js";
import { go } from "../router.js";
import { T, getMode } from "../kana.js";

const PASS_STEP = 80, PASS_TEST = 70;

/* ---------- steps ---------- */

export function steps(l) {
  const s = [{ key: "goal", title: "Lesson goal", href: `#/lesson/${l.id}/goal` }];
  for (let p = 1; p <= l.vocab.parts; p++) s.push({ key: `v${p}`, title: `Vocabulary ${p} of ${l.vocab.parts}`, href: `#/lesson/${l.id}/vocab/${p}`, kind: "vocab" });
  l.grammar.forEach((g, k) => s.push({ key: `g:${g.id}`, title: `Grammar ${k + 1}: ${T(g.pattern)}`, href: `#/lesson/${l.id}/grammar/${g.id}`, kind: "grammar", lang: "ja" }));
  s.push({ key: "practice", title: "Mixed practice", href: `#/lesson/${l.id}/practice` });
  s.push({ key: "test", title: "Lesson test (words & grammar)", href: `#/lesson/${l.id}/test` });
  if (l.kanji.length) {
    s.push({ key: "kanji", title: `Kanji: ${l.kanji.join(" ")}`, href: `#/lesson/${l.id}/kanji`, kind: "kanji" });
    s.push({ key: "ktest", title: "Kanji test", href: `#/lesson/${l.id}/kanji-test` });
  }
  s.push({ key: "self", title: "Self-check", href: `#/lesson/${l.id}/self` });
  return s;
}

export const nextStep = (l) => steps(l).find((s) => !store.stepDone(l.id, s.key)) || null;

function after(l, key) {
  const all = steps(l);
  const k = all.findIndex((s) => s.key === key);
  return all[k + 1] || { href: `#/lesson/${l.id}`, title: "Lesson overview" };
}

async function meta(n) {
  const l = Number(n) >= 1 ? await D.lesson(n) : null;
  if (!l) throw notFound(`There is no lesson ${n}.`);
  return l;
}

/** The level and its first and last lesson. */
export const lineOf = (l) => D.levelOf(l.id);
const span = (l) => D.LEVELS[lineOf(l)];
const levelCrumb = (l) => [`#/${lineOf(l)}`, lineOf(l).toUpperCase()];
const lessonCrumbs = (l, last) => crumbs(["#/", "Home"], levelCrumb(l), [`#/lesson/${l.id}`, `Lesson ${l.id}`], last);

/** Where to go after finishing a lesson: its checkpoint, the next lesson, or the end of the line. */
export function onward(l) {
  if (l.checkpointAfter) return { href: `#/checkpoint/${l.id / 5}`, title: `Checkpoint ${l.id / 5}` };
  if (l.id < span(l).last) return { href: `#/lesson/${l.id + 1}`, title: `Lesson ${l.id + 1}` };
  return lineOf(l) === "n5" ? { href: "#/mock", title: "N5 mock exam" } : { href: `#/${lineOf(l)}`, title: `The ${l.level} line` };
}

function nextButton(l, key) {
  const n = after(l, key);
  return btnLink(n.href, `Next: ${n.title} →`, "primary");
}

/* ---------- overview ---------- */

export async function overview({ n }) {
  const l = await meta(n);
  const status = store.lessonStatus(l.id);
  const sc = store.get().lessons[l.id]?.scores || {};
  const st = steps(l);
  const done = st.filter((s) => store.stepDone(l.id, s.key)).length;
  const nx = nextStep(l);
  return page({ title: `Lesson ${l.id}: ${l.theme}`, eyebrow: `The ${lineOf(l).toUpperCase()} line`, crumbs: crumbs(["#/", "Home"], levelCrumb(l), `Lesson ${l.id}`) },
    h("div", { class: "card lesson-hero" },
      station(lineOf(l), l.id, `lg ${status === "passed" || status === "mastered" ? "done" : ""}`),
      h("div", { class: "lh-body" },
        h("p", { class: "lead" }, icon("target", { size: 20 }), " ", l.canDo),
        h("p", { class: "lh-meta" }, chip(STATUS_LABEL[status], status),
          sc.test != null ? h("span", {}, "Lesson test ", h("strong", {}, `${sc.test}%`)) : null,
          sc.ktest != null ? h("span", {}, "Kanji test ", h("strong", {}, `${sc.ktest}%`)) : null),
        bar(pct(done, st.length), "Lesson progress", "shu"),
        h("p", { class: "sub" }, `${done} of ${st.length} steps done · ${l.vocab.count} words · ${l.grammar.length} grammar points · ${l.kanji.length} kanji`),
        nx ? btnLink(nx.href, done ? `Continue: ${nx.title} →` : "Start the lesson →", "primary") : null)),
    h("h2", {}, "Steps"),
    h("ol", { class: "lesson-steps stagger" }, st.map((s, k) => {
      const ok = store.stepDone(l.id, s.key);
      const score = sc[s.key];
      return h("li", { class: ok ? "done" : "", style: `--i:${k}` },
        h("a", { href: s.href }, h("span", { class: "tick", "aria-hidden": "true" }, ok ? icon("check", { size: 18 }) : String(k + 1)), h("span", { lang: s.lang || null }, s.title)),
        score != null ? chip(`${score}%`, score >= 70 ? "passed" : "started") : null,
        ok ? h("span", { class: "visually-hidden" }, " (done)") : null);
    })),
    h("a", { class: "card talk-card", href: `#/lesson/${l.id}/talk` }, avatar(48),
      h("div", {}, h("strong", {}, "Talk with Sora"), h("p", { class: "sub" }, `A short conversation mission using lesson ${l.id}'s Japanese. Speak or type; Sora helps and gives feedback.`)),
      store.talkStars(`lesson-${l.id}`) ? chip("★".repeat(store.talkStars(`lesson-${l.id}`)) + "☆".repeat(3 - store.talkStars(`lesson-${l.id}`)), "passed") : chip("Optional", "new")),
    h("a", { class: "card talk-card speak-card-link", href: `#/lesson/${l.id}/speak` }, h("span", { class: "speak-ico", "aria-hidden": "true" }, icon("mic", { size: 26 })),
      h("div", {}, h("strong", {}, "Speaking practice"), h("p", { class: "sub" }, "Shadowing: listen to the lesson's example sentences, say them, and see how close you were.")),
      store.get().drills?.[`speak-${l.id}`] != null ? chip(`${store.get().drills[`speak-${l.id}`]}%`, "passed") : chip("Optional", "new")),
    h("nav", { class: "row pager" },
      l.id > span(l).first ? link(`#/lesson/${l.id - 1}`, `← Lesson ${l.id - 1}`) : h("span"),
      l.checkpointAfter ? link(`#/checkpoint/${l.id / 5}`, `Checkpoint ${l.id / 5} →`) : null,
      l.id < span(l).last ? link(`#/lesson/${l.id + 1}`, `Lesson ${l.id + 1} →`) : lineOf(l) === "n5" ? link("#/mock", "N5 mock exam →") : link(`#/${lineOf(l)}`, `The ${l.level} line →`)));
}

/* ---------- goal ---------- */

export async function goal({ n }) {
  const l = await meta(n);
  return page(`Lesson ${l.id} goal`,
    lessonCrumbs(l, "Goal"),
    h("p", { class: "lead" }, "By the end of this lesson you can: ", h("strong", {}, l.canDo)),
    h("h2", {}, "In this lesson"),
    h("ul", {},
      h("li", {}, `${l.vocab.count} words in ${l.vocab.parts} parts of about 12`),
      h("li", {}, `${l.grammar.length} grammar points:`, h("ul", {}, l.grammar.map((g) => h("li", {}, h("span", { lang: "ja" }, T(g.pattern)), " — ", T(g.function))))),
      l.kanji.length ? h("li", {}, "Kanji: ", h("span", { lang: "ja", class: "ja" }, l.kanji.join("、"))) : null),
    h("p", {}, "Words and grammar are shown in hiragana and katakana. Kanji come at the end of the lesson, in their own step and test, so you learn them one lesson at a time. (You can change this in Settings.)"),
    h("p", { class: "sub" }, "Each step takes 5–15 minutes. Quizzes need 80% to count as done; the lesson test and the kanji test need 70%. You can repeat anything."),
    btn("Let's start →", () => { store.completeStep(l.id, "goal"); go(after(l, "goal").href.slice(1)); }, "primary"));
}

/* ---------- vocabulary ---------- */

export async function vocab({ n, p }) {
  const l = await meta(n);
  p = Number(p);
  const words = (await D.vocab(l.id)).filter((w) => w.part === p);
  if (!words.length) throw notFound(`Lesson ${l.id} has no vocabulary part ${p}.`);
  const key = `v${p}`;
  const root = h("div");
  let hide = false;
  const list = h("ul", { class: "cards" });
  const draw = () => list.replaceChildren(...words.map((w) => wordCard(w, hide)));
  draw();
  add(root, 
    h("p", {}, "Read each word aloud and listen. Then hide the meanings and test yourself before the quiz."),
    h("div", { class: "row" },
      h("label", { class: "check" }, h("input", { type: "checkbox", onchange: (e) => { hide = e.target.checked; draw(); } }), " Hide meanings (tap a card to reveal)"),
      h("label", { class: "check" }, h("input", { type: "checkbox", checked: store.settings().romaji, onchange: (e) => { store.setSetting("romaji", e.target.checked); draw(); } }), " Romaji")),
    list,
    h("div", { class: "row sticky-actions" }, btn(`Take the quiz (${words.length} questions) →`, () => quiz(), "primary"),
      store.stepDone(l.id, key) ? nextButton(l, key) : null));

  async function quiz() {
    const [pool, sents] = await Promise.all([vocabPool(l), D.sentences(l.id)]);
    const qs = G.vocabPartQuiz(words, pool, rng(), sents).map((q) => ({ ...q, ref: { ...q.ref, part: p } }));
    runQuiz(root, {
      title: `Lesson ${l.id} · Vocabulary ${p} quiz`, questions: qs, mode: "practice", passMark: PASS_STEP,
      onDone: (r) => {
        const passed = r.score >= PASS_STEP;
        store.completeStep(l.id, key, r.score, passed);
        if (passed) {
          const added = store.learnItems(words.map((w) => `v:${w.id}`));
          if (added) toast(`${added} words added to your reviews.`);
        }
      },
      onRetry: quiz, ...backTo(l, key, `#/lesson/${l.id}/vocab/${p}`, "Back to the words"),
    });
  }
  return page(`Lesson ${l.id} · Vocabulary ${p}/${l.vocab.parts}`, lessonCrumbs(l, `Vocabulary ${p}`), root);
}

/** After a quiz: go on to the next step if this one is done, otherwise back to study. Evaluated when results show. */
const backTo = (l, key, fallback, text) => ({
  backHref: () => (store.stepDone(l.id, key) ? after(l, key).href : fallback),
  backText: () => (store.stepDone(l.id, key) ? `Next: ${after(l, key).title} →` : text),
});

const wlen = (t) => { const n = [...String(t)].length; return n > 11 ? " xlong" : n > 5 ? " long" : ""; };

export function wordCard(w, hide = false) {
  const meaning = h("p", { class: "meaning" }, G.shortMeaning(w.meaning, 120));
  const card = h("li", { class: `card word ${hide ? "hidden-meaning" : ""}`, tabindex: hide ? "0" : null,
    onclick: hide ? () => card.classList.toggle("hidden-meaning") : null,
    onkeydown: hide ? (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); card.classList.toggle("hidden-meaning"); } } : null },
    h("div", { class: "word-head" },
      h("span", { lang: "ja", "data-lookup-word": w.id, class: `w${wlen(G.display(w))}` }, G.display(w)), speakBtn(w.kana)),
    w.kanji && getMode() !== "kana" ? h("p", { lang: "ja", "data-lookup-word": w.id, class: "kana" }, w.kana) : null,
    store.settings().romaji ? h("p", { class: "romaji" }, w.romaji) : null,
    meaning,
    h("p", { class: "type" }, w.type));
  return card;
}

/* ---------- grammar ---------- */

export async function grammar({ n, id }) {
  const l = await meta(n);
  const points = await D.grammar(l.id);
  const k = points.findIndex((g) => g.id === id);
  if (k < 0 && l.grammar.some((g) => g.id === id)) return grammarSoon(l, id);
  if (k < 0) throw notFound("That grammar point doesn't exist.");
  const g = points[k];
  const key = `g:${g.id}`;
  const tests = (await D.tests(l.id)).filter((t) => t.grammar.includes(g.id));
  const root = h("div",
    {},
    h("p", { class: "pattern", lang: "ja" }, T(g.pattern)),
    h("p", { class: "lead" }, T(g.title)),
    h("div", { class: "box" }, h("h2", {}, "How to make it"), h("p", { lang: "ja" }, T(g.formation))),
    h("p", {}, T(g.explanation)),
    g.notes?.length ? h("ul", { class: "notes" }, g.notes.map((x) => h("li", {}, T(x)))) : null,
    h("h2", {}, "Examples"),
    h("ol", { class: "examples" }, g.examples.map((e) => h("li", {}, jp(e.ja, e.kana, { speak: e.kana }), h("p", { class: "en" }, e.en)))),
    askBox(`Grammar point from lesson ${l.id}: ${g.pattern} — ${g.title}\nHow to make it: ${g.formation}\nExplanation: ${g.explanation}\nExamples:\n${g.examples.map((e) => `${e.ja} (${e.en})`).join("\n")}`,
      { label: "Ask the AI about this grammar", placeholder: "For example: can I use this with past tense?" }),
    h("div", { class: "row sticky-actions" },
      tests.length ? btn(`Check yourself (${Math.min(4, tests.length)} question${tests.length > 1 ? "s" : ""}) →`, () => quiz(), "primary")
        : btn("Mark as understood ✓", () => { store.completeStep(l.id, key); store.learnItems([`g:${g.id}`]); go(after(l, key).href.slice(1)); }, "primary"),
      store.stepDone(l.id, key) ? nextButton(l, key) : null),
    h("nav", { class: "row pager" },
      k > 0 ? link(`#/lesson/${l.id}/grammar/${points[k - 1].id}`, "← Previous point") : h("span"),
      k < points.length - 1 ? link(`#/lesson/${l.id}/grammar/${points[k + 1].id}`, "Next point →") : h("span")));

  function quiz() {
    const r = rng();
    runQuiz(root, {
      title: `Check: ${T(g.pattern)}`, questions: G.pickFresh(tests, 4, r).map((t) => G.fromTest(t, r)), mode: "practice", passMark: PASS_STEP,
      onDone: (res) => {
        const passed = res.score >= PASS_STEP;
        store.completeStep(l.id, key, res.score, passed);
        if (passed && store.learnItems([`g:${g.id}`])) toast("Grammar point added to your reviews.");
      },
      onRetry: quiz, ...backTo(l, key, `#/lesson/${l.id}/grammar/${g.id}`, "Read the explanation again"),
    });
  }
  return page(`Grammar ${k + 1} of ${points.length}`, lessonCrumbs(l, `Grammar ${k + 1}`), root);
}

/** A grammar point whose full explanation isn't written yet: the pattern, its use, and the AI to ask. */
function grammarSoon(l, id) {
  const k = l.grammar.findIndex((g) => g.id === id);
  const g = l.grammar[k];
  const key = `g:${g.id}`;
  return page(`Grammar ${k + 1} of ${l.grammar.length}`, lessonCrumbs(l, `Grammar ${k + 1}`),
    h("p", { class: "pattern", lang: "ja" }, T(g.pattern)),
    h("p", { class: "lead" }, T(g.function)),
    h("p", { class: "notice" }, icon("pen-line", { size: 20 }), h("span", {}, "The full explanation, examples and questions for this point are being written. Until then, ask the AI below for an explanation and examples.")),
    askBox(`${l.level} grammar point from lesson ${l.id} (${l.theme}): ${g.pattern} — ${g.function}. The learner has finished N5 (Minna no Nihongo 1–25).`,
      { label: "Ask the AI about this grammar", placeholder: "For example: explain this with 3 easy examples" }),
    h("div", { class: "row sticky-actions" },
      btn("Mark as understood ✓", () => { store.completeStep(l.id, key); go(after(l, key).href.slice(1)); }, "primary"),
      store.stepDone(l.id, key) ? nextButton(l, key) : null),
    h("nav", { class: "row pager" },
      k > 0 ? link(`#/lesson/${l.id}/grammar/${l.grammar[k - 1].id}`, "← Previous point") : h("span"),
      k < l.grammar.length - 1 ? link(`#/lesson/${l.id}/grammar/${l.grammar[k + 1].id}`, "Next point →") : h("span")));
}

/* ---------- kanji ---------- */

/** KANJIDIC kun notation → learner-friendly: "ひと.つ" → "ひと(つ)", "-び" → "～び". */
export const kun = (r) => r.replace(/^-/, "～").replace(/-$/, "～").replace(/\.(.+)$/, "($1)");

export function kanjiCard(k, memory) {
  let card;
  return card = h("li", { class: "card kanji" },
    h("div", { class: "kanji-head" }, h("span", { lang: "ja", class: "k" }, k.char),
      h("div", {}, h("p", { class: "meaning" }, k.meanings.join(", ")), h("p", { class: "sub" }, `${k.strokes} stroke${k.strokes > 1 ? "s" : ""} · lesson ${k.lesson}`),
        strokeButton(k.char, () => card.querySelector(".so-slot")))),
    h("div", { class: "so-slot" }),
    h("div", { class: "row" }, "Parts", memory.parts.map(part =>
      h("a", { class: "btn ghost part-link", lang: "ja", href: "#/kanji/part/" + encodeURIComponent(part) }, part))),
    h("p", { class: "memory-story" }, h("strong", {}, "Memory story. "), memory.story),
    h("dl", {},
      h("dt", {}, "On"), h("dd", { lang: "ja" }, k.on.join("、") || "—"),
      h("dt", {}, "Kun"), h("dd", { lang: "ja" }, k.kun.map(kun).join("、") || "—")),
    h("ul", { class: "ex" }, k.examples.map((e) => h("li", {}, h("span", { lang: "ja", class: "ja" }, e.word), " ", h("span", { lang: "ja", class: "kana" }, e.kana), " ", speakBtn(e.kana), " ", h("span", { class: "sub" }, e.meaning)))));
}

export async function kanji({ n }) {
  const l = await meta(n);
  const [all, { entries }] = await Promise.all([D.kanjiFor(l.id), D.json("kanji-parts.json", ".")]);
  const ks = l.kanji.map((c) => all.find((k) => k.char === c)).filter(Boolean);
  const root = h("div", {},
    h("p", {}, "Learn each kanji's meaning and readings through example words, then test yourself."),
    h("ul", { class: "cards kanji-grid" }, ks.map(k => kanjiCard(k, entries[k.char]))),
    h("div", { class: "row sticky-actions" }, btn(`Take the quiz (${ks.length * 2} questions) →`, () => quiz(), "primary"),
      ks.length ? btnLink(`#/lesson/${l.id}/write`, "Practise writing", "ghost", "pen-line") : null,
      store.stepDone(l.id, "kanji") ? nextButton(l, "kanji") : null));
  async function quiz() {
    const r = rng();
    const pool = (await D.vocabRange(1, l.id)).filter((w) => w.kanji);
    const qs = shuffle(ks.flatMap((k) => [G.kanjiMeaningQ(k, all, r), G.kanjiExampleQ(k, pool, r)]), r);
    runQuiz(root, {
      title: `Lesson ${l.id} kanji quiz`, questions: qs, mode: "practice", passMark: PASS_STEP,
      onDone: (res) => {
        const passed = res.score >= PASS_STEP;
        store.completeStep(l.id, "kanji", res.score, passed);
        if (passed && store.learnItems(ks.map((k) => `k:${k.char}`))) toast("Kanji added to your reviews.");
      },
      onRetry: quiz, ...backTo(l, "kanji", `#/lesson/${l.id}/kanji`, "Back to the kanji"),
    });
  }
  return page(`Lesson ${l.id} · Kanji`, lessonCrumbs(l, "Kanji"), root);
}

/* ---------- mixed practice & lesson test ---------- */

/** Words for wrong answers: everything up to this lesson (at least 3 lessons' worth). */
const vocabPool = (l) => D.vocabRange(1, Math.max(l.id, 3));

async function lessonPools(l) {
  const [words, pl, tests, ks] = await Promise.all([D.vocab(l.id), vocabPool(l), D.tests(l.id), D.kanjiSet(l.id)]);
  const pool_ = pl;
  return { words, pool: pool_, tests, ks };
}

export async function practice({ n }) {
  const l = await meta(n);
  const root = h("div");
  async function start() {
    const { words, pool, tests } = await lessonPools(l);
    const r = rng();
    // Kanji come after practice in the lesson, so practice is words and grammar only.
    const kq = [];
    const gq = G.pickFresh(tests, 4, r).map((t) => G.fromTest(t, r));
    // Always 12 questions: words fill whatever kanji/grammar can't.
    const wq = G.freshWords(words.filter((w) => w.type !== "name"), 12 - kq.length - gq.length, r).map((w, i) => (i % 2 ? G.reverseQ(w, pool, r) : G.meaningQ(w, pool, r)));
    const qs = shuffle([...wq, ...gq, ...kq], r);
    runQuiz(root, {
      title: `Lesson ${l.id} · Mixed practice`, questions: qs, mode: "practice", passMark: 0,
      onDone: (res) => store.completeStep(l.id, "practice", res.score, true),
      onRetry: start, backHref: after(l, "practice").href, backText: `Next: ${after(l, "practice").title} →`,
    });
  }
  add(root, h("p", {}, "A short warm-up that mixes the lesson's words and grammar, with instant feedback. Do it as often as you like."),
    btn("Start practice →", start, "primary"));
  return page(`Lesson ${l.id} · Mixed practice`, lessonCrumbs(l, "Practice"), root);
}

export async function lessonTest({ n }) {
  const l = await meta(n);
  const best = store.get().lessons[l.id]?.scores?.test;
  const root = h("div");
  async function start() {
    const { words, pool, tests } = await lessonPools(l);
    const r = rng();
    const gen = G.lessonVocabQs(words, pool, r, 10, await D.sentences(l.id));
    const hand = G.pickFresh(tests, 10, r).map((t) => G.fromTest(t, r));
    // JLPT order: vocabulary first, then grammar. Kanji have their own test.
    const order = { sentence: 0, meaning: 1, reverse: 2, context: 3, grammar: 4, order: 5 };
    const qs = [...gen, ...hand].sort((a, b) => order[a.type] - order[b.type]);
    runQuiz(root, {
      title: `Lesson ${l.id} test`, questions: qs, mode: "exam", passMark: PASS_TEST,
      onDone: (res) => store.completeStep(l.id, "test", res.score, res.passed),
      onRetry: start,
      ...backTo(l, "test", `#/lesson/${l.id}`, "Back to the lesson"),
    });
  }
  add(root, 
    h("p", {}, "About 20 questions in JLPT style: word meanings, words in context, grammar and ★ sentence order. You see your answers at the end. Kanji are tested separately in the kanji test."),
    h("p", {}, `Pass with ${PASS_TEST}%; 90% or more marks the lesson as mastered. No time limit.`),
    best != null ? h("p", {}, "Your best so far: ", h("strong", {}, `${best}%`)) : null,
    btn("Start the test →", start, "primary"));
  return page(`Lesson ${l.id} test`, lessonCrumbs(l, "Test"), root);
}

/* ---------- kanji test ---------- */

export async function kanjiTest({ n }) {
  const l = await meta(n);
  if (!l.kanji.length) throw notFound(`Lesson ${l.id} has no kanji.`);
  const best = store.get().lessons[l.id]?.scores?.ktest;
  const root = h("div");
  async function start() {
    const [all, words] = await Promise.all([D.kanjiFor(l.id), D.vocabRange(1, span(l).last)]);
    const r = rng();
    const qs = G.kanjiTestQs(l.id, all, words, r);
    runQuiz(root, {
      title: `Lesson ${l.id} kanji test`, questions: qs, mode: "exam", passMark: PASS_TEST,
      onDone: (res) => {
        store.completeStep(l.id, "ktest", res.score, res.passed);
        if (res.passed) store.learnItems(l.kanji.map((c) => `k:${c}`));
      },
      onRetry: start, ...backTo(l, "ktest", `#/lesson/${l.id}/kanji`, "Study the kanji again"),
    });
  }
  add(root,
    h("p", {}, "Kanji: ", h("span", { lang: "ja", class: "ja big-link" }, l.kanji.join(" "))),
    h("p", {}, "JLPT-style questions on this lesson's kanji: what each kanji means, how words written with them are read (漢字読み), and how to write words in kanji (表記). Words only use kanji you have learned up to this lesson."),
    h("p", {}, `Pass with ${PASS_TEST}%; 90% or more counts as mastered. No time limit.`),
    best != null ? h("p", {}, "Your best so far: ", h("strong", {}, `${best}%`)) : null,
    btn("Start the kanji test →", start, "primary"));
  return page(`Lesson ${l.id} · Kanji test`, lessonCrumbs(l, "Kanji test"), root);
}

/* ---------- self-check ---------- */

export async function selfCheck({ n }) {
  const l = await meta(n);
  const cur = store.get().lessons[l.id]?.self;
  const choose = (v) => {
    store.lesson(l.id).self = v;
    store.completeStep(l.id, "self");
    go(onward(l).href.slice(1));
  };
  return page(`Lesson ${l.id} · Self-check`, lessonCrumbs(l, "Self-check"),
    h("p", { class: "lead" }, "Can you do this now?"),
    h("blockquote", {}, l.canDo),
    h("p", {}, "Try it out loud: make 2–3 sentences of your own using this lesson's grammar."),
    cur ? h("p", { class: "sub" }, `Last time you said: ${cur === "yes" ? "Yes, I can" : "Not yet"}.`) : null,
    h("div", { class: "row" },
      btn("Yes, I can ✓", () => choose("yes"), "primary"),
      btn("Not yet — I'll review", () => { store.lesson(l.id).self = "notyet"; store.completeStep(l.id, "self"); go(`/lesson/${l.id}`); })));
}

export async function kanjiPart({ p }) {
  const [{ entries }, all] = await Promise.all([D.json("kanji-parts.json", "."), D.kanjiAll()]);
  const hits = all.filter(k => entries[k.char].parts.includes(p));
  if (!hits.length) throw notFound("No kanji use that part.");
  return page({ title: ["Kanji with ", h("span", { lang: "ja", class: "part-glyph" }, p)] }, crumbs(["#/", "Home"], "Kanji parts"),
    h("ul", { class: "cards kanji-grid" }, hits.map(k =>
      h("li", { class: "card kanji" }, h("div", { class: "kanji-head" },
        h("span", { class: "k", lang: "ja" }, k.char),
        h("div", {}, h("p", { class: "meaning" }, k.meanings.join(", ")),
          link("#/lesson/" + k.lesson + "/kanji", "Lesson " + k.lesson + " →")))))));
}

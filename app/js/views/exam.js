import { h, add, fill, notFound, page, crumbs, btn, btnLink, chip, bar } from "../ui.js";
import * as D from "../data.js";
import * as G from "../gen.js";
import * as store from "../store.js";
import { runQuiz, summarize, results, breakdown } from "../quiz.js";
import { rng, sample, shuffle, pct } from "../util.js";
import { setGuard } from "../router.js";
import * as tts from "../tts.js";

const SECTION_LABEL = { kanji: "Kanji", vocab: "Vocabulary", grammar: "Grammar", reading: "Reading", listening: "Listening" };

/* Shared builders */

/** Kanji questions use only words written with kanji learned by lesson `upto`. */
function vocabQs(words, tests, ks, r, { reading, ortho, context }, upto) {
  const learned = G.learnedKanji(ks.list, upto);
  const eligible = G.wordsWithLearnedKanji(words, learned);
  const picked = sample(eligible, reading + ortho, r);
  const asKanji = (q) => ({ ...q, section: "kanji" });
  return [
    ...picked.slice(0, reading).map((w) => asKanji(G.readingQ(w, eligible, r))),
    ...picked.slice(reading).map((w) => asKanji(G.orthographyQ(w, [...learned], r))),
    ...sample(tests.filter((t) => t.type === "vocab"), context, r).map((t) => G.fromTest(t, r)),
  ];
}

function grammarQs(tests, r, { form, order }) {
  // No two questions on the same grammar point if we can avoid it.
  const seen = new Set();
  const take = (list, n) => {
    const out = [], skipped = [];
    for (const t of shuffle(list, r)) {
      if (out.length === n) break;
      if (t.grammar.some((g) => seen.has(g)) && list.length > n * 2) { skipped.push(t); continue; }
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
  return {
    reading: rd.passages.flatMap((p) => p.questions.map((q) => G.fromReading(rd, p, q, r))),
    listening: ls.items.map((it) => G.fromListening(ls, it)),
  };
}

function sectionTable(bySection) {
  return h("table", { class: "breakdown" }, h("thead", {}, h("tr", {}, h("th", {}, "Section"), h("th", {}, "Score"))),
    h("tbody", {}, Object.entries(bySection).map(([k, v]) => h("tr", {}, h("td", {}, SECTION_LABEL[k] || k), h("td", {}, `${v.ok}/${v.total}`, " ", bar(pct(v.ok, v.total), k))))));
}

function audioCheck() {
  const out = h("p", { class: "sub" }, "Checking for a Japanese voice…");
  tts.ready().then((ok) => {
    fill(out, ok ? "Japanese audio is available. " : "No Japanese voice was found on this device, so listening questions will show their script to read instead. ",
      ok ? btn("Test audio", () => tts.say("これは テストです。"), "small") : null);
  });
  return out;
}

/* ---------- checkpoint tests ---------- */

export async function checkpoint({ k }) {
  k = Number(k);
  if (!(Number.isInteger(k) && k >= 1 && k <= 10)) throw notFound("There are checkpoints 1 to 10.");
  const a = k * 5 - 4, b = k * 5;
  const level = k <= 5 ? "n5" : "n4", LV = level.toUpperCase();
  const info = store.testInfo(`cp${k}`);
  const root = h("div");
  async function start() {
    root.replaceChildren(h("p", { class: "loading-text", role: "status" }, "Preparing the test…"));
    const r = rng();
    const [words, tests, ks, sets, sents] = await Promise.all([D.vocabRange(a, b), D.testsRange(a, b), D.kanjiSet(a), setQs(`checkpoint-${k}`, r, level), D.sentencesRange(a, b)]);
    const vocab = vocabQs(words, tests, ks, r, { reading: 3, ortho: 2, context: 5 }, b);
    // N4 lessons have no word-in-context test questions: use the words' fill-in sentences,
    // and where those aren't written yet, more grammar questions take their place.
    const byId = Object.fromEntries(words.map((w) => [w.id, w]));
    const extra = 5 - vocab.filter((q) => q.section !== "kanji").length;
    vocab.push(...sample(Object.values(sents).filter((s) => byId[s.word]), Math.max(0, extra), r).map((s) => G.sentenceQ(s, byId[s.word], r)));
    const missing = 5 - vocab.filter((q) => q.section !== "kanji").length;
    const qs = [...vocab, ...grammarQs(tests, r, { form: 7 + missing, order: 3 }), ...sets.reading, ...sets.listening];
    const next = k === 5 ? "#/mock" : k === 10 ? "#/n4" : `#/lesson/${b + 1}`;
    const nextText = k === 5 ? "On to the mock exam →" : k === 10 ? "Back to N4 →" : `On to lesson ${b + 1} →`;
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
      h("li", {}, level === "n5" ? "Vocabulary: 5 questions (words in context)" : "Vocabulary and grammar: 5 more questions"),
      h("li", {}, "Grammar: 10 questions (forms and ★ sentence order)"),
      h("li", {}, "Reading: 5 passages, 10 questions"),
      h("li", {}, "Listening: 9 questions")),
    h("p", {}, "50 minutes. You can go back and change answers before you submit. Pass with 70%."),
    audioCheck(),
    info ? h("p", {}, "Best so far: ", h("strong", {}, `${info.best}%`), " ", info.passed ? chip("Passed", "passed") : null) : null,
    btn("Start the checkpoint →", start, "primary"));
  return page(`Checkpoint ${k}`, crumbs(["#/", "Home"], [`#/${level}`, LV], `Checkpoint ${k}`), root);
}

/* ---------- N5 mock exam ---------- */

const MOCK = [
  { key: "s1", title: "言語知識（文字・語彙）Vocabulary", minutes: 20 },
  { key: "s2", title: "言語知識（文法）・読解 Grammar & Reading", minutes: 40 },
  { key: "s3", title: "聴解 Listening", minutes: 30 },
];

/** Real N5 scoring: sections 1+2 → 0–120, listening → 0–60. Pass: 80 total, ≥38 and ≥19. */
export function mockScore(sec) {
  const lang = sec.s1.total + sec.s2.total ? Math.round(((sec.s1.ok + sec.s2.ok) / (sec.s1.total + sec.s2.total)) * 120) : 0;
  const listen = sec.s3.total ? Math.round((sec.s3.ok / sec.s3.total) * 60) : 0;
  const total = lang + listen;
  return { lang, listen, total, passed: total >= 80 && lang >= 38 && listen >= 19 };
}

export async function mock() {
  const info = store.testInfo("mock1");
  const root = h("div");

  async function start() {
    root.replaceChildren(h("p", { class: "loading-text", role: "status" }, "Preparing the exam…"));
    const r = rng();
    const [words, tests, ks, sets] = await Promise.all([D.vocabRange(1, 25), D.testsRange(1, 25), D.kanjiSet(), setQs("mock-1", r)]);
    const sections = {
      s1: vocabQs(words, tests, ks, r, { reading: 7, ortho: 5, context: 9 }, 25),
      s2: [...grammarQs(tests, r, { form: 9, order: 4 }), ...sets.reading],
      s3: sets.listening,
    };
    const done = {};
    const run = (idx) => {
      const s = MOCK[idx];
      runQuiz(root, {
        title: `${idx + 1}/3 · ${s.title}`, questions: sections[s.key], mode: "exam", timeLimit: s.minutes * 60, passMark: 0,
        onDone: (res) => {
          done[s.key] = res;
          if (idx < 2) {
            const nx = MOCK[idx + 1];
            setGuard(() => "Leave the mock exam? Your progress will be lost.");
            return h("div", { class: "results" }, h("h2", { tabindex: "-1" }, `Section ${idx + 1} finished`),
              res.timeUp ? h("p", { class: "notice" }, "Time ran out, so your answers were submitted.") : null,
              h("p", {}, `Next: ${nx.title} — ${nx.minutes} minutes.`),
              h("p", { class: "sub" }, "Take a short break if you like. The timer starts when you press Start."),
              btn(`Start section ${idx + 2} →`, () => { setGuard(null); run(idx + 1); }, "primary"));
          }
          return final(done);
        },
      });
    };
    run(0);
  }

  function final(done) {
    const sc = mockScore(done);
    const all = summarize([...done.s1.items, ...done.s2.items, ...done.s3.items].map((x) => x.q),
      [...done.s1.items, ...done.s2.items, ...done.s3.items].map((x) => x.picked), 0);
    store.recordTest("mock1", { score: sc.total, passed: sc.passed, lang: sc.lang, listen: sc.listen });
    const el = results({ ...all, passed: sc.passed }, { onRetry: start, backHref: "#/n5", backText: "Back to N5", resultTitle: "N5 mock exam results" });
    el.querySelector(".score").textContent = `${sc.total} / 180`;
    el.querySelector(".score").className = `score ${sc.passed ? "pass" : "fail"}`;
    el.querySelector(".score").nextSibling.textContent = sc.passed
      ? "Pass ✓ — at this level you're ready for the real JLPT N5."
      : "Not a pass yet. The real N5 needs 80/180 overall, at least 38/120 in language knowledge and reading, and at least 19/60 in listening.";
    el.insertBefore(h("table", { class: "breakdown" }, h("tbody", {},
      h("tr", {}, h("td", {}, "Language knowledge (vocabulary, grammar) · Reading"), h("td", {}, `${sc.lang} / 120 `, sc.lang >= 38 ? "✓" : "✗ (need 38)")),
      h("tr", {}, h("td", {}, "Listening"), h("td", {}, `${sc.listen} / 60 `, sc.listen >= 19 ? "✓" : "✗ (need 19)")),
      h("tr", {}, h("th", {}, "Total"), h("th", {}, `${sc.total} / 180 `, sc.total >= 80 ? "✓" : "✗ (need 80)")))), el.querySelector("table"));
    return el;
  }

  add(root, 
    h("p", { class: "lead" }, "A full practice exam in the JLPT N5 format, using everything from lessons 1–25."),
    h("table", { class: "breakdown" }, h("thead", {}, h("tr", {}, h("th", {}, "Section"), h("th", {}, "Time"), h("th", {}, "Questions"))),
      h("tbody", {},
        h("tr", {}, h("td", {}, MOCK[0].title), h("td", {}, "20 min"), h("td", {}, "21: kanji reading 7, writing 5, words in context 9")),
        h("tr", {}, h("td", {}, MOCK[1].title), h("td", {}, "40 min"), h("td", {}, "24: grammar 9, ★ order 4, reading 11")),
        h("tr", {}, h("td", {}, MOCK[2].title), h("td", {}, "30 min"), h("td", {}, "24: task 7, point 6, expressions 5, quick response 6")))),
    h("p", {}, "Scored like the real test: language knowledge and reading count for 120 points, listening for 60. You pass with 80/180, as long as you also get at least 38 and 19 in the two parts."),
    h("p", { class: "sub" }, "Find a quiet place and about 1.5 hours. Each section has its own timer. Leaving the page loses your answers."),
    audioCheck(),
    info ? h("p", {}, "Best so far: ", h("strong", {}, `${info.best} / 180`), " ", info.passed ? chip("Passed", "passed") : null) : null,
    btn("Start the mock exam →", start, "primary"));
  return page("N5 mock exam", crumbs(["#/", "Home"], ["#/n5", "N5"], "Mock exam"), root);
}

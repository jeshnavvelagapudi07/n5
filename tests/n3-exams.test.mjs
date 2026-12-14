// Run with node --test tests/n3-exams.test.mjs
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { getMode, setMode } from "../app/js/kana.js";

// Use the same exam builder as the browser, with the real JSON files.
const originalFetch = globalThis.fetch;
let buildExam, scoreExam, drillKinds;
before(async () => {
  globalThis.location = { hash: "" };
  globalThis.fetch = async (url) => new Response(await readFile(url));
  ({ buildExam, scoreExam, drillKinds } = await import("../app/js/views/jlpt.js"));
});
after(() => {
  globalThis.fetch = originalFetch;
  delete globalThis.location;
});

const counts = [[8, 6, 11, 5, 5], [13, 5, 5, 4, 6, 4, 2], [6, 6, 3, 4, 9]];
const questions = (sections) => sections.flatMap((s) => s.mondai.flatMap((m) => m.qs));
function checkPaper(sections) {
  assert.deepEqual(sections.map((s) => s.minutes), [30, 70, 40]);
  assert.deepEqual(sections.map((s) => s.mondai.map((m) => m.count)), counts);
  assert.deepEqual(sections.map((s) => s.mondai.map((m) => m.qs.length)), counts);
  const qs = questions(sections);
  assert.equal(new Set(qs.map((q) => q.id)).size, 102);
  for (const q of qs) {
    const size = ["expression", "response"].includes(q.type) ? 3 : 4;
    assert.equal(q.choices.length, size, q.id);
    assert.equal(new Set(q.choices).size, size, q.id);
    assert.ok(q.choices[q.answer], q.id);
    if (q.listening) assert.deepEqual(q.choices, q.listening.choices, "preserve spoken answer numbers");
  }
}

test("all five fixed N3 mocks have distinct papers and matching recording sets", async () => {
  const ids = new Set();
  setMode("kana");
  for (const n of [1, 2, 3, 4, 5]) {
    const { sections, furi } = await buildExam(String(n), {}, "n3");
    checkPaper(sections);
    assert.equal(getMode(), "kana", "leave the learner's settings alone");
    assert.deepEqual(furi.segs("電車"), [{ t: "電車" }]);
    for (const q of questions(sections)) {
      assert.ok(!ids.has(q.id), `duplicate on mock ${n}: ${q.id}`);
      ids.add(q.id);
      if (q.listening || q.passage) assert.ok(q.id.startsWith(`n3-mock${n}-`), q.id);
    }
  }
});

test("N3 random mocks use full-length passages, keep their seed on resume and vary across attempts", async () => {
  const random = async (seed) => (await buildExam("random", {}, "n3", seed)).sections;
  const first = await random(12);
  assert.deepEqual(first, await random(12));
  checkPaper(first);
  for (const seed of [1, 4, 20, 51, 70, 75]) {
    const next = await random(seed);
    checkPaper(next);
    assert.notDeepEqual(questions(first).map((q) => q.id), questions(next).map((q) => q.id));
  }
});

test("N3 scoring counts cloze in language, requires 95 overall and 19 in every area", () => {
  // Isolate the scoring rules from content. Answer the first n questions in
  // each group correctly and leave the others blank.
  const papers = [...new Set(drillKinds("n3").map((d) => d.section))];
  const sections = papers.map((s) => ({ ...s, mondai: s.mondai.map((m) => ({
    ...m, qs: Array.from({ length: m.count }, () => ({ answer: 0 })),
  })) }));
  const score = (correct) => {
    const answers = {};
    correct.forEach((row, i) => row.forEach((n, j) => {
      for (let k = 0; k < n; k++) answers[`s${i + 1}-${j + 1}-${k}`] = 0;
    }));
    const { lang, reading, listen, total, passed } = scoreExam(sections, answers, "n3");
    return [lang, reading, listen, total, passed];
  };
  assert.deepEqual(score(counts), [60, 60, 60, 180, true]);
  assert.deepEqual(score([]), [0, 0, 0, 0, false]);
  const second = [13, 5, 5, 1, 4], third = [6, 2, 1];
  assert.deepEqual(score([[5, 6, 11, 5, 5], second, third]), [57, 19, 19, 95, true]);
  assert.deepEqual(score([[4, 6, 11, 5, 5], second, third]), [56, 19, 19, 94, false]);
  assert.deepEqual(score([[8, 6, 4], [0, 0, 0, 4, 6, 4, 2], counts[2]]), [18, 60, 60, 138, false]);
  assert.deepEqual(score([counts[0], [13, 5, 5, 2, 3], counts[2]]), [60, 18, 60, 138, false]);
  assert.deepEqual(score([counts[0], counts[1], [6, 3]]), [60, 60, 18, 138, false]);
});

test("each of the 17 N3 drills builds its advertised question or passage count", async () => {
  const drills = drillKinds("n3");
  assert.equal(drills.length, 17);
  for (const { kind, drill } of drills) {
    const size = drill.n ?? drill.p;
    const { sections } = await buildExam("random", { [kind]: size }, "n3", `drill-${kind}`);
    const { qs } = sections.flatMap((s) => s.mondai).find((m) => m.kind === kind);
    assert.equal(drill.n ? qs.length : new Set(qs.map((q) => q.passage.id)).size, size, kind);
    assert.ok(drill.min > 0);
  }
});

test("N4 and N5 still combine language and reading into one 120-point score", async () => {
  for (const level of ["n4", "n5"]) {
    const { sections } = await buildExam("1", {}, level);
    const answers = {};
    for (const s of sections) for (const m of s.mondai) m.qs.forEach((q, i) => {
      answers[`${s.key}-${m.no}-${i}`] = q.answer;
    });
    const score = scoreExam(sections, answers, level);
    assert.deepEqual([score.lang, score.reading, score.listen, score.total, score.passed], [120, undefined, 60, 180, true]);
  }
});

test("N3 lessons cover every word with one playable fill-in question", async () => {
  const load = async path => JSON.parse(await readFile("data/n3/" + path, "utf8"));
  const lessons = await load("lessons.json");
  assert.deepEqual(lessons.map(l => l.id), Array.from({ length: 25 }, (_, i) => i + 51));
  const ids = new Set();
  for (const lesson of lessons) {
    assert.ok(lesson.files.includes("sentences"));
    const { words } = await load(lesson.vocab.file);
    assert.equal(words.length, lesson.vocab.count);
    assert.deepEqual(new Set(words.map(w => w.part)), new Set([1, 2, 3, 4]));
    const { questions } = await load("sentences/lesson-" + lesson.id + ".json");
    const byWord = new Map(questions.map(q => [q.word, q]));
    assert.equal(questions.length, words.length);
    for (const word of words) {
      assert.ok(word.jmdict && !ids.has(word.id), word.id);
      ids.add(word.id);
      const item = byWord.get(word.id);
      assert.equal(item.q.split("（　）").length, 2, word.id);
      assert.equal(item.choices.length, 4);
      assert.equal(new Set(item.choices).size, 4);
      assert.equal(item.choices[item.answer], word.kana, word.id);
    }
  }
  assert.equal(ids.size, 1687);
});

test("numbered papers ignore history and fresh papers rotate available pools at every level", async () => {
  const store = await import("../app/js/store.js");
  const state = store.get(), previous = state.seen;
  try {
    for (const lv of ["n5", "n4", "n3"]) {
      state.seen = {};
      const fixed = (await buildExam("1", {}, lv)).sections;
      const a = (await buildExam("random", {}, lv, 200)).sections;
      state.seen = Object.fromEntries(questions(a).map((q) => [q.id, 1]));
      const b = (await buildExam("random", {}, lv, 200)).sections;
      assert.deepEqual(questions((await buildExam("1", {}, lv)).sections), questions(fixed));
      assert.deepEqual(b.map((s) => s.minutes), fixed.map((s) => s.minutes));
      for (const m of b.flatMap((s) => s.mondai)) {
        assert.equal(m.qs.length, m.count, lv + " " + m.kind);
        if (["context", "grammar", "order", "short", "task", "point"].includes(m.kind)) {
          assert.ok(m.qs.every((q) => !state.seen[q.id]), lv + " " + m.kind);
        }
      }
    }
  } finally { state.seen = previous; }
});

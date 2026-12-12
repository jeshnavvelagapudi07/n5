// Run: node --test tests/
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as G from "../app/js/gen.js";
import * as S from "../app/js/srs.js";
import { rng, shuffle, hash } from "../app/js/util.js";

const D = (p) => JSON.parse(readFileSync(new URL(`../data/n5/${p}`, import.meta.url), "utf8"));
const pad = (n) => String(n).padStart(2, "0");
const lessons = D("lessons.json");
const kanji = D("kanji.json");
const kanjiSet = new Set(kanji.map((k) => k.char));
const kanjiList = [...kanjiSet];
const words = lessons.flatMap((l) => D(`vocab/lesson-${pad(l.id)}.json`).words.map((w) => ({ ...w, lesson: l.id })));
const tests = lessons.flatMap((l) => D(`tests/lesson-${pad(l.id)}.json`).questions);

function valid(q, n = 4) {
  assert.equal(q.choices.length, n, `${q.id}: ${n} choices, got ${JSON.stringify(q.choices)}`);
  assert.equal(new Set(q.choices).size, n, `${q.id}: duplicate choices ${JSON.stringify(q.choices)}`);
  assert.ok(q.answer >= 0 && q.answer < n, `${q.id}: answer index`);
  assert.ok(q.prompt !== undefined && q.section && q.type && q.ref, `${q.id}: fields`);
}

test("rng is deterministic and shuffle keeps items", () => {
  const a = rng("x"), b = rng("x");
  assert.equal(a(), b());
  assert.deepEqual(shuffle([1, 2, 3, 4], rng(1)).sort(), [1, 2, 3, 4]);
  assert.equal(hash("abc"), hash("abc"));
});

test("meaning / reverse questions for every word", () => {
  const r = rng(7);
  for (const w of words) {
    const m = G.meaningQ(w, words, r); valid(m);
    assert.equal(m.choices[m.answer], G.shortMeaning(w.meaning));
    const v = G.reverseQ(w, words, r); valid(v);
    assert.equal(v.choices[v.answer], G.display(w));
  }
});

test("kanji reading questions: correct reading, plausible distractors", () => {
  const r = rng(3);
  const kw = words.filter((w) => G.n5KanjiWord(w, kanjiSet));
  assert.ok(kw.length > 150, `enough N5-kanji words (${kw.length})`);
  for (const w of kw) {
    const q = G.readingQ(w, kw, r); valid(q);
    assert.equal(q.choices[q.answer], w.kana);
  }
});

test("orthography questions never offer the right spelling twice", () => {
  const r = rng(5);
  for (const w of words.filter((w) => G.n5KanjiWord(w, kanjiSet))) {
    const q = G.orthographyQ(w, kanjiList, r); valid(q);
    assert.equal(q.choices[q.answer], w.kanji);
    for (const c of q.choices) assert.equal([...c].length, [...w.kanji].length);
  }
});

test("kana variants", () => {
  const v = G.kanaVariants("がっこう");
  assert.ok(v.includes("がこう") && v.includes("かっこう") && v.includes("がっこ"));
  assert.ok(!v.includes("がっこう"));
  assert.ok(G.kanaVariants("きょう").includes("きよう"));
});

test("kanji questions for all 120 kanji", () => {
  const r = rng(9);
  assert.equal(kanji.length, 120);
  for (const k of kanji) {
    valid(G.kanjiMeaningQ(k, kanji, r));
    const q = G.kanjiExampleQ(k, words, r); valid(q);
    assert.ok(k.examples.some((e) => e.kana === q.choices[q.answer]));
  }
});

test("stored test questions convert correctly", () => {
  const r = rng(11);
  for (const t of tests) {
    const q = G.fromTest(t, r); valid(q);
    if (t.type === "order") {
      assert.equal(q.choices[q.answer], t.pieces[t.order[t.star]]);
      assert.ok(!/＿＿|★/.test(q.full), `${t.id} filled`);
      const f = q.full.replace(/\s/g, ""), w = t.why.split(/—| - /)[0].replace(/\s/g, "");
      assert.ok(f.includes(w) || w.includes(f), `${t.id} order matches explanation: ${q.full} / ${t.why}`);
    } else assert.equal(q.choices[q.answer], t.choices[t.answer]);
  }
});

test("reading and listening sets convert", () => {
  for (const s of ["checkpoint-1", "checkpoint-2", "checkpoint-3", "checkpoint-4", "checkpoint-5", "mock-1"]) {
    const rd = D(`reading/${s}.json`), ls = D(`listening/${s}.json`);
    for (const p of rd.passages) for (const q of p.questions) {
      const x = G.fromReading(rd, p, q, rng(1)); valid(x);
      assert.equal(x.choices[x.answer], q.choices[q.answer]);
    }
    for (const it of ls.items) valid(G.fromListening(ls, it), it.choices.length);
  }
});

test("lesson test generation works for every lesson", () => {
  for (const l of lessons) {
    const lw = words.filter((w) => w.lesson === l.id);
    const qs = G.generatedFor(lw, words, kanjiSet, kanjiList, rng(l.id));
    assert.equal(qs.length, 10, `lesson ${l.id}`);
    qs.forEach((q) => valid(q));
    assert.equal(new Set(qs.map((q) => q.ref.vocabId)).size, 10, `lesson ${l.id} distinct words`);
    const parts = Math.max(...lw.map((w) => w.part));
    for (let p = 1; p <= parts; p++) G.vocabPartQuiz(lw.filter((w) => w.part === p), words, rng(p)).forEach((q) => valid(q));
  }
});

test("srs stages and intervals", () => {
  const t0 = 1_000_000;
  let it = S.learn(t0);
  assert.equal(it.s, 1);
  assert.equal(it.due, t0 + 4 * 3600e3);
  assert.ok(!S.isDue(it, t0));
  it = S.answer(it, true, t0); assert.equal(it.s, 2); assert.equal(it.due, t0 + 8 * 3600e3);
  for (let i = 0; i < 3; i++) it = S.answer(it, true, t0);
  assert.equal(it.s, 5);
  it = S.answer(it, false, t0); assert.equal(it.s, 3, "drops two stages past a week");
  it = S.answer(it, false, t0); assert.equal(it.s, 2);
  it = S.answer({ s: 1, due: 0, ok: 0, bad: 0 }, false, t0); assert.equal(it.s, 1);
  let done = { s: 8, due: 0, ok: 0, bad: 0 };
  done = S.answer(done, true, t0);
  assert.equal(done.s, S.DONE); assert.equal(done.due, null); assert.ok(!S.isDue(done, Infinity));
  const srs = { a: { s: 1, due: 5 }, b: { s: 2, due: 3 }, c: { s: 2, due: 50 }, d: { s: 9, due: null } };
  assert.deepEqual(S.dueKeys(srs, 10), ["b", "a"]);
  assert.equal(S.nextDue(srs, 10), 50);
});

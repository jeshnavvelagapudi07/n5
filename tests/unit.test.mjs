// Run: node --test tests/
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as G from "../app/js/gen.js";
import * as S from "../app/js/srs.js";
import { rng, shuffle, hash, hasKanji } from "../app/js/util.js";
import * as KANA from "../app/js/kana.js";

const D = (p) => JSON.parse(readFileSync(new URL(`../data/n5/${p}`, import.meta.url), "utf8"));
const pad = (n) => String(n).padStart(2, "0");
const lessons = D("lessons.json");
const kanji = D("kanji.json");
const kanjiSet = new Set(kanji.map((k) => k.char));
const kanjiList = [...kanjiSet];
const words = lessons.flatMap((l) => D(`vocab/lesson-${pad(l.id)}.json`).words.map((w) => ({ ...w, lesson: l.id })));
const tests = lessons.flatMap((l) => D(`tests/lesson-${pad(l.id)}.json`).questions);
KANA.setTable(D("kana.json"));
KANA.setMode("kanji"); // most generator tests check the original spellings
const inKana = (fn) => { KANA.setMode("kana"); try { return fn(); } finally { KANA.setMode("kanji"); } };
const noKanji = (q) => [q.prompt, q.full, q.why, ...q.choices].filter(Boolean).every((x) => !hasKanji(x));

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

test("review stages and local calendar windows", () => {
  const t0 = new Date(2027,2,13,23,59,58).getTime();
  const tomorrow = new Date(2027,2,14).getTime(), expiry = new Date(2027,2,15).getTime();
  let it = S.learn(t0);
  assert.equal(it.s, 1);
  assert.equal(it.due, tomorrow);
  assert.equal(S.nextDue({it}, t0), tomorrow);
  assert.ok(S.isDue(it, tomorrow));
  assert.ok(S.isDue(it, expiry - 1));
  assert.ok(!S.isDue(it, expiry));
  assert.equal(S.nextDue({it}, expiry), null);
  assert.ok(S.isDue({s:1, due:t0+4*3600e3, ok:0, bad:0},tomorrow));
  assert.ok(!S.isDue(it, t0));
  it = S.answer(it, true, tomorrow); assert.equal(it.s, 2); assert.equal(it.due, null); assert.ok(!S.isDue(it, tomorrow));
  for (let i = 0; i < 3; i++) it = S.answer(it, true, t0);
  assert.equal(it.s, 5);
  it = S.answer(it, false, t0); assert.equal(it.s, 3, "drops two stages past a week");
  it = S.answer(it, false, t0); assert.equal(it.s, 2);
  it = S.answer({ s: 1, due: 0, ok: 0, bad: 0 }, false, t0); assert.equal(it.s, 1);
  let done = { s: 8, due: 0, ok: 0, bad: 0 };
  done = S.answer(done, true, t0);
  assert.equal(done.s, S.DONE); assert.equal(done.due, null); assert.ok(!S.isDue(done, Infinity));
  const srs = { a:S.learn(t0), b:S.learn(t0-100), c:S.learn(tomorrow), d:done };
  assert.deepEqual(S.dueKeys(srs, tomorrow), ["b", "a"]);
  assert.equal(S.nextDue(srs, tomorrow), expiry);
  assert.deepEqual(S.dueKeys(srs, expiry), ["c"]);
});

test("kana mode: vocabulary quizzes, lesson tests and stored questions contain no kanji", () => inKana(() => {
  const r = rng(21);
  for (const l of lessons) {
    const lw = words.filter((w) => w.lesson === l.id);
    for (const q of G.lessonVocabQs(lw, words, r)) assert.ok(noKanji(q), `${q.id}: ${q.prompt} ${q.choices}`);
    for (let p = 1; p <= Math.max(...lw.map((w) => w.part)); p++)
      for (const q of G.vocabPartQuiz(lw.filter((w) => w.part === p), words, r)) assert.ok(noKanji(q), `${q.id}: ${q.choices}`);
  }
  for (const t of tests) {
    const q = G.fromTest(t, r); valid(q);
    assert.ok(noKanji(q), `${t.id}: ${q.prompt} | ${q.choices} | ${q.full ?? ""} | ${q.why}`);
    if (t.type === "order") assert.ok(!/＿＿|★/.test(q.full));
  }
  for (const s of ["checkpoint-1", "checkpoint-2", "checkpoint-3", "checkpoint-4", "checkpoint-5", "mock-1"]) {
    const rd = D(`reading/${s}.json`), ls = D(`listening/${s}.json`);
    for (const p of rd.passages) {
      p.kana.forEach((k) => assert.ok(!hasKanji(k), `${p.id} kana line`));
      for (const q of p.questions) assert.ok(noKanji(G.fromReading(rd, p, q, r)), q.id);
    }
    for (const it of ls.items) assert.ok(noKanji(G.fromListening(ls, it)), it.id);
  }
  const kt = D("kana.json");
  for (const [k, v] of Object.entries(kt.strings)) assert.ok(!hasKanji(v), `string: ${k} → ${v}`);
}));

test("kanji test for every lesson only uses kanji learned so far", () => {
  const r = rng(31);
  for (const l of lessons) {
    const qs = G.kanjiTestQs(l.id, kanji, words, r);
    assert.ok(qs.length >= Math.min(8, l.kanji.length + 4), `lesson ${l.id}: ${qs.length} questions`);
    const learned = G.learnedKanji(kanji, l.id);
    for (const q of qs) {
      valid(q);
      if (q.type === "kanji-reading") assert.ok([...q.prompt].every((c) => !/[\u4e00-\u9fff]/.test(c) || learned.has(c)), `lesson ${l.id}: ${q.prompt}`);
      if (q.type === "orthography") assert.ok([...q.choices[q.answer]].every((c) => !/[\u4e00-\u9fff]/.test(c) || learned.has(c)), `lesson ${l.id}: ${q.choices[q.answer]}`);
    }
    assert.equal(qs.filter((q) => q.type === "kanji-meaning").length, l.kanji.length);
  }
});

test("merging two copies of progress loses nothing", async () => {
  const { merge } = await import("../app/js/store.js");
  const base = { v: 1, created: 100, settings: { script: "kana" }, streak: { last: null, count: 0 }, activity: {} };
  const phone = { ...base, updated: 200, settings: { script: "kana", kana: true },
    lessons: { 1: { done: { vocab1: 1 }, scores: { test: 80 } } },
    srs: { "w:a": { stage: 3, ok: 3, bad: 0, due: 5 }, "w:b": { stage: 1, ok: 1, bad: 0, due: 1 } },
    tests: { "cp-1": { best: 60, passed: false, history: [{ date: 1, score: 60 }] } },
    streak: { last: "2026-12-01", count: 4 }, activity: { "2026-12-01": 10 } };
  const laptop = { ...base, updated: 300, settings: { script: "both" },
    lessons: { 1: { done: { vocab2: 1 }, scores: { test: 70, ktest: 90 } }, 2: { done: { goal: 1 }, scores: {} } },
    srs: { "w:a": { stage: 1, ok: 1, bad: 0, due: 9 }, "k:x": { stage: 2, ok: 2, bad: 0, due: 3 } },
    tests: { "cp-1": { best: 75, passed: true, history: [{ date: 2, score: 75 }] } },
    streak: { last: "2026-12-02", count: 5 }, activity: { "2026-12-01": 4, "2026-12-02": 7 } };
  const m = merge(phone, laptop);
  assert.deepEqual(m.lessons[1].done, { vocab1: 1, vocab2: 1 });
  assert.deepEqual(m.lessons[1].scores, { test: 80, ktest: 90 });
  assert.ok(m.lessons[2]);
  assert.equal(m.srs["w:a"].stage, 3, "the copy with more reviews wins");
  assert.ok(m.srs["w:b"] && m.srs["k:x"]);
  assert.equal(m.tests["cp-1"].best, 75);
  assert.equal(m.tests["cp-1"].passed, true);
  assert.equal(m.tests["cp-1"].history.length, 2);
  assert.equal(m.settings.script, "both", "settings from the newer copy");
  assert.equal(m.settings.kana, undefined);
  assert.equal(m.streak.count, 5);
  assert.deepEqual(m.activity, { "2026-12-01": 10, "2026-12-02": 7 });
  assert.equal(m.updated, 300);
  assert.deepEqual(merge(m, m).srs, m.srs, "merging with itself changes nothing");
  assert.deepEqual(merge(null, laptop).lessons, merge(laptop, null).lessons);
});

test("sentence questions: one per word, kana only, valid choices", async () => {
  const { readdirSync } = await import("node:fs");
  const files = readdirSync(new URL("../data/n5/sentences/", import.meta.url)).filter((f) => f.endsWith(".json"));
  assert.ok(files.length >= 3);
  const ids = new Set(words.map((w) => w.id));
  const r = rng(5);
  for (const f of files) {
    for (const s of D(`sentences/${f}`).questions) {
      assert.ok(ids.has(s.word), s.id);
      const w = words.find((x) => x.id === s.word);
      const q = G.sentenceQ(s, w, r);
      valid(q);
      assert.equal(q.choices[q.answer], s.choices[s.answer]);
      assert.ok(!hasKanji(q.prompt) && q.choices.every((c) => !hasKanji(c)), s.id);
    }
  }
  const l1 = Object.fromEntries(D("sentences/lesson-01.json").questions.map((q) => [q.word, q]));
  const part = G.vocabPartQuiz(words.filter((w) => w.lesson === 1), words, rng(1), l1);
  assert.ok(part.filter((q) => q.type === "sentence").length >= part.length / 2, "mostly sentence questions");
});

test("furigana: kanji runs line up with their kana", async () => {
  const F = await import("../app/js/furigana.js");
  const fmt = (segs) => segs.map((x) => (x.rt ? `${x.t}(${x.rt})` : x.t)).join("");
  assert.equal(fmt(F.segments("来週 京都へ 行きます。", "らいしゅう きょうとへ いきます。")), "来週(らいしゅう) 京都(きょうと)へ 行(い)きます。");
  assert.equal(fmt(F.segments("9時に 来ます", "9じに きます")), "9時(じ)に 来(き)ます");
  assert.equal(F.segments("今日は", "あした"), null);
  const d = F.dictionary();
  d.add("学校へ 行きます", "がっこうへ いきます");
  d.add("毎日 勉強します", "まいにち べんきょうします");
  assert.equal(fmt(d.segs("毎日学校へ")), "毎日(まいにち)学校(がっこう)へ");
});

test("pictures: every illustration the listening pictures use is in app/pics", () => {
  const src = readFileSync(new URL("../app/js/pictures.js", import.meta.url), "utf8");
  const notIcons = new Set(["aria-hidden", "font-size", "font-weight", "text-anchor", "hand-b", "sky-b", "stroke-width"]);
  const names = [...new Set([...src.matchAll(/"([a-z]+(?:-[a-z]+)+)"/g)].map((m) => m[1]))].filter((n) => !n.startsWith("pic-") && !notIcons.has(n));
  const missing = names.filter((n) => { try { readFileSync(new URL(`../app/pics/${n}.svg`, import.meta.url)); return false; } catch { return true; } });
  assert.deepEqual(missing, []);
});

test("app code never builds HTML from strings (no XSS sinks: register SEC-01)", async () => {
  const { readdir, readFile } = await import("node:fs/promises");
  const dir = new URL("../app/js/", import.meta.url);
  const files = [];
  for (const sub of ["", "views/"]) for (const f of await readdir(new URL(sub, dir))) if (f.endsWith(".js")) files.push(sub + f);
  const sink = /\.(innerHTML|outerHTML)\s*[+]?=|insertAdjacentHTML\s*\(|document\.write(ln)?\s*\(|\beval\s*\(|new\s+Function\s*\(|setTimeout\s*\(\s*["'`]|setInterval\s*\(\s*["'`]/;
  const hits = [];
  for (const f of files) (await readFile(new URL(f, dir), "utf8")).split("\n").forEach((line, i) => { if (sink.test(line)) hits.push(`app/js/${f}:${i + 1}: ${line.trim()}`); });
  assert.deepEqual(hits, [], "use h()/textContent instead");
  assert.ok(files.length > 30, "scanned the app modules");
});

test("failed cloud saves back off exponentially with jitter, capped at 10 minutes (register API-03)", async () => {
  const { backoff, BATCH_MS } = await import("../app/js/sync.js");
  assert.equal(backoff(0, 0.5), 30_000);
  assert.equal(backoff(1, 0.5), 60_000);
  assert.equal(backoff(10, 0.5), 600_000, "capped");
  assert.equal(backoff(0, 0), 15_000);
  assert.ok(backoff(0, 0.999) < 45_000);
  assert.equal(BATCH_MS, 60_000, "everyday changes are saved at most once a minute (SCL-01)");
});

test("study plan: the AI's weeks are used only if every lesson left appears once, in order; else an even pace", async () => {
  const SP = await import("../app/js/studyplan.js");
  const P = await import("../app/js/plan.js");
  const left = [13, 14, 15, 16, 17];
  const ok = SP.validate({ summary: " Good  start. ", weeks: [{ lessons: [13, 14], focus: "て-form" }, { lessons: [15, 16, 17], focus: "" }, { lessons: [], focus: "" }], mocks: "Mocks.", tips: ["a", "", "b"] }, left, 4);
  assert.deepEqual(ok.weeks.map((w) => w.lessons), [[13, 14], [15, 16, 17]], "empty weeks at the end are dropped");
  assert.equal(ok.summary, "Good start.");
  assert.deepEqual(ok.tips, ["a", "b"]);
  assert.equal(SP.validate({ weeks: [{ lessons: [13, 15, 14, 16, 17] }] }, left, 4), null, "reordered");
  assert.equal(SP.validate({ weeks: [{ lessons: [13, 14, 15, 16] }] }, left, 4), null, "a lesson missing");
  assert.equal(SP.validate({ weeks: [{ lessons: [13, 13, 14, 15, 16, 17] }] }, left, 4), null, "a lesson twice");
  assert.equal(SP.validate({ weeks: left.map((n) => ({ lessons: [n] })) }, left, 4), null, "more weeks than there are");
  assert.equal(SP.validate("nonsense", left, 4), null);
  assert.deepEqual(SP.evenWeeks(left, 2).map((w) => w.lessons), [[13, 14], [15, 16], [17]]);
  // the pace in words, by the day and by the week
  const now = new Date(2026, 11, 13);
  assert.equal(P.paceWords(P.makePlan(new Date(2027, 0, 7), 25, now)), "about 2 lessons a day (10 a week)");
  assert.equal(P.paceWords(P.makePlan(new Date(2027, 6, 4), 50, now)), "1 lesson every 3 days (2 a week)");
  assert.equal(P.paceWords(P.makePlan(new Date(2027, 6, 4), 13, now)), "1 lesson every 14 days (less than 1 a week)");
  assert.equal(P.paceWords(P.makePlan(new Date(2027, 6, 4), 0, now)), "");
});

test("streak freezes: earned every 7 days (2 at most) and used up on missed days", async () => {
  globalThis.localStorage ??= { _: {}, getItem(k) { return this._[k] ?? null; }, setItem(k, v) { this._[k] = String(v); }, removeItem(k) { delete this._[k]; } };
  const store = await import("../app/js/store.js");
  const iso = (back) => { const d = new Date(); d.setDate(d.getDate() - back); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
  store.replace({ v: 1 });
  store.addXP("review", 40); // One more lesson step reaches the default goal.
  const s = store.get();
  assert.equal(store.streak(), 0);
  // a 6-day streak that ended yesterday: today makes 7 and earns a freeze
  s.streak = { last: iso(1), count: 6, freezes: 0 };
  store.completeStep(1, "vocab");
  assert.equal(store.streak(), 7);
  assert.equal(store.freezes(), 1);
  // missed one day: the freeze covers it, and the streak goes on
  s.streak = { last: iso(2), count: 9, freezes: 1 };
  assert.equal(store.streak(), 9, "still alive before studying today");
  store.completeStep(1, "grammar");
  assert.equal(store.streak(), 10);
  assert.equal(store.freezes(), 0);
  assert.equal(store.freezeSaved(), 1);
  // missed two days with one freeze: the streak starts again
  s.streak = { last: iso(3), count: 9, freezes: 1 };
  assert.equal(store.streak(), 0);
  store.completeStep(1, "kanji");
  assert.equal(store.streak(), 1);
  // never more than 2
  s.streak = { last: iso(1), count: 13, freezes: 2 };
  store.completeStep(1, "reading");
  assert.equal(store.freezes(), 2);
});

test("reminders: one a day at most, none after studying, streak / daily / come-back / exam-eve messages", async () => {
  const { decide } = await import("../tools/reminders-logic.mjs");
  const now = new Date("2027-03-10T10:00:00Z"); // 19:00 in Tokyo
  const base = { tz: "Asia/Tokyo", push: true, subs: { d1: {} }, email: false, streak: 5, exam: "", level: "n5" };
  assert.equal(decide({ ...base, lastDay: "2027-03-10" }, now), null, "studied today");
  assert.equal(decide({ ...base, lastDay: "2027-03-09" }, now).kind, "streak");
  assert.match(decide({ ...base, lastDay: "2027-03-09" }, now).title, /5-day streak/);
  assert.equal(decide({ ...base, lastDay: "2027-03-09", lastSent: "2027-03-10" }, now), null, "already sent today");
  assert.equal(decide({ ...base, streak: 0, lastDay: "2027-03-08" }, now).kind, "daily");
  assert.equal(decide({ ...base, lastDay: "2027-03-07" }, now).kind, "comeback");
  assert.equal(decide({ ...base, lastDay: "2027-03-05" }, now), null, "quiet between come-back days");
  assert.equal(decide({ ...base, lastDay: "2027-02-24" }, now).kind, "comeback", "14 days");
  assert.equal(decide({ ...base, lastDay: "2027-02-01" }, now), null, "stops after 14 days");
  assert.equal(decide({ ...base, lastDay: "2027-03-10", exam: "2027-03-11" }, now).kind, "exam", "the evening before the exam, even after studying");
  assert.match(decide({ ...base, lastDay: "2027-03-09", exam: "2027-07-04" }, now).body, /116 days to your JLPT N5/);
  assert.deepEqual(decide({ ...base, push: false, email: true, lastDay: "2027-03-09" }, now).channels, ["email"]);
  assert.equal(decide({ ...base, push: true, subs: {}, email: false, lastDay: "2027-03-09" }, now), null, "push on but no device subscribed");
});

test("robustness: a too-large progress file is refused before parsing", async () => {
  const { importJSON, MAX_IMPORT } = await import("../app/js/store.js");
  assert.throws(() => importJSON(" ".repeat(MAX_IMPORT + 1)), /too large to import/);
});

test("admin stats: totals, active days, lesson funnel, hardest items, streak buckets", async () => {
  const { summarize } = await import("../tools/admin-stats-logic.mjs");
  const now = Date.parse("2027-03-10T12:00:00Z");
  const srs = (bad, ok) => ({ "v:n5-l1-v1": { s: 1, due: 0, ok, bad } });
  const learner = (extra) => ({ state: { settings: {}, lessons: {}, tests: {}, srs: srs(3, 1), activity: {}, streak: {}, ...extra }, bytes: 1000 });
  const s = summarize({
    now,
    users: [{ created: now - 3_600_000, lastSignIn: now, verified: true, providers: ["google.com"] }, { created: now - 40 * 86_400_000, lastSignIn: 0, verified: false, providers: ["password"] }],
    progress: [
      learner({ activity: { "2027-03-10": 2 }, streak: { last: "2027-03-10", count: 8 }, lessons: { 2: { done: { a: 1 }, scores: { test: 95, ktest: 70 } } }, tests: { "jlpt-n5-1": { best: 80, passed: true, history: [{}, {}] }, "kread-1": { best: 300 } } }),
      learner({ activity: { "2027-03-05": 1 }, streak: { last: "2027-03-05", count: 9 }, lessons: { 2: { done: { a: 1 }, scores: { test: 50 } } }, tests: { "jlpt-n5-1": { best: 40, passed: false, history: [{}] } } }),
      learner({ activity: {}, settings: { examLevel: "n4", examDate: "2027-07-05" } }),
    ],
    remind: [{ push: true, email: false, subs: { d1: {} }, sentAt: now - 3_600_000 }, { push: true, email: true, subs: {}, sentAt: null }],
  });
  assert.deepEqual(s.accounts, { total: 2, verified: 1, google: 1, email: 1, new7: 1, signedIn7: 1 });
  assert.deepEqual([s.learners.active1, s.learners.active7, s.learners.active30, s.learners.examDates], [1, 2, 2, 1]);
  assert.deepEqual(s.active.at(-1), ["2027-03-10", 1]);
  assert.deepEqual(s.lessons[1], { n: 2, started: 2, passed: 1 });
  assert.deepEqual(s.levels, { n5: 0, n4: 1, n3: 0, none: 2 });
  assert.deepEqual(Object.fromEntries(s.streaks), { "0": 2, "1–2": 0, "3–6": 0, "7–29": 1, "30+": 0 }, "a streak last active 5 days ago is over");
  assert.deepEqual(s.tests, [{ id: "jlpt-n5-1", group: "Mock exams", learners: 2, passed: 1, attempts: 3, avgBest: 60 }], "speed reading is left out");
  assert.deepEqual(s.hardest, [{ key: "v:n5-l1-v1", learners: 3, ok: 3, bad: 9, missRate: 75 }]);
  assert.deepEqual(s.reminders, { push: 1, email: 1, sent24h: 1 });
  assert.deepEqual(s.storage, { totalBytes: 3000, maxBytes: 1000, limitBytes: 900_000 });
});

test("handwriting: a stroke matches in place, shape and direction; dots are forgiving", async () => {
  const { matchStroke } = await import("../app/js/handwriting.js");
  const line = [[20, 50], [90, 50]];
  assert.deepEqual(matchStroke([[22, 52], [55, 49], [88, 51]], line), { ok: true, why: "" }, "a wobbly but right stroke");
  assert.deepEqual(matchStroke([[88, 51], [22, 52]], line), { ok: false, why: "direction" });
  assert.deepEqual(matchStroke([[54, 15], [54, 95]], line), { ok: false, why: "shape" }, "vertical instead of horizontal");
  assert.deepEqual(matchStroke([[20, 80], [90, 80]], line), { ok: false, why: "shape" }, "right shape, wrong place");
  const dot = [[50, 20], [54, 26]];
  assert.equal(matchStroke([[51, 21], [55, 28]], dot).ok, true);
  assert.equal(matchStroke([[55, 28], [51, 21]], dot).ok, true, "a dot can go either way");
  assert.equal(matchStroke([[51, 22]], dot).ok, true, "a tap is a dot");
});

test("mistake notebook: misses are kept, two right answers clear them, merges keep the latest", async () => {
  const store = await import("../app/js/store.js");
  store.reset?.();
  const q = { id: "t-1", label: "Pick", prompt: "これは（　）です。", choices: ["ほん", "が", "を", "に"], answer: 0, section: "grammar", type: "grammar", ref: { lesson: 2, grammar: "g1" } };
  store.noteAnswer(q, true);
  assert.equal(store.mistakes().length, 0, "a right answer to a question never missed adds nothing");
  store.noteAnswer(q, false);
  store.noteAnswer({ ...q, input: { check: () => true } , id: "typed" }, false);
  store.noteAnswer({ ...q, id: "l", listening: {} }, false);
  assert.deepEqual(store.mistakes().map((m) => m.id), ["t-1"], "typed and listening questions aren't kept");
  assert.equal(store.mistakes()[0].q.ref.lesson, 2);
  store.noteAnswer(q, true);
  assert.equal(store.mistakes().length, 1);
  store.noteAnswer(q, true);
  assert.equal(store.mistakes().length, 0, "cleared after two right answers");
  const a = { v: 1, settings: {}, lessons: {}, srs: {}, tests: {}, streak: {}, activity: {}, mistakes: { x: { q, wrong: 1, right: 0, last: 100 } } };
  const b = { ...a, mistakes: {}, cleared: { x: 200 } };
  assert.deepEqual(Object.keys(store.merge(a, b).mistakes), [], "cleared on another device after the miss");
  const c = { ...a, mistakes: { x: { q, wrong: 2, right: 0, last: 300 } } };
  assert.deepEqual(Object.keys(store.merge(c, b).mistakes), ["x"], "missed again after it was cleared");
  for (let i = 0; i < store.MAX_MISTAKES + 5; i++) store.noteAnswer({ ...q, id: `n${i}` }, false);
  assert.equal(store.mistakes().length, store.MAX_MISTAKES);
});

test("shadowing: what was heard is compared with the sentence or its reading, ignoring punctuation", async () => {
  const { shadowScore, verdict } = await import("../app/js/shadow.js");
  const ja = "ここは 教室です。", kana = "ここは きょうしつです。";
  assert.equal(shadowScore("ここは教室です", ja, kana), 100, "kanji as written");
  assert.equal(shadowScore("ここはきょうしつです", ja, kana), 100, "all kana");
  assert.equal(shadowScore("ココハキョウシツデス", ja, kana), 100, "katakana reads as hiragana");
  assert.ok(shadowScore("そこは教室です", ja, kana) >= 80, "one word off");
  assert.ok(shadowScore("おはようございます", ja, kana) < 40, "a different sentence");
  assert.equal(shadowScore("", ja, kana), 0);
  assert.equal(verdict(90).tone, "ok");
  assert.equal(verdict(70).tone, "good");
  assert.equal(verdict(20).tone, "bad");
});

test("jsonfmt: patch keeps every data file's layout and changes only what was edited", async () => {
  const { patch } = await import("../app/js/jsonfmt.js");
  const { readdirSync } = await import("node:fs");
  const walk = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(new URL(`${e.name}/`, d)) : [new URL(e.name, d)]));
  let seed = 7;
  const rnd = (n) => { seed = (seed * 16807) % 2147483647; return seed % n; };
  const arrays = (v, out = []) => { if (Array.isArray(v)) { if (v.length) out.push(v); v.forEach((x) => arrays(x, out)); } else if (v && typeof v === "object") Object.values(v).forEach((x) => arrays(x, out)); return out; };
  const strs = (v, out = []) => { if (v && typeof v === "object") for (const [k, x] of Object.entries(v)) { if (typeof x === "string") out.push([v, k]); else strs(x, out); } return out; };
  for (const f of walk(new URL("../data/", import.meta.url))) {
    const t = readFileSync(f, "utf8");
    assert.equal(patch(t, JSON.parse(t)), t, `${f}: unchanged`);
    for (let op = 0; op < 4; op++) {
      const v = JSON.parse(t), a = arrays(v), s = strs(v);
      if (op === 0 && s.length) { const [o, k] = s[rnd(s.length)]; o[k] += " — fixed \"x\"\n"; }
      if (op === 1 && a.length) { const x = a[rnd(a.length)]; x.splice(rnd(x.length), 1); }
      if (op === 2 && a.length) { const x = a[rnd(a.length)], i = rnd(x.length); x.splice(i + 1, 0, structuredClone(x[i])); }
      if (op === 3) { const objs = s.map(([o]) => o).filter((o) => !Array.isArray(o)); if (objs.length) objs[rnd(objs.length)].added = ["a", 1]; }
      const out = patch(t, v);
      assert.deepEqual(JSON.parse(out), v, `${f}: op ${op}`);
      if (op === 0) assert.ok(Math.abs(out.split("\n").length - t.split("\n").length) <= 1, `${f}: a text edit stays on its line`);
    }
  }
});

test("fonts: every Japanese character in the data and app code is in the subset web fonts (tools/subset-fonts.sh)", async () => {
  const { readdirSync } = await import("node:fs");
  const walk = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(new URL(`${e.name}/`, d)) : [new URL(e.name, d)]));
  const have = new Set(readFileSync(new URL("../tools/font-chars.txt", import.meta.url), "utf8"));
  const missing = new Set();
  for (const f of [...walk(new URL("../data/", import.meta.url)), ...walk(new URL("../app/js/", import.meta.url))].filter((u) => /\.(json|js)$/.test(u.pathname))) {
    for (const c of readFileSync(f, "utf8").match(/[　-ヿ一-鿿＀-￯]/gu) || []) if (!have.has(c)) missing.add(c);
  }
  assert.deepEqual([...missing], [], "run: bash tools/subset-fonts.sh");
});

test("pickFresh exhausts unseen questions before recycling the oldest across devices", async () => {
  const store = await import("../app/js/store.js");
  const state = store.get(), previous = state.seen;
  try {
    state.seen = {};
    const pool = Array.from({ length: 12 }, (_, i) => ({ id: "test-" + i }));
    const r = rng(12);
    for (let i = 1; i <= 4; i++) {
      for (const q of G.pickFresh(pool, 3, r)) {
        assert.ok(!state.seen[q.id]);
        state.seen[q.id] = i;
      }
    }
    assert.equal(state.seen[G.pickFresh(pool, 1, r)[0].id], 1);
    const other = { ...state, seen: { "test-0": 50 } };
    assert.equal(store.merge(state, other).seen["test-0"], 50);
    assert.deepEqual(store.trimSeen({ a: 2, b: 3, c: 1 }, 2), { b: 3, a: 2 });
  } finally { state.seen = previous; }
});

test("generated question ids survive reload and choice shuffling", async () => {
  const reloaded = await import("../app/js/gen.js?reload");
  const id = G.variantId("meaning", "m:a", "a", ["a", "b", "c", "d"]);
  assert.equal(id, reloaded.variantId("meaning", "m:a", "a", ["d", "a", "b", "c"]));
  assert.notEqual(id, G.variantId("meaning", "m:a", "a", ["a", "b", "c", "e"]));
});

test("a retaken lesson test keeps its sentence questions after they have been seen", async () => {
  const store = await import("../app/js/store.js");
  const state = store.get(), previous = state.seen;
  try {
    const words = Array.from({ length: 10 }, (_, i) => ({ id: `w${i}`, kana: `かな${i}`, meaning: [`meaning ${i}`], type: "noun", lesson: 1 }));
    const sentences = Object.fromEntries(words.map((w) => [w.id, { id: `s-${w.id}`, word: w.id, q: "これは（　）です。", choices: [w.kana, "あ", "い", "う"], answer: 0, en: "x" }]));
    state.seen = Object.fromEntries(words.map((w) => [`s-${w.id}`, 1]));
    const qs = G.lessonVocabQs(words, words, rng(3), 10, sentences);
    assert.equal(qs.filter((q) => q.type === "sentence").length, 6);
    assert.ok(G.vocabPartQuiz(words, words, rng(3), sentences).some((q) => q.type === "sentence"));
  } finally { state.seen = previous; }
});

test("expanded lesson banks have unique practice prompts, taught kanji and distinct kana options", () => {
  const ids = new Set(), prompts = new Set(), taught = new Map();
  const load = (lv, file) => JSON.parse(readFileSync(new URL(`../data/${lv}/${file}.json`, import.meta.url)));
  for (const lv of ["n5", "n4", "n3"]) {
    const table = load(lv, "kana").tests;
    for (const k of load(lv, "kanji")) taught.set(k.char, k.lesson);
    for (const { id } of load(lv, "lessons")) {
      const { questions } = load(lv, "tests/lesson-" + pad(id));
      assert.ok(questions.length >= 40, "lesson " + id);
      for (const q of questions) {
        assert.ok(!ids.has(q.id), q.id);
        ids.add(q.id);
        if (!q.practice) continue;
        const ja = q.q.split("\n")[0];
        assert.ok(!prompts.has(ja), q.id);
        prompts.add(ja);
        for (const c of JSON.stringify(q).match(/[一-鿿]/gu) || []) assert.ok(taught.get(c) <= id, q.id + " " + c);
        const k = { ...q, ...table[q.id] };
        assert.equal(new Set(k.choices || k.pieces).size, 4, q.id);
        assert.ok(!hasKanji([k.q, k.why, ...(k.choices || k.pieces)].join("")), q.id);
      }
    }
  }
});

test("word lookup resolves polite, plain and inflected course forms at all levels", async t => {
  t.mock.method(globalThis, "fetch", async url => new Response(readFileSync(url)));
  const { wordsIn } = await import("../app/js/lookup.js");
  const cases = [
    ["食べる", "食べました 食べません 食べませんでした 食べない 食べて 食べたい 食べたくない たべた"],
    ["行く", "行かない 行った 行って いきます"], ["高い", "高くて 高かった 高くない 高くなかった"],
    ["読む", "読んだ 読んでいます よみました"], ["来る", "来ない 来た きました"],
    ["泳ぐ", "泳いで 泳いだ"], ["話す", "話した 話さない"], ["勉強する", "勉強した 勉強しない"],
    ["静か", "静かな 静かだった"], ["走る", "走った 走らない"], ["広げる", "広げた 広げて"],
    ["枯れる", "枯れました 枯れない"], ["裏切る", "裏切って"], ["生きる", "生きた"],
    ["置く", "置いた 置いて"], ["動かす", "動かして"], ["渡す", "渡さない"],
    ["くださる", "くださった"], ["おっしゃる", "おっしゃいました"],
  ];
  for (const [dictionary, examples] of cases) for (const sample of examples.split(" ")) {
    const tokens = await wordsIn(sample, "n3");
    assert.equal(tokens.length, 1, sample);
    assert.equal(tokens[0].word?.dictionary, dictionary, sample);
  }
});

test("word lookup preserves unknown text and respects earlier levels after indexing N3", async t => {
  t.mock.method(globalThis, "fetch", async url => new Response(readFileSync(url)));
  const { wordsIn } = await import("../app/js/lookup.js");
  const line = "XYZ 🐾 食べました。広げて！";
  const tokens = await wordsIn(line, "n3");
  assert.equal(tokens.map(p => p.text).join(""), line);
  assert.deepEqual(tokens.filter(p => p.word).map(p => p.text), ["食べました", "広げて"]);
  assert.ok(!(await wordsIn(line, "n4")).some(p => p.word?.lesson > 50));
  assert.ok(!(await wordsIn("食べました", 5)).some(p => p.word?.id === "n5-l6-v1"));
  assert.equal((await wordsIn("食べました", 6))[0].word.id, "n5-l6-v1");
});

test("word lookup keeps particles and copulas separate from homophonic nouns", async t => {
  t.mock.method(globalThis, "fetch", async url => new Response(readFileSync(url)));
  const { wordsIn } = await import("../app/js/lookup.js");
  const matches = async text => (await wordsIn(text, "n3")).filter(p => p.word).map(p => p.text);
  assert.deepEqual(await matches("わたしは がくせいです。"), ["わたし", "がくせい"]);
  assert.deepEqual(await matches("昨日、学校へ行きました。"), ["昨日", "学校", "行きました"]);
  assert.deepEqual(await matches("このかばんは高くて買えませんでした。"), ["この", "かばん", "高くて", "買えませんでした"]);
  assert.equal((await wordsIn("よかった", "n5"))[0].word.dictionary, "いい");
});

test("word lookup is enabled for older saves and the preference and reviews merge", async () => {
  const { merge } = await import("../app/js/store.js");
  const older = { v: 1, updated: 1, settings: {}, srs: { "v:n5-l1-v1": S.learn(10) } };
  const newer = { v: 1, updated: 2, settings: { tapWords: false }, srs: { "v:n3-l51-v1": S.learn(20) } };
  assert.equal(merge(null, older).settings.tapWords, true);
  const result = merge(older, newer);
  assert.equal(result.settings.tapWords, false);
  assert.deepEqual(result.srs, { ...older.srs, ...newer.srs });
});

test("story unlock follows lesson completion and reading history merges by story", async () => {
  const { storyUnlocked, merge } = await import("../app/js/store.js");
  const stories = D("../stories.json");
  assert.equal(stories.length, 45);
  for (const story of stories) {
    assert.equal(storyUnlocked(story, n => n < story.after), false);
    assert.equal(storyUnlocked(story, n => n <= story.after), true);
  }
  const a = { v: 1, reading: { a: { done: true, score: 50, at: 1 } } };
  const b = { v: 1, reading: { b: { done: true, score: 100, at: 2 } } };
  assert.deepEqual(merge(a,b).reading, { ...a.reading, ...b.reading });
  assert.deepEqual(merge(b,a).reading, merge(a,b).reading);
  assert.deepEqual(merge(null,{ v: 1 }).reading, {});
});

test("every grammar point has six distinct fill-ins and a fresh review with a study reference", async () => {
  let count = 0;
  const r = rng(731);
  for (const [lv, first] of [["n5",1],["n4",26],["n3",51]]) {
    const extra = D("../" + lv + "/grammar-reviews.json");
    const ids = new Set();
    for (let n = first; n < first + 25; n++) {
      const path = part => "../" + lv + "/" + part + "/lesson-" + pad(n) + ".json";
      const bank = [...D(path("tests")).questions, ...extra.filter(q => G.lessonOf(q.id) === n)];
      for (const { id } of D(path("grammar")).points) {
        ids.add(id);
        const pool = bank.filter(q => q.type === "grammar" && q.grammar.includes(id));
        assert.ok(new Set(pool.map(q => q.q.replace(/\s/g, ""))).size >= 6, id);
        const q = G.grammarReview(id, bank, r);
        assert.ok(q.prompt.includes("（　）") && q.why, id);
        assert.equal(q.ref.grammar[0], id);
        assert.equal(q.ref.lesson, n);
        count++;
      }
    }
    for (const q of extra) {
      assert.ok(ids.has(q.grammar[0]) && q.answer >= 0 && q.answer < 4, q.id);
      for (const row of [q, q.kana]) assert.equal(new Set(row.choices).size, 4, q.id);
    }
  }
  assert.equal(count, 381);
});

test("every course kanji has listed components and a memory story", () => {
  const { entries, parts } = D("../kanji-parts.json");
  for (const lv of ["n5", "n4", "n3"]) {
    for (const k of D("../" + lv + "/kanji.json")) {
      const e = entries[k.char];
      assert.ok(e.parts.length && e.parts.every(p => parts.includes(p)));
      assert.ok(k.meanings.some(m => e.story.toLowerCase().includes(m.toLowerCase())), k.char);
    }
  }
  assert.deepEqual(entries["休"].parts, ["亻", "木"]);
});

test("XP rewards, daily threshold, missed days and first completions", async () => {
  const store = await import("../app/js/store.js");
  store.replace({ v: 1 });
  assert.equal(store.settings().goal, 50);
  assert.equal(store.settings().league, null);
  store.completeStep(1, "goal", 0, false);
  assert.equal(store.dailyXP(), 0);
  store.completeStep(1, "goal");
  store.completeStep(1, "goal");
  store.finishStory("story", 60);
  store.finishStory("story", 100);
  store.learnItems(["k:木"]);
  Object.assign(store.get().srs["k:木"], { at:S.midnight(Date.now(),-1), due:S.midnight(Date.now()) });
  store.review("k:木", false);
  assert.equal(store.dailyXP(), 25);
  Object.assign(store.get().srs["k:木"], { at:S.midnight(Date.now(),-1), due:S.midnight(Date.now()) });
  store.review("k:木", true);
  store.addXP("diary");
  assert.equal(store.dailyXP(), 36);
  assert.equal(store.streak(), 0);
  store.recordTest("jlpt-n5-1", { passed: false, score: 20 });
  assert.equal(store.dailyXP(), 86);
  assert.equal(store.streak(), 1);
  store.addXP("review", 100);
  assert.equal(store.streak(), 1);
  store.replace({ v: 1 });
});

test("XP merge combines offline gains once and keeps 400 calendar dates", async () => {
  const { merge } = await import("../app/js/store.js");
  const { today } = await import("../app/js/util.js");
  const day = today();
  const a = { v: 1, xp: { [day]: 20 }, xpDevices: { [day]: { phone: 20 } } };
  const b = { v: 1, xp: { [day]: 40 }, xpDevices: { [day]: { phone: 10, laptop: 30 } } };
  const m = merge(a, b);
  assert.equal(m.xp[day], 50);
  assert.equal(m.streak.count, 1);
  const stale = { v: 1, updated: 300, settings: { leagueChanged: 100, league: { name: "Learner-12345678" } } };
  const left = { v: 1, updated: 200, settings: { leagueChanged: 200, league: null } };
  assert.equal(merge(stale, left).settings.league, null);
  assert.deepEqual(merge(m,b).xp, m.xp);
  const xp = Object.fromEntries(Array.from({ length: 410 }, (_, i) => [today(new Date(2020, 0, i + 1)), 5]));
  const result = merge({ v: 1, xp }, null);
  assert.equal(Object.keys(result.xp).length, 400);
  assert.equal(result.xp["2020-01-01"], undefined);
});

test("weekly XP uses local Monday even across DST and a year boundary", async () => {
  const { weekScore, leagueName } = await import("../app/js/cloud.js");
  const old = process.env.TZ;
  try {
    for (const zone of ["Asia/Tokyo", "America/New_York", "Pacific/Honolulu"]) {
      process.env.TZ = zone;
      const xp = { "2026-03-08": 15, "2026-03-09": 50 };
      assert.deepEqual(weekScore(xp, new Date(2026, 2, 8, 23, 59)), { week: "2026-03-02", score: 15 });
      assert.deepEqual(weekScore(xp, new Date(2026, 2, 9, 0, 1)), { week: "2026-03-09", score: 50 });
      assert.equal(weekScore({}, new Date(2027, 0, 1)).week, "2026-12-28");
    }
    assert.match(leagueName("test-user"), /^Learner-[0-9]{8}$/);
  } finally {
    if (old === undefined) delete process.env.TZ;
    else process.env.TZ = old;
  }
});

test("missions have complete samples and count only real goal numbers once", async () => {
  const { validGoals } = await import("../app/js/views/missions.js");
  assert.deepEqual(validGoals([0,1,1,3,2,"1"],2),[1,2]);
  const all = D("../missions.json");
  for (const lv of ["n5","n4","n3"]) assert.equal(all.filter(m => m.level === lv).length, 10);
  for (const m of all) assert.equal(m.opening_ja, m.dialogue[0]);
});

test("diary diff preserves repeated words, validates grammar and merges the newest 200 entries", async () => {
  const { diff, validGrammar } = await import("../app/js/views/diary.js");
  const { merge } = await import("../app/js/store.js");
  const [a,b] = diff("猫と猫", "猫と犬");
  assert.deepEqual(a.at(-1), ["猫",true]);
  assert.deepEqual(b.at(-1), ["犬",true]);
  const points = D("grammar/lesson-01.json").points;
  assert.equal(validGrammar("n5-l1-g1",points), "n5-l1-g1");
  assert.equal(validGrammar("n5-l1-g999",points), null);
  const diary = Object.fromEntries(Array.from({length:200},(_,i)=>[String(1000+i),"a"]));
  const result = merge({ v:1, diary }, { v:1, diary:{ 1200:"b" } }).diary;
  assert.equal(Object.keys(result).length,200);
  assert.equal(result[1200],"b");
  assert.equal(result[1000],undefined);
  for (const prompts of Object.values(D("../diary-prompts.json"))) assert.equal(new Set(prompts).size,20);
});

test("DTW aligns repeated frames, YIN measures sine pitch and normalisation removes vocal range", async () => {
  const { dtw, yin, normalise } = await import("../app/js/pronunciation.js");
  assert.deepEqual(dtw([1,2,3], [1,2,2,3]), [[0,0],[1,1],[1,2],[2,3]]);
  assert.deepEqual(dtw([], [1]), []);
  for (const hz of [110,220,330]) {
    const sine = Float32Array.from({ length: 320 }, (_,i) => Math.sin(2*Math.PI*hz*i/8000));
    assert.ok(Math.abs(yin(sine,8000)-hz) < 1);
  }
  assert.equal(yin(new Float32Array(320),8000),null);
  assert.deepEqual(normalise([100,200,null,400]),[-12,0,null,12]);
  assert.deepEqual(normalise([200,400,800]),normalise([100,200,400]));
});

test("coach profiles, four XP weeks, anonymous weak items, route checks and cross-device checks", async () => {
  const { summary, plan, verified } = await import("../app/js/coach.js");
  const { merge } = await import("../app/js/store.js");
  const s = merge(null,{ v:1, xp:{"2026-12-14":42,"2026-12-07":33}, settings:{goal:20} });
  const now = new Date(2026,11,15);
  const base = summary(s,now);
  assert.deepEqual(base.xp,[0,0,33,42]);
  assert.equal(plan(base).tasks[0].href,"#/lesson/1");
  s.srs["v:first"] = { s:2, at:now.getTime()-86400000, due:S.midnight(now) };
  s.mistakes.x = { q:{ section:"grammar", prompt:"PRIVATE" },wrong:3 };
  s.tests["jlpt-n3-1"] = { history:[{lang:58,reading:22,listen:49,mondai:[["short",1,5]]}] };
  s.settings.known = 32;
  const info = summary(s,now), p = plan(info);
  assert.equal(info.srs.v[2],1);
  assert.ok(!JSON.stringify(info).includes("PRIVATE"));
  assert.equal(p.tasks[0].href,"#/reviews");
  assert.equal(p.tasks[1].href,"#/lesson/33");
  assert.match(p.tasks.at(-1).text,/reading/);
  assert.equal(verified({message:"bad",tasks:[...p.tasks.slice(0,2),{text:"Go",href:"https://example.com"}]},p),p);
  s.settings.known = 75;
  assert.ok(plan(summary(s,now)).tasks.every(t=>!t.href.includes("lesson")));
  const device = key => ({v:1,coach:{ week:info.week, checks:{ [key]:{done:true,at:1} } }});
  assert.equal(Object.keys(merge(device("a"),device("b")).coach.checks).length,2);
});

test("import groups unique site words and caps personal cards across devices", async () => {
  const { groupWords } = await import("../app/js/views/import.js");
  const store = await import("../app/js/store.js");
  const a = { word:{ lesson:1,id:"a" } }, b = { word:{ lesson:26,id:"b" } };
  assert.deepEqual(groupWords([a,a,{},b]), { n5:[a.word], n4:[b.word], n3:[] });
  store.replace({v:1});
  const key = store.addCustom("星雲","せいうん","nebula");
  assert.ok(store.get().srs[key]);
  assert.equal(store.addCustom("星雲","せいうん","nebula"), key);
  const second = { v:1, custom:Object.fromEntries(Array.from({ length:500 }, (_,i)=>["w"+i,{at:i}])) };
  const both = store.merge(store.get(),second);
  assert.equal(Object.keys(both.custom).length,500);
  assert.ok(both.custom[key.slice(2)]);
  assert.deepEqual(store.merge(second,store.get()).custom,both.custom);
  store.replace({v:1});
});

test("romaji syllables, partial typing, gemination, nasal and katakana", async () => {
  const { convert } = await import("../app/js/romaji.js");
  const cases = "a:あ i:い u:う e:え o:お ka:か ki:き ku:く ke:け ko:こ sa:さ shi:し su:す se:せ so:そ ta:た chi:ち tsu:つ te:て to:と na:な ni:に nu:ぬ ne:ね no:の ha:は hi:ひ fu:ふ he:へ ho:ほ kya:きゃ gyu:ぎゅ sho:しょ cha:ちゃ nyo:にょ ja:じゃ nn:ん n':ん n: nni:んに shinbun:しんぶn kitte:きって gakkou:がっこう matcha:まっちゃ konnichiha:こんにちは sh:sh xtsu:っ za:ざ wo:を sushi:すし".split(" ");
  for (const pair of cases) {
    const [input,expected] = pair.split(":");
    assert.equal(convert(input),expected || "n",input);
  }
  assert.equal(convert("ko-hi-",true),"コーヒー");
});

test("Lesson 27 kana feedback retains the original English spacing", () => inKana(() => {
  const bank = D("../n4/tests/lesson-27.json").questions;
  const question = bank.find(q=>q.why.includes("walk to the station on my own"));
  KANA.setTable(D("../n4/kana.json"));
  try {
    const q = G.fromTest(question, rng(1));
    assert.equal(q.why, question.why);
    assert.equal(G.fromTest(bank[0],rng(1)).why, "Can read: the potential よめる → よめます (with が).");
    assert.ok(!hasKanji(q.prompt));
  } finally { KANA.setTable(D("kana.json")); }
}));

test("the review window follows yesterday's study even after a stale due date syncs", () => {
  const now = new Date(2027, 0, 10, 10).getTime();
  const due = S.midnight(now);
  const older = { ...S.learn(S.midnight(now,-2)), due };
  const today = { ...S.learn(now), due };
  const yesterday = { ...S.learn(due-1), due:due-3600000 };
  assert.deepEqual(S.dueKeys({older, today, yesterday},now), ["yesterday"]);
  assert.equal(S.nextDue({older, today, yesterday},now),S.midnight(now,1));
});

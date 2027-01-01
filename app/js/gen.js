// Question builders. Every question the app shows is normalised to one shape:
// { id, section, type, label, prompt, sub?, choices[], answer, why?, ref, passage?, listening?, full? }
// - section: "vocab" | "grammar" | "reading" | "listening"  (used for scoring)
// - type:    finer label used in the per-type breakdown
// - ref:     { lesson, grammar?: [ids], vocabId?, kanji? }  for "go back and study" links
import { shuffle, hash, pick, hasKanji, KANJI_RE } from "./util.js";
import { kanaOnly, forQuestion, T, getMode, kanaStrings } from "./kana.js";

import { get } from "./store.js";

// Shuffle ties only. Selecting candidates never records an unseen question.
export function pickFresh(pool, n, r, key = (q) => q.id) {
  const seen = get().seen;
  const age = (q) => seen[key(q)] || 0;
  return shuffle(pool, r).sort((a, b) => age(a) - age(b)).slice(0, Math.max(0, n));
}

export const freshWords = (words, n, r) => pickFresh(words, n, r, (w) => "word:" + w.id);

export function variantId(type, item, correct, choices) {
  return item + ":" + hash(JSON.stringify([type, item, correct, [...choices].sort()])).toString(36);
}

export const TYPE_LABELS = {
  meaning: "Word → meaning",
  sentence: "Word in a sentence",
  "kana-read": "Read the character",
  "kana-write": "Pick the character",
  "kana-listen": "Listening",
  "kana-type": "Type the romaji",
  "kana-word": "Type a word",
  "kana-wordread": "Read a word",
  "kana-spell": "Spell a word",
  reverse: "Meaning → word",
  "kanji-reading": "Kanji reading",
  orthography: "Writing (kanji)",
  "kanji-meaning": "Kanji meaning",
  context: "Word in context",
  grammar: "Grammar form",
  order: "Sentence order ★",
  "text-grammar": "Text grammar",
  short: "Short passage",
  mid: "Mid passage",
  long: "Long passage",
  info: "Information search",
  task: "Task listening",
  point: "Point listening",
  summary: "Listening for the main idea",
  expression: "Expressions",
  response: "Quick response",
};

/* ---------- words ---------- */

/** How a word is written: kana in kana-only mode, otherwise its usual spelling. */
export const display = (w) => (kanaOnly() ? w.kana : w.kanji || w.kana);

export function shortMeaning(m0, max = 70) {
  const m = T(m0);
  if (m.length <= max) return m;
  const parts = m.split("; ");
  let out = parts[0];
  for (const p of parts.slice(1)) {
    if ((out + "; " + p).length > max) break;
    out += "; " + p;
  }
  return out.length > max ? out.slice(0, max - 1) + "…" : out;
}

/** Words whose every kanji is one of the N5 kanji (what the JLPT N5 actually tests). */
export function n5KanjiWord(w, kanjiSet) {
  if (!hasKanji(w.kanji) || /[～〜…－-]/.test(w.kanji) || w.type === "phrase") return false;
  return [...w.kanji].every((c) => !KANJI_RE.test(c) || kanjiSet.has(c));
}

function distinct(correct, candidates, n, key = (x) => x) {
  const seen = new Set([key(correct)]);
  const out = [];
  for (const c of candidates) {
    const k = key(c);
    if (seen.has(k)) continue;
    seen.add(k);
    out.push(c);
    if (out.length === n) break;
  }
  return out;
}

function mc(base, correct, wrong, r) {
  const choices = shuffle([correct, ...wrong], r);
  return { ...base, id: variantId(base.type, base.id, correct, choices), choices, answer: choices.indexOf(correct) };
}

const ref = (w) => ({ lesson: w.lesson ?? lessonOf(w.id), vocabId: w.id });
export const lessonOf = (id) => Number(/-l(\d+)-/.exec(id)?.[1] || 0);

export function meaningQ(w, pool, r) {
  const sameType = pool.filter((x) => x.type === w.type && x.id !== w.id);
  const others = shuffle(sameType.length >= 6 ? sameType : pool.filter((x) => x.id !== w.id), r);
  const wrong = distinct(shortMeaning(w.meaning), others.map((x) => shortMeaning(x.meaning)), 3);
  return mc({ id: `m:${w.id}`, section: "vocab", type: "meaning", label: "What does this mean?",
    prompt: display(w), sub: w.kanji && !kanaOnly() ? w.kana : null, speak: w.kana, ref: ref(w) }, shortMeaning(w.meaning), wrong, r);
}

export function reverseQ(w, pool, r) {
  const sameType = pool.filter((x) => x.type === w.type && x.id !== w.id);
  const others = shuffle(sameType.length >= 6 ? sameType : pool.filter((x) => x.id !== w.id), r);
  const wrong = distinct(display(w), others.filter((x) => x.meaning !== w.meaning).map(display), 3);
  return mc({ id: `r:${w.id}`, section: "vocab", type: "reverse", label: "Which word means…",
    prompt: shortMeaning(w.meaning), promptLang: "en", ref: ref(w) }, display(w), wrong, r);
}

/* ---------- kana look-alike readings (JLPT 問題1 distractors) ---------- */

const DAK = "かがきぎくぐけげこごさざしじすずせぜそぞただちぢつづてでとどはばひびふぶへべほぼ";
const HAN = "はぱひぴふぷへぺほぽ";
const SWAP = new Map();
for (let i = 0; i < DAK.length; i += 2) { SWAP.set(DAK[i], [DAK[i + 1]]); SWAP.set(DAK[i + 1], [DAK[i]]); }
for (let i = 0; i < HAN.length; i += 2) {
  SWAP.set(HAN[i], [...(SWAP.get(HAN[i]) || []), HAN[i + 1]]);
  SWAP.set(HAN[i + 1], [HAN[i], DAK[DAK.indexOf(HAN[i]) + 1]]);
}
const O_ROW = "おこごそぞとどのほぼぽもよろょ";
const E_ROW = "えけげせぜてでねへべぺめれ";
const I_ROW = "きぎしじちにひびぴみり";
const SMALL = { ゃ: "や", ゅ: "ゆ", ょ: "よ", や: "ゃ", ゆ: "ゅ", よ: "ょ" };
const GEMINABLE = "かきくけこさしすせそたちつてとぱぴぷぺぽ";

/** Plausible wrong readings: dakuten, small っ, long vowels, small ゃゅょ. */
export function kanaVariants(s) {
  const ch = [...s];
  const out = new Set();
  const put = (arr) => out.add(arr.join(""));
  ch.forEach((c, i) => {
    for (const alt of SWAP.get(c) || []) put([...ch.slice(0, i), alt, ...ch.slice(i + 1)]);
    if (c === "っ") put([...ch.slice(0, i), ...ch.slice(i + 1)]);
    else if (i > 0 && GEMINABLE.includes(c) && ch[i - 1] !== "っ" && ch[i - 1] !== "ん") put([...ch.slice(0, i), "っ", ...ch.slice(i)]);
    if ((c === "う" && O_ROW.includes(ch[i - 1])) || (c === "い" && E_ROW.includes(ch[i - 1])) || c === "ー") put([...ch.slice(0, i), ...ch.slice(i + 1)]);
    if (O_ROW.includes(c) && ch[i + 1] !== "う" && ch[i + 1] !== "お") put([...ch.slice(0, i + 1), "う", ...ch.slice(i + 1)]);
    if (SMALL[c] && I_ROW.includes(ch[i - 1])) put([...ch.slice(0, i), SMALL[c], ...ch.slice(i + 1)]);
  });
  out.delete(s);
  return [...out];
}

export function readingQ(w, pool, r) {
  const reading = w.kana;
  const near = shuffle(pool.filter((x) => x.id !== w.id && hasKanji(x.kanji) && Math.abs([...x.kana].length - [...reading].length) <= 1), r).map((x) => x.kana);
  const variants = shuffle(kanaVariants(reading), r);
  // Prefer two look-alikes and one other real reading, like the real test.
  const wrong = distinct(reading, [...variants.slice(0, 2), ...near.slice(0, 1), ...variants.slice(2), ...near.slice(1)], 3);
  return mc({ id: `kr:${w.id}`, section: "vocab", type: "kanji-reading", label: "How is this read?",
    prompt: w.kanji, ref: ref(w) }, reading, wrong, r);
}

/** Kanji that are easy to confuse with each other. */
const LOOKALIKE = [
  "日目白百旧", "人入八大", "大犬太天夫", "木本休体末", "千午牛干", "右左石若", "田由男町", "小少", "円内丙", "見貝買",
  "間聞門問開", "読話語説", "時持待詩", "先生洗", "校交", "学字子", "母毎海", "東車束", "北比", "外夕多", "上土止",
  "下不", "今会合", "何可河", "分刀切", "気汽", "長張", "前首", "後役", "月用", "火水", "金全", "国困園", "西酒四",
  "南商", "手毛", "足走", "目自首", "口回品", "耳取", "父交", "友反", "家室", "電雷", "駅馬", "道首", "山出", "川州",
  "社休", "言計", "方万", "花化", "茶荷", "歩少", "教数", "館食飯", "屋室", "事車", "立位", "雨両", "空究", "天夫",
  "肉内", "魚黒", "店広", "入人", "出山", "書昼晝", "朝潮", "半羊", "午年", "週過", "年午", "女安", "子字", "気汽",
];
const LOOK = new Map();
for (const g of LOOKALIKE) for (const c of g) LOOK.set(c, [...new Set([...(LOOK.get(c) || []), ...[...g].filter((x) => x !== c)])]);

export function orthographyQ(w, kanjiList, r) {
  const ch = [...w.kanji];
  const pos = ch.map((c, i) => (KANJI_RE.test(c) ? i : -1)).filter((i) => i >= 0);
  const cands = new Set();
  for (let tries = 0; tries < 200 && cands.size < 8; tries++) {
    const i = pick(pos, r);
    const alts = LOOK.get(ch[i]) || [];
    const alt = alts.length && r() < 0.8 ? pick(alts, r) : pick(kanjiList, r);
    if (alt === ch[i]) continue;
    const v = [...ch];
    v[i] = alt;
    // Sometimes change a second kanji too, so the choices don't all differ in one place.
    if (pos.length > 1 && r() < 0.3) {
      const j = pick(pos.filter((p) => p !== i), r);
      const a2 = LOOK.get(ch[j]) || [];
      if (a2.length) v[j] = pick(a2, r);
    }
    cands.add(v.join(""));
  }
  const wrong = distinct(w.kanji, shuffle([...cands], r), 3);
  return mc({ id: `o:${w.id}`, section: "vocab", type: "orthography", label: "How is this written in kanji?",
    prompt: w.kana, speak: w.kana, ref: ref(w) }, w.kanji, wrong, r);
}

/* ---------- kanji ---------- */

export const kanjiMeaning = (k) => k.meanings.slice(0, 3).join(", ");

export function kanjiMeaningQ(k, all, r) {
  const wrong = distinct(kanjiMeaning(k), shuffle(all.filter((x) => x.char !== k.char), r).map(kanjiMeaning), 3);
  return mc({ id: `km:${k.char}`, section: "vocab", type: "kanji-meaning", label: "What does this kanji mean?",
    prompt: k.char, ref: { lesson: k.lesson, kanji: k.char } }, kanjiMeaning(k), wrong, r);
}

/** Reading of one of the kanji's example words. */
export function kanjiExampleQ(k, pool, r) {
  const ex = pick(k.examples, r);
  const w = { id: ex.vocabId || `k-${k.char}-${ex.word}`, kanji: ex.word, kana: ex.kana, lesson: ex.lesson };
  const q = readingQ(w, pool, r);
  return { ...q, id: `kx:${k.char}:${q.id}`, sub: ex.meaning, ref: { lesson: k.lesson, kanji: k.char } };
}

/* ---------- stored (hand-written) questions ---------- */

// Some kana tables stripped English spaces when converting Japanese text.
// Keep Japanese readings, restoring English runs from the original question.
function withKana(original, variant) {
  if (!variant) return original;
  const result = { ...original, ...variant };
  const source = original.why;
  if (!source || !variant.why) return result;
  // Substitute just the Japanese runs in the original sentence, preserving
  // English word breaks, punctuation and spacing around Japanese examples.
  const japanese = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}ー々]+(?: +[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}ー々]+)*/gu;
  const readings = variant.why.match(japanese) || [];
  let index = 0;
  const restored = source.replace(japanese, part => readings[index++] ?? part);
  const compact = s => s.replace(/\s/g, "");
  if (compact(restored) === compact(variant.why)) result.why = restored;
  else if (!/\p{Script=Han}/u.test(source)) result.why = source;
  return result;
}

export function fromTest(t0, r) {
  const k = forQuestion(t0.id);
  const t = withKana(t0, k);
  const lesson = lessonOf(t.id);
  if (t.type === "order") {
    const correct = t.pieces[t.order[t.star]];
    const choices = shuffle(t.pieces, r);
    return { id: t.id, section: "grammar", type: "order", label: "Which piece goes in ★?", prompt: t.q,
      choices, answer: choices.indexOf(correct), why: t.why, full: fillOrder(t), ref: { lesson, grammar: t.grammar } };
  }
  const choices = shuffle(t.choices, r);
  const correct = t.choices[t.answer];
  return { id: t.id, section: t.type === "vocab" ? "vocab" : "grammar", type: t.type === "vocab" ? "context" : "grammar",
    label: "Choose the best answer for （　）.", prompt: t.q, choices, answer: choices.indexOf(correct), why: t.why,
    ref: { lesson, grammar: t.grammar } };
}

/** The ★ question with its blanks filled in the correct order. */
export function fillOrder(t) {
  let k = 0;
  return t.q.replace(/＿＿|★/g, () => t.pieces[t.order[k++]] ?? "");
}

export function fromReading(set, p, q0, r) {
  const k = forQuestion(q0.id);
  const q = withKana(q0, k);
  const choices = shuffle(q.choices, r);
  return { id: q.id, section: "reading", type: p.type, label: p.type === "text-grammar" ? "Choose what goes in the blank." : "Read and answer.",
    prompt: q.q, choices, answer: choices.indexOf(q.choices[q.answer]), why: q.why, passage: p, ref: { lesson: set.uptoLesson } };
}

export function fromListening(set, it0) {
  const k = forQuestion(it0.id);
  const it = withKana(it0, k);
  // Keep listening choices in stored order: they are referred to by number when spoken.
  return { id: it.id, section: "listening", type: it.type, label: LISTEN_LABEL[it.type], prompt: (kanaOnly() ? it.question?.kana ?? it.situation?.kana : it.question?.ja ?? it.situation?.ja) ?? "",
    choices: it.choices, answer: it.answer, why: it.why, listening: it0, ref: { lesson: set.uptoLesson } };
}

/** For these listening types the recording reads the options aloud in stored order. */
export const heardOnly = (kind) => ["summary", "expression", "response"].includes(kind);

const LISTEN_LABEL = {
  task: "Listen, then choose what the person will do.",
  point: "Listen for the key point.",
  summary: "Listen to the whole talk, then choose the best summary.",
  expression: "What do you say in this situation?",
  response: "Choose the best reply.",
};

/* ---------- test assembly ---------- */

/** About 10 generated questions for one lesson's vocabulary and kanji. */
export function generatedFor(words, allWords, kanjiSet, kanjiList, r, n = 10) {
  const eligible = words.filter((w) => n5KanjiWord(w, kanjiSet));
  const pool = allWords;
  const out = [];
  const nRead = Math.min(4, eligible.length);
  const nOrtho = Math.min(3, Math.max(0, eligible.length - nRead));
  const picked = freshWords(eligible, nRead + nOrtho, r);
  picked.slice(0, nRead).forEach((w) => out.push(readingQ(w, pool.filter((x) => n5KanjiWord(x, kanjiSet)), r)));
  picked.slice(nRead).forEach((w) => out.push(orthographyQ(w, kanjiList, r)));
  const rest = freshWords(words.filter((w) => !picked.includes(w) && w.type !== "name"), n - out.length, r);
  rest.forEach((w) => out.push(meaningQ(w, pool, r)));
  return out;
}

/** Quiz for one vocabulary part: each word once, mixing directions. Kana only — kanji have their own tests. */
/** Fill-in-the-blank sentence question for a word (data/n5/sentences). */
export function sentenceQ(s, w, r) {
  const right = s.choices[s.answer];
  const choices = shuffle(s.choices, r);
  // N3 sentences are written with kanji: kana mode shows their kana version, "both" adds it as a second line.
  const q = T(s.q), reading = getMode() === "both" ? kanaStrings()[s.q] : null;
  return { id: s.id, section: "vocab", type: "sentence", label: "Which word fits in （　）?", prompt: q, sub: reading && reading !== q ? reading : null, choices, answer: choices.indexOf(right),
    full: q.replace("（　）", `【${right}】`), why: s.en, ref: ref(w) };
}

/** A part's quiz: one question per word. Mostly sentences (when written), plus meaning ↔ word. */
// Rotate format as well as distractors without recording unused candidates.
function wordQuestion(w, pool, r, reverse) {
  const first = reverse ? reverseQ : meaningQ;
  const second = reverse ? meaningQ : reverseQ;
  const candidates = [first(w, pool, r), second(w, pool, r)];
  const seen = get().seen;
  return candidates.sort((a, b) => (seen[a.id] || 0) - (seen[b.id] || 0) ||
    (seen[a.type + ":" + w.id] || 0) - (seen[b.type + ":" + w.id] || 0))[0];
}

export function vocabPartQuiz(words, pool, r, sentences = {}) {
  let k = 0;
  return shuffle(words, r).map((w, i) => {
    // New sentences in two of three slots; ones already seen still come back in one of three.
    if (sentences[w.id] && (get().seen[sentences[w.id].id] ? i % 3 === 0 : i % 3 !== 2)) return sentenceQ(sentences[w.id], w, r);
    return wordQuestion(w, pool, r, k++ % 2);
  });
}

/** Vocabulary questions for a lesson test: mostly sentences, some meaning ↔ word. No kanji. */
export function lessonVocabQs(words, pool, r, n = 10, sentences = {}) {
  const ws = freshWords(words.filter((w) => w.type !== "name"), n, r);
  // Unseen sentences first, but seen ones still count, so a retaken test keeps its sentence questions.
  const withS = pickFresh(ws.filter((w) => sentences[w.id]), n, r, (w) => sentences[w.id].id);
  const nS = Math.min(withS.length, Math.round(n * 0.6));
  const sIds = new Set(withS.slice(0, nS).map((w) => w.id));
  let k = 0;
  return ws.map((w) => (sIds.has(w.id) ? sentenceQ(sentences[w.id], w, r) : wordQuestion(w, pool, r, k++ % 2)));
}

/** Kanji learned up to and including a lesson. */
export const learnedKanji = (kanjiList, upto) => new Set(kanjiList.filter((k) => k.lesson <= upto).map((k) => k.char));

/** Words written only with kanji learned so far (any kana allowed). */
export function wordsWithLearnedKanji(words, learned) {
  return words.filter((w) => hasKanji(w.kanji) && !/[～〜…－\-（]/.test(w.kanji) && w.type !== "phrase" &&
    [...w.kanji].every((c) => !KANJI_RE.test(c) || learned.has(c)));
}

/**
 * JLPT-style kanji test for one lesson: meaning of each new kanji, then reading and writing of
 * words that use this lesson's kanji (and only kanji learned so far).
 */
export function kanjiTestQs(lessonId, kanjiList, allWords, r) {
  const mine = kanjiList.filter((k) => k.lesson === lessonId);
  if (!mine.length) return [];
  const learned = learnedKanji(kanjiList, lessonId);
  const chars = new Set(mine.map((k) => k.char));
  const known = wordsWithLearnedKanji(allWords, learned);
  // Example words from kanji.json count too, if they only use learned kanji.
  const examples = kanjiList.flatMap((k) => k.examples.map((e) => ({ id: e.vocabId || `k-${k.char}-${e.word}`, kanji: e.word, kana: e.kana, meaning: e.meaning, lesson: k.lesson, type: "noun" })));
  const seen = new Set();
  const pool = [...known, ...wordsWithLearnedKanji(examples, learned)].filter((w) => !seen.has(w.kanji) && seen.add(w.kanji));
  const target = freshWords(pool.filter((w) => [...w.kanji].some((c) => chars.has(c))), pool.length, r);
  const nWords = Math.min(target.length, Math.max(4, 12 - mine.length));
  const readPool = pool.length >= 6 ? pool : allWords.filter((w) => hasKanji(w.kanji));
  const kref = (w) => ({ lesson: lessonId, vocabId: w.id, kanji: [...w.kanji].find((c) => chars.has(c)) || [...w.kanji].find((c) => learned.has(c)) });
  // Lessons with few new kanji are topped up with review words from earlier lessons' kanji.
  const review = freshWords(pool.filter((w) => !target.includes(w)), pool.length, r).slice(0, Math.max(0, 10 - mine.length - nWords));
  const words = [...target.slice(0, nWords), ...review];
  // Rotate the direction when a small lesson runs out of untested words.
  const history = get().seen;
  const priority = (w) => (history["kanji-reading:" + w.id] || 0) - (history["orthography:" + w.id] || 0);
  words.sort((a, b) => priority(a) - priority(b));
  const h2 = Math.ceil(words.length / 2);
  return [
    ...mine.map((k) => {
      const q = kanjiMeaningQ(k, kanjiList, r);
      if (!history[q.id]) return q;
      return pickFresh([q, kanjiMeaningQ(k, kanjiList, r), kanjiMeaningQ(k, kanjiList, r)], 1, r)[0];
    }),
    ...words.slice(0, h2).map((w) => ({ ...readingQ(w, readPool, r), ref: kref(w) })),
    ...words.slice(h2).map((w) => ({ ...orthographyQ(w, [...learned], r), ref: kref(w) })),
  ];
}

/** Share the lesson's question history. Only fill-ins belong in grammar reviews. */
export function grammarReview(id, bank, r) {
  const pool = bank.filter(t => t.type === "grammar" && t.grammar.includes(id) && t.q.includes("（　）"));
  const [t] = pickFresh(pool, 1, r);
  if (!t) return null;
  const question = fromTest(kanaOnly() && t.kana ? withKana(t, t.kana) : t, r);
  question.ref.grammar = [id];
  if (t.cue) question.label = "Complete the sentence · " + t.cue;
  return question;
}

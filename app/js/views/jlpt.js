// JLPT N5, N4 and N3 mock exams, run like the paper test at an exam centre:
// three timed sections, a question booklet grouped by もんだい (furigana on N5 only),
// listening played once, and a score report in the format of the official result notice.
import { h, page, crumbs, btn, btnLink, chip, ring, notFound, icon } from "../ui.js";
import * as D from "../data.js";
import * as G from "../gen.js";
import * as store from "../store.js";
import * as auth from "../auth.js";
import * as tts from "../tts.js";
import * as audio from "../audio.js";
import * as kana from "../kana.js";
import { accountsEnabled } from "../config.js";
import { rng, sample, shuffle, hash } from "../util.js";
import { setGuard } from "../router.js";
import { studyLink } from "../quiz.js";
import { dictionary, rubyNodes } from "../furigana.js";
import { choicePanel, scene } from "../pictures.js";
import { explainButton } from "../aiui.js";

const CIRCLED = ["①", "②", "③", "④"];

/* Points per もんだい. The JLPT uses scaled scores and doesn't publish per-question points;
   these weights give 120 for language knowledge + reading and 60 for listening, like the real scale. */
const N5_SECTIONS = [
  { key: "s1", jp: "言語知識（文字・語彙）", en: "Language knowledge: vocabulary", minutes: 20, mondai: [
    { no: 1, kind: "kreading", count: 7, points: 14, area: "vocab", jp: "＿＿＿の ことばは ひらがなで どう かきますか。１・２・３・４から いちばん いい ものを ひとつ えらんで ください。", en: "How is the underlined word written in hiragana?" },
    { no: 2, kind: "ortho", count: 5, points: 10, area: "vocab", jp: "＿＿＿の ことばは どう かきますか。１・２・３・４から いちばん いい ものを ひとつ えらんで ください。", en: "How is the underlined word written?" },
    { no: 3, kind: "context", count: 6, points: 12, area: "vocab", jp: "（　　）に なにを いれますか。１・２・３・４から いちばん いい ものを ひとつ えらんで ください。", en: "What goes in the brackets?" },
    { no: 4, kind: "paraphrase", count: 3, points: 9, area: "vocab", jp: "＿＿＿の ぶんと だいたい おなじ いみの ぶんが あります。１・２・３・４から いちばん いい ものを ひとつ えらんで ください。", en: "Which sentence means about the same as the underlined part?" },
  ] },
  { key: "s2", jp: "言語知識（文法）・読解", en: "Language knowledge: grammar · Reading", minutes: 40, mondai: [
    { no: 1, kind: "grammar", count: 9, points: 18, area: "grammar", jp: "（　　）に 何を 入れますか。１・２・３・４から いちばん いい ものを 一つ えらんで ください。", en: "Choose what goes in the brackets." },
    { no: 2, kind: "order", count: 4, points: 12, area: "grammar", jp: "＿★＿に 入る ものは どれですか。１・２・３・４から いちばん いい ものを 一つ えらんで ください。", en: "Put the pieces in order. Which one goes in ★?" },
    { no: 3, kind: "text-grammar", count: 5, points: 12, area: "grammar", jp: "（１）から（５）に 何を 入れますか。ぶんしょうの いみを かんがえて、１・２・３・４から いちばん いい ものを 一つ えらんで ください。", en: "Read the text and choose what goes in each numbered gap." },
    { no: 4, kind: "short", count: 3, points: 12, area: "reading", jp: "つぎの ぶんしょうを 読んで、しつもんに こたえて ください。こたえは、１・２・３・４から いちばん いい ものを 一つ えらんで ください。", en: "Short passages: read and answer." },
    { no: 5, kind: "mid", count: 2, points: 12, area: "reading", jp: "つぎの ぶんしょうを 読んで、しつもんに こたえて ください。こたえは、１・２・３・４から いちばん いい ものを 一つ えらんで ください。", en: "Mid-length passage: read and answer." },
    { no: 6, kind: "info", count: 1, points: 9, area: "reading", jp: "右の ページを 見て、下の しつもんに こたえて ください。こたえは、１・２・３・４から いちばん いい ものを 一つ えらんで ください。", en: "Information search: find the answer in the notice." },
  ] },
  { key: "s3", jp: "聴解", en: "Listening", minutes: 30, mondai: [
    { no: 1, kind: "task", count: 7, points: 21, area: "listening", jp: "もんだい１では、はじめに しつもんを きいて ください。それから はなしを きいて、もんだいようしの １から４の なかから、いちばん いい ものを 一つ えらんで ください。", en: "Task: listen, then choose what the person will do." },
    { no: 2, kind: "point", count: 6, points: 12, area: "listening", jp: "もんだい２では、はじめに しつもんを きいて ください。それから はなしを きいて、もんだいようしの １から４の なかから、いちばん いい ものを 一つ えらんで ください。", en: "Point: listen for the key information." },
    { no: 3, kind: "expression", count: 5, points: 15, area: "listening", jp: "もんだい３では、えを みながら しつもんを きいて ください。→（やじるし）の 人は 何と いいますか。１から３の なかから、いちばん いい ものを 一つ えらんで ください。", en: "Expressions: look at the picture. What does the person with the arrow (→) say?" },
    { no: 4, kind: "response", count: 6, points: 12, area: "listening", jp: "もんだい４は、えなどが ありません。ぶんを きいて、１から３の なかから、いちばん いい ものを 一つ えらんで ください。", en: "Quick response: choose the best reply." },
  ] },
];

/* N4: the same three sections, longer, with もんだい5 (usage) in vocabulary. */
const N4_SECTIONS = [
  { key: "s1", jp: "言語知識（文字・語彙）", en: "Language knowledge: vocabulary", minutes: 25, mondai: [
    { no: 1, kind: "kreading", count: 7, points: 14, area: "vocab", jp: "＿＿＿の ことばは ひらがなで どう 書きますか。１・２・３・４から いちばん いい ものを 一つ えらんで ください。", en: "How is the underlined word written in hiragana?" },
    { no: 2, kind: "ortho", count: 5, points: 10, area: "vocab", jp: "＿＿＿の ことばは どう 書きますか。１・２・３・４から いちばん いい ものを 一つ えらんで ください。", en: "How is the underlined word written?" },
    { no: 3, kind: "context", count: 8, points: 16, area: "vocab", jp: "（　　）に 何を 入れますか。１・２・３・４から いちばん いい ものを 一つ えらんで ください。", en: "What goes in the brackets?" },
    { no: 4, kind: "paraphrase", count: 4, points: 8, area: "vocab", jp: "＿＿＿の 文と だいたい 同じ いみの 文が あります。１・２・３・４から いちばん いい ものを 一つ えらんで ください。", en: "Which sentence means about the same as the underlined part?" },
    { no: 5, kind: "usage", count: 4, points: 8, area: "vocab", jp: "つぎの ことばの 使いかたで いちばん いい ものを １・２・３・４から 一つ えらんで ください。", en: "Which sentence uses the word correctly?" },
  ] },
  { key: "s2", jp: "言語知識（文法）・読解", en: "Language knowledge: grammar · Reading", minutes: 55, mondai: [
    { no: 1, kind: "grammar", count: 13, points: 20, area: "grammar", jp: "（　　）に 何を 入れますか。１・２・３・４から いちばん いい ものを 一つ えらんで ください。", en: "Choose what goes in the brackets." },
    { no: 2, kind: "order", count: 4, points: 8, area: "grammar", jp: "＿★＿に 入る ものは どれですか。１・２・３・４から いちばん いい ものを 一つ えらんで ください。", en: "Put the pieces in order. Which one goes in ★?" },
    { no: 3, kind: "text-grammar", count: 5, points: 8, area: "grammar", jp: "（１）から（５）に 何を 入れますか。文章の いみを 考えて、１・２・３・４から いちばん いい ものを 一つ えらんで ください。", en: "Read the text and choose what goes in each numbered gap." },
    { no: 4, kind: "short", count: 3, points: 12, area: "reading", jp: "つぎの 文章を 読んで、しつもんに こたえて ください。こたえは、１・２・３・４から いちばん いい ものを 一つ えらんで ください。", en: "Short passages: read and answer." },
    { no: 5, kind: "mid", count: 3, points: 9, area: "reading", jp: "つぎの 文章を 読んで、しつもんに こたえて ください。こたえは、１・２・３・４から いちばん いい ものを 一つ えらんで ください。", en: "Mid-length passage: read and answer." },
    { no: 6, kind: "info", count: 2, points: 7, area: "reading", jp: "右の ページを 見て、下の しつもんに こたえて ください。こたえは、１・２・３・４から いちばん いい ものを 一つ えらんで ください。", en: "Information search: find the answers in the notice." },
  ] },
  { key: "s3", jp: "聴解", en: "Listening", minutes: 35, mondai: [
    { no: 1, kind: "task", count: 8, points: 18, area: "listening", jp: "もんだい１では、はじめに しつもんを 聞いて ください。それから 話を 聞いて、もんだいようしの １から４の 中から、いちばん いい ものを 一つ えらんで ください。", en: "Task: listen, then choose what the person will do." },
    { no: 2, kind: "point", count: 7, points: 14, area: "listening", jp: "もんだい２では、はじめに しつもんを 聞いて ください。それから 話を 聞いて、もんだいようしの １から４の 中から、いちばん いい ものを 一つ えらんで ください。", en: "Point: listen for the key information." },
    { no: 3, kind: "expression", count: 5, points: 12, area: "listening", jp: "もんだい３では、絵を 見ながら しつもんを 聞いて ください。→（やじるし）の 人は 何と 言いますか。１から３の 中から、いちばん いい ものを 一つ えらんで ください。", en: "Expressions: look at the picture. What does the person with the arrow (→) say?" },
    { no: 4, kind: "response", count: 8, points: 16, area: "listening", jp: "もんだい４は、絵などが ありません。文を 聞いて、１から３の 中から、いちばん いい ものを 一つ えらんで ください。", en: "Quick response: choose the best reply." },
  ] },
];

// N3 has three timed papers but scores grammar with vocabulary. These are practice
// weights: vocabulary + grammar = 35 + 25, reading = 60 and listening = 60.
const N3_SECTIONS = [
  { key: "s1", jp: "言語知識（文字・語彙）", en: "Language knowledge: vocabulary", minutes: 30, mondai: [
    { no: 1, kind: "kreading", count: 8, points: 8, area: "vocab", jp: "下線の言葉の読み方を、１から４の中から一つ選んでください。", en: "How is the underlined word read?" },
    { no: 2, kind: "ortho", count: 6, points: 6, area: "vocab", jp: "下線の言葉を漢字で書くとどうなりますか。正しいものを一つ選んでください。", en: "How is the underlined word written in kanji?" },
    { no: 3, kind: "context", count: 11, points: 11, area: "vocab", jp: "文の意味に合うように、（　）に入る言葉を一つ選んでください。", en: "Which word fits the sentence?" },
    { no: 4, kind: "paraphrase", count: 5, points: 5, area: "vocab", jp: "下線の部分と意味が一番近いものを一つ選んでください。", en: "Which expression is closest in meaning to the underlined part?" },
    { no: 5, kind: "usage", count: 5, points: 5, area: "vocab", jp: "次の言葉の使い方が正しい文を一つ選んでください。", en: "Which sentence uses the word correctly?" },
  ] },
  { key: "s2", jp: "言語知識（文法）・読解", en: "Language knowledge: grammar · Reading", minutes: 70, mondai: [
    { no: 1, kind: "grammar", count: 13, points: 13, area: "grammar", jp: "（　）に入れるのに最もよいものを一つ選んでください。", en: "Which form fits the sentence?" },
    { no: 2, kind: "order", count: 5, points: 5, area: "grammar", jp: "正しい文になるように並べて、★の位置に来るものを一つ選んでください。", en: "Put the pieces in order. Which one goes in ★?" },
    { no: 3, kind: "text-grammar", count: 5, points: 7, area: "grammar", jp: "文章全体の流れを考えて、（１）から（５）に入るものをそれぞれ一つ選んでください。", en: "Read the text and choose what goes in each numbered gap." },
    { no: 4, kind: "short", count: 4, points: 12, area: "reading", jp: "四つの短い文章を読み、それぞれの質問に答えてください。", en: "Short passages: read and answer." },
    { no: 5, kind: "mid", count: 6, points: 24, area: "reading", jp: "次の文章を読んで、質問の答えを一つずつ選んでください。", en: "Mid-length passages: read and answer." },
    { no: 6, kind: "long", count: 4, points: 16, area: "reading", jp: "次の長い文章を読んで、内容に合う答えを一つずつ選んでください。", en: "Long passage: read and answer." },
    { no: 7, kind: "info", count: 2, points: 8, area: "reading", jp: "案内から必要な情報を探し、質問に答えてください。", en: "Information search: find the answers in the notice." },
  ] },
  { key: "s3", jp: "聴解", en: "Listening", minutes: 40, mondai: [
    { no: 1, kind: "task", count: 6, points: 12, area: "listening", jp: "質問と会話を聞いて、次に何をするか、１から４の中から選んでください。", en: "Task: what will the person do next?" },
    { no: 2, kind: "point", count: 6, points: 12, area: "listening", jp: "質問を聞いてから、選択肢を見てください。話を聞いて、答えを一つ選んでください。", en: "Point: listen for the key information." },
    { no: 3, kind: "summary", count: 3, points: 9, area: "listening", jp: "話を最後まで聞き、その後に聞こえる質問と四つの選択肢から、答えを一つ選んでください。", en: "Summary: listen for the main idea, then choose one of four spoken answers." },
    { no: 4, kind: "expression", count: 4, points: 9, area: "listening", jp: "絵を見てください。矢印の人が何と言うか、三つの中から一つ選んでください。", en: "Expressions: what does the person with the arrow say?" },
    { no: 5, kind: "response", count: 9, points: 18, area: "listening", jp: "短い文を聞いて、最も自然な返事を三つの中から一つ選んでください。", en: "Quick response: choose the best reply." },
  ] },
];

/* Everything that differs between the levels. own: mock exams with reading and listening written just for them
   (data/<level>/reading/mock-N.json and listening/mock-N.json); the others borrow the checkpoints' sets. */
const LEVELS = {
  n5: { lv: "n5", LV: "N5", base: "#/mock", home: "#/n5", lessons: [1, 25], checkpoints: [1, 2, 3, 4, 5], exams: 5, own: 5,
    sections: N5_SECTIONS, pass: { total: 80, lang: 38, listen: 19 }, hours: "about 1 hour 40 minutes",
    counts: { kreading: 7, ortho: 5, context: 6, paraphrase: 3, usage: 0, grammar: 9, order: 4, "text-grammar": 1, short: 3, mid: 1, info: 1, task: 7, point: 6, expression: 5, response: 6 } },
  n4: { lv: "n4", LV: "N4", base: "#/n4/mock", home: "#/n4", lessons: [26, 50], checkpoints: [6, 7, 8, 9, 10], exams: 5, own: 1,
    sections: N4_SECTIONS, pass: { total: 90, lang: 38, listen: 19 }, hours: "about 2 hours",
    counts: { kreading: 7, ortho: 5, context: 8, paraphrase: 4, usage: 4, grammar: 13, order: 4, "text-grammar": 1, short: 3, mid: 1, info: 1, task: 8, point: 7, expression: 5, response: 8 } },
  n3: { lv: "n3", LV: "N3", base: "#/n3/mock", home: "#/n3", lessons: [51, 75], checkpoints: [11, 12, 13, 14, 15], exams: 5, own: 5,
    sections: N3_SECTIONS, pass: { total: 95, lang: 19, reading: 19, listen: 19 }, hours: "about 2 hours 30 minutes",
    counts: { kreading: 8, ortho: 6, context: 11, paraphrase: 5, usage: 5, grammar: 13, order: 5, "text-grammar": 1, short: 4, mid: 2, long: 1, info: 1, task: 6, point: 6, summary: 3, expression: 4, response: 9 } },
};
const cfg = (lv) => LEVELS[lv] || LEVELS.n5;

/* ---------- building an exam ---------- */

const examSeed = (n, lv) => (n === "random" ? Date.now() : `jlpt-${lv}-${n}`);

/* Drills: one もんだい type, more questions, a little over the real time per question. */
const DRILL = {
  kreading: { n: 10, min: 6 }, ortho: { n: 10, min: 6 }, context: { n: 10, min: 7 }, paraphrase: { n: 6, min: 5 }, usage: { n: 6, min: 7 },
  grammar: { n: 12, min: 12 }, order: { n: 6, min: 9 }, "text-grammar": { p: 2, min: 12 }, short: { p: 5, min: 12 }, mid: { p: 2, min: 14 }, info: { p: 4, min: 12 },
  long: { p: 1, min: 12 },
  task: { n: 7, min: 9 }, point: { n: 6, min: 8 }, summary: { n: 4, min: 7 }, expression: { n: 5, min: 5 }, response: { n: 6, min: 5 },
};
export const drillKinds = (lv = "n5") => cfg(lv).sections.flatMap((s) => s.mondai.map((m) => ({ ...m, section: s, drill: DRILL[m.kind] })));
/** Drill bests are stored per kind. Preserve N5's original keys. */
const drillKey = (lv, kind) => (lv === "n5" ? kind : `${lv}-${kind}`);

/** counts: questions per kind (passages for reading kinds); defaults are the real exam's. */
export async function buildExam(n, counts = {}, lv = "n5", seed = null) {
  const L = cfg(lv);
  const C = { ...L.counts, ...counts };
  const r = rng(seed ?? examSeed(n, lv));
  // The five N3 exams have their own vocabulary blocks and disjoint selections
  // of kanji and grammar. Keep the existing seeded N5 and N4 papers stable.
  const fresh = n === "random";
  const fixedN3 = lv === "n3" && n !== "random";
  const block = (pool, size) => pool.slice((n - 1) * size, n * size);
  const vocabItems = (pool, size) => fixedN3 ? block(pool, size) : fresh ? G.pickFresh(pool, size, r) : sample(pool, size, r);
  const prevMode = kana.getMode();
  kana.setMode("kanji"); // like the real test: kanji are used, not kana-only
  try {
    // Mocks with their own reading and listening; the others borrow a checkpoint's set.
    const [a, b] = L.lessons;
    const mocks = Array.from({ length: L.own }, (_, i) => `mock-${i + 1}`);
    const sets = fixedN3 ? [`mock-${n}`] : [...mocks, ...L.checkpoints.map((k) => `checkpoint-${k}`)];
    const [words, tests, ks, grammar, vq, reads, listens] = await Promise.all([
      D.vocabRange(a, b), D.testsRange(a, b).then((qs) => fresh ? qs : qs.filter((q) => !q.practice)), D.kanjiSet(a), D.grammarRange(a, b), lv === "n5" ? D.json("paraphrase.json") : D.json("vocab-questions.json", lv),
      Promise.all(sets.map((s) => D.reading(s, lv))), Promise.all(sets.map((s) => D.listening(s, lv)))]);
    const para = lv === "n5" ? vq : { questions: vq.paraphrase };
    // Words-in-context questions: N5 has them in the lesson tests, N4 and N3 in vocab-questions.json.
    const contextPool = lv === "n5" ? tests.filter((t) => t.type === "vocab") : vq.context.map((t) => ({ ...t, type: "vocab", grammar: [] }));
    if (fresh && lv !== "n5") contextPool.push(...tests.filter((q) => q.type === "vocab"));
    const learned = G.learnedKanji(ks.list, b);
    // Kanji questions use this level's words: N4 exams test N4 words (their kanji may be from N5 or N4).
    const eligible = G.wordsWithLearnedKanji(words, learned).filter((w) => !/[～〜…－]/.test(w.kanji));
    // Real sentences only (not conjugation tables like "食べます → 食べて").
    const examples = grammar.flatMap((g) => g.examples.map((e) => e.ja)).filter((s) => !/[→／]/.test(s));
    const sentenceFor = (w) => sample(examples.filter((s) => s.includes(w.kanji) && s.length <= 40), 1, r)[0] || null;
    // Prefer words that appear in an example sentence, so the word is underlined in context like the real test.
    const withSentence = shuffle(eligible, fixedN3 ? rng("n3-kanji") : r).map((w) => ({ w, s: sentenceFor(w) })).sort((a, b) => !!b.s - !!a.s);
    const wordSet = fixedN3 ? block(withSentence, C.kreading + C.ortho) : fresh ? G.pickFresh(withSentence, C.kreading + C.ortho, r, ({ w }) => "word:" + w.id) : withSentence;
    const kr = wordSet.slice(0, C.kreading), or = wordSet.slice(C.kreading, C.kreading + C.ortho);
    const grammarItems = (kind) => {
      const pool = tests.filter((t) => t.type === kind);
      if (fixedN3) return block(shuffle(pool, rng(`n3-${kind}`)), C[kind]).map((t) => G.fromTest(t, r));
      if (fresh) return G.pickFresh(pool, C[kind], r).map((t) => G.fromTest(t, r));
      return pickTests(pool, C[kind], r);
    };

    // Reading and listening: a mock with its own set uses it; otherwise mock n takes checkpoint n's set, plus a mix.
    const k = n === "random" ? Math.floor(r() * sets.length) : sets.indexOf(Number(n) <= L.own ? `mock-${n}` : `checkpoint-${L.checkpoints[Number(n) - 1]}`);
    const passagesOf = (type, i) => reads[i].passages.filter((p) => p.type === type && (fresh || !p.practice)).map((p) => ({ set: reads[i], p }));
    const pickP = (type, count) => {
      if (fresh) {
        // A checkpoint has shorter mid and information sets. Draw whole passages
        // with the right number of questions so random papers have the same length.
        const perPassage = L.sections[1].mondai.find((m) => m.kind === type).count / L.counts[type];
        const pool = reads.flatMap((_, i) => passagesOf(type, i));
        if (Object.keys(counts).length) return G.pickFresh(pool, count, r, ({ p }) => p.questions[0].id);
        const matching = pool.filter(({ p }) => p.questions.length === perPassage);
        return G.pickFresh(matching.length >= count ? matching : pool, count, r, ({ p }) => p.questions[0].id);
      }
      const own = passagesOf(type, k);
      // Shuffle the whole pool before excluding the chosen set to retain the
      // existing random sequence for saved N5 and N4 exams.
      const extra = shuffle(reads.flatMap((_, i) => passagesOf(type, i)), r).filter(({ set }) => set !== reads[k]);
      return [...own, ...extra].slice(0, count);
    };
    const listenPool = (type) => {
      if (fresh) {
        return G.pickFresh(listens.flatMap((set) => set.items.filter((x) => x.type === type).map((it) => ({ set, it }))), C[type], r, ({ it }) => it.id);
      }
      const own = listens[k].items.filter((i) => i.type === type).map((it) => ({ set: listens[k], it }));
      const extra = shuffle(listens.flatMap((s, i) => (i === k ? [] : s.items.filter((x) => x.type === type).map((it) => ({ set: s, it })))), r);
      return [...own, ...extra];
    };

    const q = {
      kreading: kr.map(({ w, s }) => ({ ...G.readingQ(w, eligible, r), sentence: s || w.kanji, underline: w.kanji })),
      ortho: or.map(({ w, s }) => ({ ...G.orthographyQ(w, [...learned], r), sentence: s ? s.replace(w.kanji, w.kana) : w.kana, underline: w.kana, orig: s || w.kanji, word: w })),
      context: vocabItems(contextPool, C.context).map((t) => G.fromTest(t, r)),
      paraphrase: vocabItems(para.questions, C.paraphrase).map((p) => { const ch = shuffle(p.choices, r); return { id: p.id, type: "paraphrase", section: "vocab", prompt: p.q, sentence: p.q, underline: p.u, choices: ch, answer: ch.indexOf(p.choices[p.answer]), why: p.why }; }),
      usage: vocabItems(lv === "n5" ? [] : vq.usage, C.usage).map((u) => { const ch = shuffle(u.choices, r); return { id: u.id, type: "usage", section: "vocab", prompt: u.word, sentence: u.word, choices: ch, answer: ch.indexOf(u.choices[u.answer]), why: u.why }; }),
      grammar: grammarItems("grammar"),
      order: grammarItems("order"),
    };
    for (const { kind } of L.sections[1].mondai.slice(2)) {
      q[kind] = pickP(kind, C[kind]).flatMap(({ set, p }) => p.questions.map((x) => G.fromReading(set, p, x, r)));
    }
    for (const { kind } of L.sections[2].mondai) {
      q[kind] = listenPool(kind).slice(0, C[kind]).map(({ set, it }) => G.fromListening(set, it));
    }
    const sections = L.sections.map((s) => ({ ...s, mondai: s.mondai.map((m) => ({ ...m, qs: q[m.kind] })) }));
    // Only the N5 booklet uses furigana. Skip dictionary building on the other levels.
    if (lv !== "n5") return { furi: { segs: (t) => [{ t }] }, sections };
    const furi = dictionary();
    for (const [ja, k] of Object.entries(kana.kanaStrings())) furi.add(ja, k);
    for (const w of words) furi.add(w.kanji, w.kana);
    for (const g of grammar) for (const e of g.examples) furi.add(e.ja, e.kana);
    const addTest = (t) => {
      const k = kana.kanaTest(t.id);
      if (!k) return;
      furi.add(t.q, k.q);
      (t.choices || []).forEach((c, i) => furi.add(c, k.choices?.[i]));
      (t.pieces || []).forEach((c, i) => furi.add(c, k.pieces?.[i]));
    };
    tests.forEach(addTest);
    for (const t of contextPool) { furi.add(t.q, t.kana?.q); (t.choices || []).forEach((c, i) => furi.add(c, t.kana?.choices?.[i])); }
    for (const p of para.questions) { furi.add(p.q, p.kana?.q); p.choices.forEach((c, i) => furi.add(c, p.kana?.choices?.[i])); }
    for (const set of reads) for (const p of set.passages) { p.text.forEach((t, i) => furi.add(t, p.kana?.[i])); p.questions.forEach(addTest); }
    for (const set of listens) for (const it of set.items) {
      for (const x of [it.intro, it.situation, it.question, ...it.script]) if (x) furi.add(x.ja, x.kana);
      addTest(it);
    }
    return { furi, sections };
  } finally {
    kana.setMode(prevMode);
  }
}

function pickTests(list, n, r) {
  const seen = new Set(), out = [];
  for (const t of shuffle(list, r)) {
    if (out.length === n) break;
    if (t.grammar.some((g) => seen.has(g)) && list.length > n * 2) continue;
    t.grammar.forEach((g) => seen.add(g));
    out.push(G.fromTest(t, r));
  }
  return out;
}

/* ---------- scoring ---------- */

/** answers: { "s1-1-0": choiceIndex, ... } → scores like the official notice. */
export function scoreExam(sections, answers, lv = "n5") {
  const PASS = cfg(lv).pass;
  const rows = [];
  let lang = 0, reading = 0, listen = 0;
  const area = {};
  for (const s of sections) for (const m of s.mondai) {
    const each = m.qs.length ? m.points / m.qs.length : 0;
    let ok = 0;
    m.qs.forEach((q, i) => { if (answers[`${s.key}-${m.no}-${i}`] === q.answer) ok++; });
    const pts = ok * each;
    if (s.key === "s3") listen += pts;
    else if (PASS.reading && m.area === "reading") reading += pts;
    else lang += pts;
    (area[m.area] ||= { ok: 0, total: 0 });
    area[m.area].ok += ok; area[m.area].total += m.qs.length;
    rows.push({ section: s.key, no: m.no, kind: m.kind, en: m.en, ok, total: m.qs.length, points: Math.round(pts * 10) / 10, max: m.points });
  }
  lang = Math.round(lang); reading = Math.round(reading); listen = Math.round(listen);
  const total = lang + reading + listen;
  const grade = (a) => (a && a.total ? (a.ok / a.total >= 0.67 ? "A" : a.ok / a.total >= 0.34 ? "B" : "C") : "—");
  const vocab = area.vocab, gram = area.grammar;
  return { lang, ...(PASS.reading ? { reading } : {}), listen, total, rows, area,
    passed: total >= PASS.total && lang >= PASS.lang && reading >= (PASS.reading ?? 0) && listen >= PASS.listen,
    reference: { vocab: grade(vocab), grammar: grade(gram) } };
}

/** Best result across all mock exams (for the home page). */
export function bestMock(lv = "n5") {
  const all = Object.entries(store.get().tests).filter(([k]) => k.startsWith(`jlpt-${lv}-`) || (lv === "n5" && k === "mock1")).map(([, t]) => t);
  if (!all.length) return null;
  return { best: Math.max(...all.map((t) => t.best)), passed: all.some((t) => t.passed) };
}

/* ---------- pages ---------- */

export function examList(_params, lv = "n5") {
  const L = cfg(lv), { LV, pass: PASS } = L;
  const completed = Array.from({ length: L.exams }, (_, i) => store.testInfo(`jlpt-${lv}-${i + 1}`)).every(Boolean);
  const row = (n, title, sub) => {
    const t = store.testInfo(`jlpt-${lv}-${n}`);
    return h("li", { class: `node test ${t?.passed ? "passed" : ""}` }, h("a", { href: `${L.base}/${n}` },
      h("span", { class: "num" }, n === "random" ? "🎲" : n),
      h("span", { class: "info" }, h("span", { class: "t" }, title), h("span", { class: "sub" }, sub)),
      h("span", { class: "state" }, t ? chip(`Best ${t.best}/180 ${t.passed ? "合格" : ""}`, t.passed ? "passed" : "started") : chip("Not taken", "new"))));
  };
  return page(`JLPT ${LV} mock exams`,
    crumbs(["#/", "Home"], [L.home, LV], "Mock exams"),
    h("p", { class: "lead" }, `Full practice exams in the real JLPT ${LV} format, timing and scoring. Take one when you've finished lessons ${L.lessons[0]}–${L.lessons[1]}.`),
    h("table", { class: "breakdown" }, h("thead", {}, h("tr", {}, h("th", {}, "Section"), h("th", {}, "Time"), h("th", {}, "Questions"))),
      h("tbody", {}, L.sections.map((s) => h("tr", {}, h("td", {}, h("span", { lang: "ja" }, s.jp), h("br"), h("span", { class: "sub" }, s.en)), h("td", {}, `${s.minutes} min`),
        h("td", {}, s.mondai.map((m) => `もんだい${m.no}: ${m.count}`).join(" · ")))))),
    h("p", {}, PASS.reading
      ? `Language knowledge (vocabulary and grammar), reading and listening are each scored out of 60. You pass with ${PASS.total} or more out of 180 and at least ${PASS.reading} in each of the three sections. Scores are practice estimates.`
      : `Scored on the JLPT scale: language knowledge and reading 0–120, listening 0–60, total 0–180. You pass with ${PASS.total} or more, as long as you also reach ${PASS.lang} and ${PASS.listen} in the two parts.`),
    h("ol", { class: "path" },
      Array.from({ length: L.exams }, (_, i) => row(i + 1, `Mock exam ${i + 1}`, i < L.own ? "Its own questions and recordings: retake it to see your progress"
        : `Its own language questions; reading and listening from checkpoint ${L.checkpoints[i]} plus a mix. Retake it to see your progress`)),
      row("random", completed ? "Fresh practice exam" : "Random exam", "Practice paper drawn from all sections. Unseen questions first, then the oldest repeats. This is not a fixed mock.")),
    h("h2", {}, "Drills · 練習"),
    h("p", {}, "Practise one もんだい type at a time, in exam format with a timer. Unseen questions come first. Review answers and explanations afterwards."),
    drillGroups(lv));
}

export function drillList(lv, listening = false) {
  const title = cfg(lv).LV + (listening ? " listening drills" : " Mondai drills");
  return page(title, crumbs(["#/practice","Practice"],title), drillGroups(lv,listening));
}

function drillGroups(lv, listening = false) {
  const L = cfg(lv);
  return L.sections.filter(s=>!listening || s.mondai.some(m=>m.area==="listening")).map((s) => h("div", { class: "drill-group" },
      h("h3", { lang: "ja" }, s.jp, h("span", { class: "sub" }, ` ${s.en}`)),
      h("div", { class: "drills" }, drillKinds(lv).filter((d) => d.section.key === s.key).map((d) => {
        const best = store.get().drills?.[drillKey(lv, d.kind)];
        return h("a", { class: "card drill", href: `${L.base}/drill/${d.kind}` },
          h("span", { class: "m", lang: "ja" }, `もんだい${d.no}`),
          h("span", { class: "t" }, d.en.replace(/ \(.*\)$/, "")),
          h("span", { class: "sub" }, `${d.drill.n ? `${d.drill.n} questions` : `${d.drill.p} passages`} · ${d.drill.min} min`),
          best != null ? chip(`Best ${best}%`, best >= 80 ? "passed" : "started") : chip("Not tried", "new"));
      }))));
}

/** A drill: one もんだい type in exam format, new questions each time. */
export function drill({ kind }, lv = "n5") {
  const d = drillKinds(lv).find((x) => x.kind === kind);
  if (!d) throw notFound("There is no drill of that kind.");
  return exam({ n: "random", drill: d }, lv);
}

export function exam({ n, drill: dr = null }, lv = "n5") {
  const L = cfg(lv), { LV, pass: PASS } = L;
  if (!(n === "random" || (Number.isInteger(+n) && +n >= 1 && +n <= L.exams && String(+n) === String(n)))) throw notFound(L.exams === 1 ? "There is one fixed mock exam, and a random one." : `There are mock exams 1 to ${L.exams}.`);
  const root = h("div", { class: "exam-root" });
  const key = `jlpt-${lv}-${n}`;
  const title = dr ? `Drill: ${dr.section.key === "s3" ? "聴解" : dr.section.key === "s1" ? "文字・語彙" : "文法・読解"} もんだい${dr.no}` : n === "random" ? "Fresh practice exam (variable paper)" : `Mock exam ${n}`;
  const candidate = { name: (accountsEnabled() && auth.user()?.name) || "", no: `${LV}-${String(Math.abs(hash(`${Date.now()}`)) % 1e8).padStart(8, "0")}` };

  // 受験票 + rules
  const nameInput = h("input", { type: "text", class: "answer-input", value: candidate.name, placeholder: "Your name", "aria-label": "Your name", maxlength: 40 });
  const voice = h("p", { class: "sub" }, "Listening uses recorded audio. Check your volume: ",
    btn("Test the sound", () => audio.playOne("ban-1"), "small", "volume-2"));
  const info = store.testInfo(key);
  if (dr) root.replaceChildren(
    h("div", { class: "card ticket drill-intro" },
      h("p", { class: "eyebrow" }, "Drill · 練習"),
      h("p", { class: "big-title", lang: "ja" }, `もんだい${dr.no}`),
      h("p", {}, dr.en),
      h("p", { class: "m-inst", lang: "ja" }, dr.jp),
      h("p", { class: "sub" }, `${dr.drill.n ? `${dr.drill.n} questions` : `${dr.drill.p} passages`} · ${dr.drill.min} minutes · unseen questions first${dr.section.key === "s3" ? " · the recording plays once" : ""}`),
      h("div", { class: "row" }, btn("Start the drill →", () => begin(), "primary"), btnLink(L.base, "Back", "ghost"))));
  else root.replaceChildren(
    h("div", { class: "card ticket" },
      h("p", { class: "eyebrow" }, "受験票 · Admission ticket"),
      h("p", { class: "big-title", lang: "ja" }, `日本語能力試験 ${LV} （模擬試験）`),
      h("dl", { class: "account" }, h("dt", {}, "Exam"), h("dd", {}, title), h("dt", {}, "No."), h("dd", {}, candidate.no), h("dt", {}, "Name"), h("dd", {}, nameInput))),
    h("h2", {}, "受験上の注意 · Rules"),
    h("ul", {},
      h("li", {}, `Three sections, each with its own timer: vocabulary ${L.sections[0].minutes} min, grammar & reading ${L.sections[1].minutes} min, listening ${L.sections[2].minutes} min. When time runs out, the section is handed in automatically.`),
      h("li", {}, "Choose an answer by clicking it. You can change answers and mark questions 見直し (to check) until you hand the section in."),
      h("li", {}, "Once a section is handed in you can't go back to it, just like the real exam."),
      h("li", {}, "Listening is one recording for the whole section, like the test centre: it starts by itself, plays once without stopping, and pauses after each question so you can answer. The script is not shown until the exam is over."),
      h("li", {}, `No dictionaries or notes. Find a quiet place for ${L.hours}, with short breaks between sections.`),
      h("li", {}, lv === "n5" ? "Like the real test, kanji have their reading (ふりがな) printed above them, except in the questions that test how a kanji word is read." : "This booklet uses kanji without furigana.")),
    voice,
    info ? h("p", {}, "Your best on this exam: ", h("strong", {}, `${info.best} / 180`), info.passed ? " 合格 ✓" : "") : null,
    h("div", { class: "row" }, btn("I'm ready — start section 1 →", () => { candidate.name = nameInput.value.trim(); begin(); }, "primary")));

  // An exam left by a refresh or a closed tab (same browser tab, within 2 hours): offer to carry on.
  const SAVE = `n5-exam-${lv}-${n}`;
  const saved = (() => { try { const v = JSON.parse(sessionStorage.getItem(SAVE)); return v && Date.now() - v.savedAt < 2 * 3600_000 ? v : null; } catch { return null; } })();
  if (!dr && saved) {
    const done = Object.values(saved.answers).filter((a) => a != null).length;
    root.prepend(h("div", { class: "card resume", role: "region", "aria-label": "Unfinished exam" },
      h("h2", {}, "Resume where you left off?"),
      h("p", {}, `You were in section ${saved.si + 1} of 3 with ${done} answers. ${saved.left != null ? `${Math.ceil(saved.left / 60)} minutes were left on that section's timer.` : "You were on the break before it."}`),
      h("div", { class: "row" },
        btn("Resume where you left off", () => { Object.assign(candidate, saved.candidate || {}); begin(saved); }, "primary"),
        btn("Start again", (e) => { sessionStorage.removeItem(SAVE); e.target.closest(".resume").remove(); }, ""))));
  }

  let sections = null, furi = null, practice = false;
  const answers = {}, flags = new Set();
  let startedAt = Date.now(), seed = null, saveAt = 0;
  /** Keeps the exam in this tab's session storage, so a refresh can resume it. left: seconds on the section timer. */
  const save = (si, left) => {
    if (dr || practice) return;
    saveAt = Date.now();
    try { sessionStorage.setItem(SAVE, JSON.stringify({ paper: n === "random" ? sections : undefined, seed, si, left, answers, flags: [...flags], candidate, startedAt, savedAt: Date.now() })); } catch {}
  };
  const unsave = () => { try { sessionStorage.removeItem(SAVE); } catch {} };

  async function begin(from = null) {
    seed = from?.seed ?? (n === "random" ? Date.now() : null);
    if (from) { Object.assign(answers, from.answers); from.flags.forEach((f) => flags.add(f)); startedAt = from.startedAt || startedAt; }
    root.replaceChildren(h("p", { class: "loading-text", role: "status" }, "Preparing your question booklet…"));
    try {
      ({ sections, furi } = await buildExam(n, dr ? { [dr.kind]: dr.drill.n ?? dr.drill.p } : {}, lv, seed));
      if (from?.paper) sections = from.paper;
      if (dr) { const s = sections.find((x) => x.key === dr.section.key); sections = [{ ...s, minutes: dr.drill.min, mondai: s.mondai.filter((m) => m.kind === dr.kind) }]; }
    } catch (e) { root.replaceChildren(h("p", { class: "notice error" }, `Couldn't prepare the exam: ${e.message}`)); return; }
    document.body.classList.add("in-exam");
    setGuard(() => "Leave the exam? Your answers will be lost.");
    if (from && from.left == null && from.si > 0) breakScreen(from.si - 1, false);
    else runSection(from?.si ?? 0, from?.left ?? null);
  }

  function runSection(si, leftSec = null) {
    const s = sections[si];
    store.markSeen(s.mondai.flatMap((m) => m.qs));
    const ids = s.mondai.flatMap((m) => m.qs.map((_, i) => `${s.key}-${m.no}-${i}`));
    const endsAt = Date.now() + (leftSec ?? s.minutes * 60) * 1000;
    const leftNow = () => Math.max(0, Math.round((endsAt - Date.now()) / 1000));
    let timer = null;

    const clock = h("span", { class: "timer", role: "timer" });
    const count = h("span", { class: "sub" });
    const tick = () => {
      const left = Math.max(0, (endsAt - Date.now()) / 1000);
      clock.textContent = `${Math.floor(left / 60)}:${String(Math.floor(left % 60)).padStart(2, "0")}`;
      clock.classList.toggle("low", left < 120);
      if (left <= 0) handIn(true);
      else if (Date.now() - saveAt > 15_000) save(si, leftNow());
    };
    const updateCount = () => { count.textContent = `${ids.filter((id) => answers[id] != null).length}/${ids.length} answered`; };

    // Numbered like the paper: 1, 2, 3… across the section; listening starts again at 1 in each もんだい (1ばん, 2ばん…).
    let no = 0;
    const numberOf = {};
    for (const m of s.mondai) {
      if (s.key === "s3") no = 0;
      m.qs.forEach((_, i) => { numberOf[`${s.key}-${m.no}-${i}`] = ++no; });
    }
    // Question navigator: one button per question, grouped by もんだい.
    const navBtns = {};
    const syncNav = (id) => { const b = navBtns[id]; if (b) { b.classList.toggle("done", answers[id] != null); b.classList.toggle("flag", flags.has(id)); } };
    const nav = h("nav", { class: "q-nav", "aria-label": "Questions" },
      s.mondai.map((m) => h("div", { class: "q-nav-m" },
        h("span", { class: "q-nav-t", lang: "ja" }, `もんだい${m.no}`),
        h("div", { class: "q-nav-b" }, m.qs.map((_, i) => {
          const id = `${s.key}-${m.no}-${i}`;
          return (navBtns[id] = h("button", { type: "button", "aria-label": `もんだい${m.no} question ${numberOf[id]}`,
            onclick: () => document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "center" }) }, String(numberOf[id])));
        })))));

    const mark = (id, c) => {
      answers[id] = answers[id] === c ? null : c;
      document.querySelectorAll(`[data-q="${id}"] .opt`).forEach((b, k) => { b.classList.toggle("on", answers[id] === k); b.setAttribute("aria-pressed", String(answers[id] === k)); });
      updateCount(); syncNav(id); save(si, leftNow());
    };
    const flag = (id, b) => { flags.has(id) ? flags.delete(id) : flags.add(id); b.classList.toggle("on", flags.has(id)); syncNav(id); save(si, leftNow()); };

    // Text with furigana over its kanji. range: [start, end) to underline; noRead: no furigana there (the word being tested).
    const R = (text, { u = null, noRead = false } = {}) => {
      if (!text) return "";
      const i = u ? text.indexOf(u) : -1;
      const range = i >= 0 ? [i, i + u.length] : null;
      return rubyNodes(h, furi.segs(text), { skip: range, underline: !!range, noRead });
    };
    // もんだい2 (orthography): the tested word is written in kana; the rest of the sentence keeps its kanji and furigana.
    const orthoPrompt = (q) => {
      const segs = furi.segs(q.orig), w = q.word, at = q.orig.indexOf(w.kanji);
      if (at < 0) return R(q.sentence, { u: q.underline });
      const out = [];
      let pos = 0, put = false;
      for (const x of segs) {
        const a = pos, b = pos + x.t.length;
        pos = b;
        if (b <= at || a >= at + w.kanji.length) { if (a >= at + w.kanji.length && !put) { out.push({ t: w.kana, mark: true }); put = true; } out.push(x); continue; }
        if (a < at) out.push({ t: x.t.slice(0, at - a) });
        if (!put) { out.push({ t: w.kana, mark: true }); put = true; }
        if (b > at + w.kanji.length) out.push({ t: x.t.slice(at + w.kanji.length - a) });
      }
      if (!put) out.push({ t: w.kana, mark: true });
      return out.map((x) => (x.mark ? h("u", { class: "ul" }, x.t) : x.rt ? rubyNodes(h, [x]) : x.t));
    };

    const promptOf = (m, q) => {
      if (m.kind === "kreading") return R(q.sentence, { u: q.underline, noRead: true });
      if (m.kind === "ortho") return orthoPrompt(q);
      if (q.sentence) return R(q.sentence, { u: q.underline });
      if (s.key === "s3") return "";
      return R(q.prompt);
    };
    // Choices: plain where the choices themselves are the test (kanji spellings), furigana elsewhere.
    const choiceOf = (m, c) => (m.kind === "ortho" || m.kind === "kreading" ? c : R(c));

    const passageOnce = new Set();
    const isListen = s.key === "s3";
    const qBlock = (m, q, i) => {
      const id = `${s.key}-${m.no}-${i}`;
      // Listening pictures: もんだい1–2 a numbered 2×2 panel (words only when a choice can't be drawn),
      // Expressions have a scene with an arrow at the speaker. The rest are audio only.
      const L = isListen ? q.listening : null;
      const panel = L && ["task", "point"].includes(m.kind) ? choicePanel(L.choices, L.question?.ja) : null;
      const pic = panel || (L && m.kind === "expression"
        ? h("figure", { class: "scene-box" }, scene(L.situation?.ja))
        : null);
      const showChoiceText = !isListen || (!panel && !G.heardOnly(m.kind));
      return h("div", { class: `eq${isListen ? " listen" : ""}`, id, "data-q": id },
        q.passage && !passageOnce.has(q.passage) ? (passageOnce.add(q.passage), passage(q.passage)) : null,
        h("div", { class: "eq-head" },
          h("span", { class: "eq-no" }, numberOf[id]),
          h("div", { class: "eq-prompt", lang: "ja" }, promptOf(m, q)),
          h("button", { type: "button", class: `flag-btn ${flags.has(id) ? "on" : ""}`, title: "Mark to check later (見直し)", onclick: (e) => flag(id, e.currentTarget) }, "見直し")),
        pic,
        h("div", { class: `eq-opts${showChoiceText ? "" : " nums"}${showChoiceText && q.choices.some((c) => c.length > 14) ? " long" : ""}`, role: "group", "aria-label": `Question ${numberOf[id]} choices` },
          q.choices.map((c, k) => h("button", { type: "button", class: `opt ${answers[id] === k ? "on" : ""}`, lang: "ja", "aria-pressed": String(answers[id] === k),
            "data-correct": globalThis.__N5_TEST__ && k === q.answer ? "1" : null, onclick: () => mark(id, k) },
            h("span", { class: "c" }, panel ? String(k + 1) : CIRCLED[k]), showChoiceText ? [" ", choiceOf(m, c)] : null))));
    };
    const passage = (p) => h("article", { class: `passage exam-passage ${p.type}` },
      p.title ? h("h3", { lang: "ja" }, R(p.title)) : null,
      p.text.map((t) => h("p", { lang: "ja", class: "ja" }, R(t))));

    // Listening: one continuous recording, played once — like the test centre. Each もんだい shows its own
    // player (instructions, then 1ばん, 2ばん…), and the recording runs on into the next もんだい by itself.
    // The scripts are never shown here; they appear in the answers after the exam.
    const players = {};
    let deck = null;
    if (isListen) {
      const steps = [], at = [];
      const push = (step, m, id = null, label = "") => { steps.push(step); at.push({ m: m.no, id, label }); };
      for (const m of s.mondai) {
        push({ file: `${lv === "n3" ? "n3-" : ""}mondai-${m.kind}` }, m, null, "せつめい");
        push({ pause: 1500 }, m, null, "せつめい");
        m.qs.forEach((q, i) => {
          const id = `${s.key}-${m.no}-${i}`, label = `${numberOf[id]}ばん`;
          push({ file: `ban-${numberOf[id]}` }, m, id, label);
          push({ pause: 600 }, m, id, label);
          push({ file: q.listening.id }, m, id, label);
          push({ pause: ["task", "point"].includes(m.kind) ? 10000 : 7000 }, m, id, label);
        });
      }
      for (const m of s.mondai) {
        const first = at.findIndex((x) => x.m === m.no), last = at.length - 1 - [...at].reverse().findIndex((x) => x.m === m.no);
        const state = h("span", { class: "p-state" }, "Waiting");
        const bar = h("span", { class: "meter", "aria-hidden": "true" }, h("i"));
        const el = h("div", { class: "m-player", role: "status", "data-m": m.no },
          h("span", { class: "p-ico", "aria-hidden": "true" }, icon("headphones", { size: 18 })),
          h("span", { class: "p-name", lang: "ja" }, `もんだい${m.no}`), bar, state);
        players[m.no] = { el, state, bar, first, last };
      }
      const startBtn = btn("Start the listening audio", () => start(), "primary small");
      startBtn.hidden = true;
      const msg = h("span", { class: "now" }, "The recording starts in a moment and plays once, without stopping.");
      deck = h("div", { class: "audio-deck" }, h("span", { class: "dot" }), msg, startBtn);
      let started = false, cur = null;
      const setPlayer = (k) => {
        for (const p of Object.values(players)) {
          const done = k < 0 || k > p.last, on = k >= p.first && k <= p.last;
          p.el.classList.toggle("on", on); p.el.classList.toggle("done", done);
          p.state.textContent = on ? `Playing · ${at[k].label}` : done ? "Played" : "Waiting";
          p.bar.firstChild.style.width = done ? "100%" : on ? `${Math.round(((k - p.first) / (p.last - p.first + 1)) * 100)}%` : "0";
        }
      };
      const start = () => {
        if (started) return;
        started = true;
        startBtn.hidden = true;
        deck.classList.add("playing");
        msg.textContent = "Playing — the recording runs through every もんだい once.";
        audio.playlist(steps, (k) => {
          setPlayer(k);
          if (k < 0) { deck.classList.remove("playing"); msg.textContent = "The recording has finished. Check your answers, then hand in."; cur?.classList.remove("now"); return; }
          const el = at[k].id ? document.getElementById(at[k].id) : players[at[k].m].el;
          if (el && el !== cur) { cur?.classList.remove("now"); cur = el; if (at[k].id) el.classList.add("now"); el.scrollIntoView({ behavior: "smooth", block: "nearest" }); }
        }).catch(() => {
          // The browser blocked autoplay: one press starts it (still only once).
          started = false;
          deck.classList.remove("playing");
          msg.textContent = "Press to start the recording. It plays once, without stopping.";
          startBtn.hidden = false;
        });
      };
      // Download the whole recording before it starts, then play it from memory without gaps.
      const t0 = Date.now();
      const files = steps.filter((x) => x.file).map((x) => x.file);
      const startSoon = () => setTimeout(() => { if (document.body.contains(deck)) { msg.textContent = "The recording starts now and plays once, without stopping."; start(); } }, Math.max(0, 2500 - (Date.now() - t0)));
      const load = () => audio.preload(files, (d, n) => { if (!started) msg.textContent = `Loading the recording… ${d}/${n}`; }).then((failed) => {
        if (!failed) return startSoon();
        // Some clips didn't download: say so before the recording starts, instead of playing gaps.
        msg.textContent = `Some audio couldn't load (${failed} of ${new Set(files).size} clips). Check your connection.`;
        deck.append(h("span", { class: "row audio-retry" },
          btn("Retry", (e) => { e.target.closest(".audio-retry").remove(); load(); }, "primary small"),
          btn("Start anyway", (e) => { e.target.closest(".audio-retry").remove(); start(); }, "small")));
      });
      load();
    }

    const handIn = (timeUp = false) => {
      if (!timeUp) {
        const blank = ids.filter((id) => answers[id] == null).length;
        const fl = ids.filter((id) => flags.has(id)).length;
        const msg = [blank ? `${blank} unanswered` : null, fl ? `${fl} marked 見直し` : null].filter(Boolean).join(", ");
        if (!confirm(`Hand in this section${msg ? ` (${msg})` : ""}? You can't come back to it.`)) return;
      }
      clearInterval(timer); tts.stop(); audio.stop();
      if (si < sections.length - 1) breakScreen(si, timeUp); else finish();
    };

    const booklet = h("div", { class: "booklet" },
      deck,
      s.mondai.map((m) => h("section", { class: "mondai" },
        h("h3", { class: "m-title", lang: "ja" }, `もんだい${m.no}`),
        h("div", { class: "m-box" }, h("p", { class: "m-inst", lang: "ja" }, R(m.jp)), h("p", { class: "m-en sub" }, m.en)),
        players[m.no]?.el,
        m.qs.map((q, i) => qBlock(m, q, i)))),
      h("div", { class: "row" }, btn("Hand in this section →", () => handIn(false), "primary")));

    root.replaceChildren(
      h("div", { class: "exam-bar" },
        h("div", { class: "exam-title" }, h("span", { class: "eyebrow" }, dr ? title : practice ? `Your mistakes · part ${si + 1}/${sections.length}` : `${title} · Section ${si + 1}/3`), h("span", { lang: "ja", class: "t" }, s.jp)),
        count, clock,
        btn("Hand in", () => handIn(false), "small")),
      h("div", { class: "exam-layout" }, nav, booklet));
    updateCount(); tick();
    timer = setInterval(tick, 500);
    window.addEventListener("hashchange", () => { clearInterval(timer); tts.stop(); audio.stop(); unsave(); }, { once: true });
    save(si, leftNow());
    root.scrollIntoView();
  }

  function breakScreen(si, timeUp) {
    const nx = sections[si + 1];
    const s = sections[si];
    store.markSeen(s.mondai.flatMap((m) => m.qs));
    const answered = s.mondai.reduce((a, m) => a + m.qs.filter((_, i) => answers[`${s.key}-${m.no}-${i}`] != null).length, 0);
    const total = s.mondai.reduce((a, m) => a + m.qs.length, 0);
    save(si + 1, null);
    root.replaceChildren(h("div", { class: "card break" },
      h("p", { class: "eyebrow" }, "休憩 · Break"),
      h("h2", { tabindex: "-1" }, `Section ${si + 1} handed in`),
      timeUp ? h("p", { class: "notice" }, "Time ran out, so the section was handed in automatically.") : null,
      h("p", {}, `You answered ${answered} of ${total} questions.`),
      h("p", {}, "Next: ", h("strong", { lang: "ja" }, nx.jp), ` (${nx.en}) — ${nx.minutes} minutes.`),
      nx.key === "s3" ? h("p", { class: "sub" }, "Put on headphones and check the volume. The listening is one recording that starts by itself and plays once, without stopping.") : null,
      h("p", { class: "sub" }, "Take a short break. The timer starts when you press the button."),
      btn(`Start section ${si + 2} →`, () => runSection(si + 1), "primary")));
    root.querySelector("h2").focus();
  }

  function finish() {
    setGuard(null);
    unsave();
    document.body.classList.remove("in-exam");
    for (const s of sections) for (const m of s.mondai) m.qs.forEach((q, i) => { const a = answers[`${s.key}-${m.no}-${i}`]; if (a != null) store.noteAnswer(q, a === q.answer); });
    if (dr || practice) return drillDone();
    const sc = scoreExam(sections, answers, lv);
    store.recordTest(key, { mondai: sc.rows.map(r => [r.kind, r.ok, r.total]), score: sc.total, passed: sc.passed, lang: sc.lang, reading: sc.reading, listen: sc.listen, minutes: Math.round((Date.now() - startedAt) / 60000) });
    root.replaceChildren(report(sc));
    root.querySelector("h2")?.focus();
  }

  function report(sc) {
    const hist = (store.testInfo(key)?.history || []).slice(-6);
    const weak = sc.rows.filter((r) => r.total && r.ok / r.total < 0.6).sort((a, b) => a.ok / a.total - b.ok / b.total).slice(0, 3);
    return h("div", { class: "results report" },
      h("div", { class: "card notice-card" },
        h("p", { class: "eyebrow" }, "合否結果通知書 · Score report (practice)"),
        h("div", { class: "report-head" },
          h("dl", { class: "account" }, h("dt", {}, "Name"), h("dd", {}, candidate.name || "—"), h("dt", {}, "No."), h("dd", {}, candidate.no),
            h("dt", {}, "Exam"), h("dd", {}, `${title} · ${LV}`), h("dt", {}, "Date"), h("dd", {}, new Date().toLocaleDateString())),
          h("div", { class: `stamp ${sc.passed ? "pass" : "fail"}`, lang: "ja" }, sc.passed ? "合格" : "不合格", h("span", {}, sc.passed ? "PASSED" : "NOT PASSED"))),
        h("h2", { tabindex: "-1" }, `総合得点 Total: ${sc.total} / 180`),
        h("table", { class: "breakdown score-table" },
          h("thead", {}, h("tr", {}, h("th", {}, "得点区分 Section"), h("th", {}, "得点 Score"), h("th", {}, "基準点 Minimum"))),
          h("tbody", {},
            h("tr", {}, h("td", { lang: "ja" }, PASS.reading ? "言語知識（文字・語彙・文法）" : "言語知識（文字・語彙・文法）・読解", h("br"), h("span", { class: "sub" }, PASS.reading ? "Language knowledge (vocabulary, grammar)" : "Language knowledge (vocabulary, grammar) · Reading")),
              h("td", {}, h("strong", {}, `${sc.lang} / ${PASS.reading ? 60 : 120}`)), h("td", {}, `${PASS.lang} `, sc.lang >= PASS.lang ? "✓" : "✗")),
            PASS.reading ? h("tr", {}, h("td", { lang: "ja" }, "読解", h("br"), h("span", { class: "sub" }, "Reading")),
              h("td", {}, h("strong", {}, `${sc.reading} / 60`)), h("td", {}, `${PASS.reading} `, sc.reading >= PASS.reading ? "✓" : "✗")) : null,
            h("tr", {}, h("td", { lang: "ja" }, "聴解", h("br"), h("span", { class: "sub" }, "Listening")),
              h("td", {}, h("strong", {}, `${sc.listen} / 60`)), h("td", {}, `${PASS.listen} `, sc.listen >= PASS.listen ? "✓" : "✗")),
            h("tr", {}, h("th", {}, "総合得点 Total"), h("th", {}, `${sc.total} / 180`), h("th", {}, `合格点 ${PASS.total} `, sc.total >= PASS.total ? "✓" : "✗")))),
        h("p", { class: "eyebrow" }, "参考情報 · Reference information"),
        h("div", { class: "ref-grades" },
          h("div", {}, h("span", { lang: "ja" }, "文字・語彙"), h("span", { class: `grade g${sc.reference.vocab}` }, sc.reference.vocab)),
          h("div", {}, h("span", { lang: "ja" }, "文法"), h("span", { class: `grade g${sc.reference.grammar}` }, sc.reference.grammar))),
        h("p", { class: "sub" }, "A: 67% or more correct · B: 34–66% · C: under 34% (the same bands as the official notice)."),
        h("p", {}, sc.passed ? `合格 — a result like this suggests you are on track for the real JLPT ${LV}.`
          : PASS.reading ? `Not a pass yet. You need ${PASS.total}/180 in total and at least ${PASS.reading}/60 in each of language knowledge, reading and listening.`
          : `Not a pass yet. You need ${PASS.total}/180 in total, at least ${PASS.lang} in language knowledge & reading and at least ${PASS.listen} in listening.`),
        h("p", { class: "sub disclaimer" }, "Practice estimate from this mock's points — not an official JLPT result. The real test uses scaled scores, so a real score can differ. Not affiliated with the JLPT organisers.")),
      h("h3", {}, "Score by もんだい"),
      h("table", { class: "breakdown" }, h("thead", {}, h("tr", {}, h("th", {}, "Part"), h("th", {}, "Correct"), h("th", {}, "Points"))),
        h("tbody", {}, sc.rows.map((r) => h("tr", {}, h("td", {}, h("span", { lang: "ja" }, `${r.section === "s1" ? "文字・語彙" : r.section === "s2" ? "文法・読解" : "聴解"} もんだい${r.no}`), h("br"), h("span", { class: "sub" }, r.en)),
          h("td", {}, `${r.ok}/${r.total}`), h("td", {}, `${r.points} / ${r.max}`))))),
      weak.length ? [h("h3", {}, "Focus next on"), h("ul", {}, weak.map((r) => h("li", {}, `${r.en} — ${r.ok}/${r.total} correct`)))] : null,
      hist.length > 1 ? [h("h3", {}, "Your attempts at this exam"), h("ul", {}, hist.map((x) => h("li", {}, `${new Date(x.date).toLocaleDateString()}: ${x.score}/180 (${x.lang ?? "?"} + ${PASS.reading ? `${x.reading ?? "?"} + ` : ""}${x.listen ?? "?"}) ${x.passed ? "合格" : ""}`)))] : null,
      h("h3", {}, "Answers and explanations"),
      reviewList(),
      h("div", { class: "row no-print" },
        wrongCount() ? btn(`Practise your ${wrongCount()} mistakes →`, practiseMistakes, "primary") : null,
        btn("🖨 Print / save as PDF", () => window.print()),
        btnLink(`${L.base}/${n}`, "Retake", ""),
        btnLink(L.base, "All mock exams", "")));
  }

  const wrongIn = (s, m) => m.qs.filter((q, i) => answers[`${s.key}-${m.no}-${i}`] !== q.answer);
  const wrongCount = () => sections.reduce((a, s) => a + s.mondai.reduce((b, m) => b + wrongIn(s, m).length, 0), 0);

  /** Answer only the questions you got wrong again, in the same booklet format (a short timer per part). */
  function practiseMistakes() {
    const next = sections.map((s) => {
      const mondai = s.mondai.map((m) => ({ ...m, qs: wrongIn(s, m) })).filter((m) => m.qs.length);
      const count = mondai.reduce((a, m) => a + m.qs.length, 0);
      return { ...s, mondai, minutes: Math.max(3, Math.ceil(count * (s.key === "s3" ? 1.5 : 1.2))) };
    }).filter((s) => s.mondai.length);
    for (const k of Object.keys(answers)) delete answers[k];
    flags.clear();
    sections = next;
    practice = true;
    document.body.classList.add("in-exam");
    setGuard(() => "Leave the practice? Your answers will be lost.");
    runSection(0);
  }

  function drillDone() {
    const total = sections.reduce((a, s) => a + s.mondai.reduce((b, m) => b + m.qs.length, 0), 0);
    const ok = total - wrongCount();
    const pc = Math.round((ok / total) * 100);
    const best = dr ? store.get().drills?.[drillKey(lv, dr.kind)] : null;
    if (dr) store.recordDrill(drillKey(lv, dr.kind), pc);
    root.replaceChildren(h("div", { class: "results report" },
      h("div", { class: "card result-hero" },
        ring(ok / total, { size: 96, stroke: 10, label: `${ok} of ${total} correct` }),
        h("div", {},
          h("p", { class: "eyebrow" }, practice ? `${title} · your mistakes, second try` : title),
          h("h2", { tabindex: "-1" }, `${ok} / ${total} correct`),
          h("p", { class: "sub" }, practice
            ? (ok === total ? "All fixed. Retake the full exam when you're ready." : "Read the explanations for the ones still wrong, then retake the exam later.")
            : pc >= 80 ? "Strong — this もんだい type is ready for the exam." : pc >= 60 ? "Close. Read the explanations below, then try another set." : "Keep practising: read the explanations below, then try another set."),
          best != null ? h("p", { class: "sub" }, `Your best before: ${best}%`) : null)),
      h("h3", {}, "Answers and explanations"),
      reviewList(true),
      h("div", { class: "row" },
        practice && wrongCount() ? btn(`Try the ${wrongCount()} still wrong →`, practiseMistakes, "primary") : null,
        dr ? btn("Another set →", () => { const here = location.hash; history.replaceState(null, "", L.base); location.hash = here; }, "primary") : btnLink(`${L.base}/${n}`, "Retake the exam", ""),
        btnLink(L.base, "All drills and exams", ""))));
    root.querySelector("h2")?.focus();
  }

  function reviewList(open = false) {
    return sections.map((s) => h("details", { class: "review-sec", open },
      h("summary", {}, h("span", { lang: "ja" }, s.jp), ` — ${s.en}`),
      s.mondai.map((m) => h("div", {}, h("p", { class: "sheet-m", lang: "ja" }, `もんだい${m.no}`),
        h("ol", { class: "mistakes" }, m.qs.map((q, i) => {
          const a = answers[`${s.key}-${m.no}-${i}`];
          const ok = a === q.answer;
          const study = studyLink(q.ref);
          return h("li", { class: ok ? "ok" : "bad" },
            q.listening ? h("details", {}, h("summary", {}, "Script"), listenLines(q.listening).map((l) => h("p", { lang: "ja" }, l.text))) : null,
            h("p", { lang: "ja", class: "ja" }, q.sentence || q.prompt || (q.passage ? `「${q.passage.title}」` : "")),
            h("p", {}, ok ? "✓ " : "✗ ", "Your answer: ", a == null ? "—" : `${CIRCLED[a]} ${q.choices[a]}`, " · Correct: ", h("strong", {}, `${CIRCLED[q.answer]} ${q.choices[q.answer]}`)),
            q.why ? h("p", { class: "why" }, q.why) : null,
            !ok && study ? h("p", { class: "study" }, h("a", { href: study[0], class: "btn ghost small" }, study[1], " →")) : null,
            ok ? null : explainButton(q, a ?? null),
            reportLink(q, `${title} · ${s.key}-${m.no}-${i + 1}`));
        }))))));
  }

  return page(title, crumbs(["#/", "Home"], [L.home, LV], [L.base, "Mock exams"], dr ? "Drill" : title), root);
}

/** "Report a problem" with this question: a new GitHub issue with the question only (nothing about the learner). */
function reportLink(q, where) {
  const text = [q.sentence || q.prompt || q.passage?.title || "", ...(q.choices || []).map((c, k) => `${CIRCLED[k]} ${c}`)].join("\n");
  const url = `https://github.com/jeshnavvelagapudi07/n5/issues/new?${new URLSearchParams({ title: `Problem in ${q.id || where}`, body: `Question: ${where}${q.id ? ` (${q.id})` : ""}\n\n${text}\n\nWhat's wrong:\n` })}`;
  return h("p", { class: "report-q" }, h("a", { href: url, target: "_blank", rel: "noopener", class: "sub" }, "Report a problem with this question"));
}

/** What is spoken for a listening item: intro, conversation, question, and (for some types) the choices. */
function listenLines(it) {
  const lines = [];
  if (it.intro) lines.push({ speaker: "N", text: it.intro.ja });
  if (it.situation) lines.push({ speaker: "N", text: it.situation.ja });
  it.script.forEach((l) => lines.push({ speaker: l.speaker, text: l.ja }));
  if (it.question) lines.push({ speaker: "N", text: it.question.ja });
  if (G.heardOnly(it.type)) it.choices.forEach((c, n) => lines.push({ speaker: "N", text: `${n + 1}。${c}` }));
  return lines;
}

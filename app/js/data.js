// Loads the JSON data once and caches it in memory.
const BASE = new URL("../../data/n5/", import.meta.url);
const cache = new Map();
const pad = (n) => String(n).padStart(2, "0");

export function json(path) {
  if (!cache.has(path)) {
    const p = fetch(new URL(path, BASE)).then((r) => {
      if (!r.ok) throw new Error(`Couldn't load ${path} (${r.status})`);
      return r.json();
    });
    p.catch(() => cache.delete(path)); // allow retry after a network error
    cache.set(path, p);
  }
  return cache.get(path);
}

export const lessons = () => json("lessons.json");
export const kanji = () => json("kanji.json");
export const kanaTable = () => json("kana.json");
export const vocab = (n) => json(`vocab/lesson-${pad(n)}.json`).then((d) => d.words.map((w) => ({ ...w, lesson: n })));
export const grammar = (n) => json(`grammar/lesson-${pad(n)}.json`).then((d) => d.points);
export const tests = (n) => json(`tests/lesson-${pad(n)}.json`).then((d) => d.questions);
export const reading = (set) => json(`reading/${set}.json`);
export const listening = (set) => json(`listening/${set}.json`);
/** Sentence questions for a lesson's words, keyed by word id ({} if the lesson has none yet). */
export const sentences = (n) => json(`sentences/lesson-${pad(n)}.json`).then((d) => Object.fromEntries(d.questions.map((q) => [q.word, q])), () => ({}));
export const sentencesRange = async (a, b) => Object.assign({}, ...(await Promise.all(Array.from({ length: b - a + 1 }, (_, i) => sentences(a + i)))));

const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const many = (f, a = 1, b = 25) => Promise.all(range(a, b).map(f)).then((x) => x.flat());
export const vocabRange = (a, b) => many(vocab, a, b);
export const grammarRange = (a, b) => many(grammar, a, b);
export const testsRange = (a, b) => many(tests, a, b);

export async function kanjiSet() {
  const k = await kanji();
  return { list: k, set: new Set(k.map((x) => x.char)), chars: k.map((x) => x.char) };
}

/** Find a word / grammar point / kanji by its review key ("v:id", "g:id", "k:字"). */
export async function byKey(key) {
  const [t, id] = [key[0], key.slice(2)];
  if (t === "k") return (await kanji()).find((k) => k.char === id);
  const n = Number(/-l(\d+)-/.exec(id)[1]);
  const list = t === "v" ? await vocab(n) : await grammar(n);
  return list.find((x) => x.id === id);
}

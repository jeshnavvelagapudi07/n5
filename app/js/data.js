// Loads the JSON data once and caches it in memory.
// Lessons 1–25 are N5 (data/n5/), lessons 26–50 are N4 (data/n4/): per-lesson loaders pick the folder from the lesson number.
const DATA = new URL("../../data/", import.meta.url);
const cache = new Map();
const pad = (n) => String(n).padStart(2, "0");

export const LEVELS = { n5: { first: 1, last: 25 }, n4: { first: 26, last: 50 } };
/** "n5" or "n4" for a lesson number. */
export const levelOf = (n) => (Number(n) > 25 ? "n4" : "n5");

export function json(path, level = "n5") {
  const key = `${level}/${path}`;
  if (!cache.has(key)) {
    const p = fetch(new URL(key, DATA)).then((r) => {
      if (!r.ok) throw new Error(`Couldn't load ${path} (${r.status})`);
      return r.json();
    });
    p.catch(() => cache.delete(key)); // allow retry after a network error
    cache.set(key, p);
  }
  return cache.get(key);
}

/** A level's lessons (N5 by default). */
export const lessons = (level = "n5") => json("lessons.json", level);
export const allLessons = () => Promise.all([lessons("n5"), lessons("n4")]).then(([a, b]) => [...a, ...b]);
export const lesson = (n) => lessons(levelOf(n)).then((ls) => ls.find((l) => l.id === Number(n)));
/** N5 kanji (what N5 tests and mocks use). */
export const kanji = () => json("kanji.json");
/** N5 and N4 kanji together (each knows its lesson). */
export const kanjiAll = () => Promise.all([json("kanji.json"), json("kanji.json", "n4")]).then(([a, b]) => [...a, ...b]);
/** The kanji a lesson's pages need: N5 lessons see the N5 set, N4 lessons both. */
export const kanjiFor = (n) => (levelOf(n) === "n4" ? kanjiAll() : kanji());
export const kanaTable = () => json("kana.json");
export const vocab = (n) => json(`vocab/lesson-${pad(n)}.json`, levelOf(n)).then((d) => d.words.map((w) => ({ ...w, lesson: n })));
// N4 lessons get their grammar explanations, tests and sentence questions stage by stage;
// lessons.json says which files exist so nothing missing is fetched.
const has = async (n, kind) => levelOf(n) === "n5" || !!(await lesson(n))?.files?.includes(kind);
export const grammar = async (n) => ((await has(n, "grammar")) ? json(`grammar/lesson-${pad(n)}.json`, levelOf(n)).then((d) => d.points) : []);
export const tests = async (n) => ((await has(n, "tests")) ? json(`tests/lesson-${pad(n)}.json`, levelOf(n)).then((d) => d.questions) : []);
export const reading = (set, level = "n5") => json(`reading/${set}.json`, level);
export const listening = (set, level = "n5") => json(`listening/${set}.json`, level);
/** Sentence questions for a lesson's words, keyed by word id ({} if the lesson has none yet). */
export const sentences = async (n) => !(await has(n, "sentences")) ? {} : json(`sentences/lesson-${pad(n)}.json`, levelOf(n)).then((d) => Object.fromEntries(d.questions.map((q) => [q.word, q])), () => ({}));
export const sentencesRange = async (a, b) => Object.assign({}, ...(await Promise.all(Array.from({ length: b - a + 1 }, (_, i) => sentences(a + i)))));

const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const many = (f, a = 1, b = 25) => Promise.all(range(a, b).map(f)).then((x) => x.flat());
export const vocabRange = (a, b) => many(vocab, a, b);
export const grammarRange = (a, b) => many(grammar, a, b);
export const testsRange = (a, b) => many(tests, a, b);

export async function kanjiSet(n = 1) {
  const k = await kanjiFor(n);
  return { list: k, set: new Set(k.map((x) => x.char)), chars: k.map((x) => x.char) };
}

/** Find a word / grammar point / kanji by its review key ("v:id", "g:id", "k:字"). */
export async function byKey(key) {
  const [t, id] = [key[0], key.slice(2)];
  if (t === "k") return (await kanjiAll()).find((k) => k.char === id);
  const n = Number(/-l(\d+)-/.exec(id)[1]);
  const list = t === "v" ? await vocab(n) : await grammar(n);
  return list.find((x) => x.id === id);
}

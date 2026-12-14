// Loads the JSON data once and caches it in memory.
// Lesson numbers and progress IDs remain unique across course levels.
const DATA = new URL("../../data/", import.meta.url);
const cache = new Map();
const pad = (n) => String(n).padStart(2, "0");

export const LEVELS = { n5: { first: 1, last: 25 }, n4: { first: 26, last: 50 }, n3: { first: 51, last: 75 } };
export const LAST_LESSON = LEVELS.n3.last;
const levels = Object.keys(LEVELS);
export const levelOf = (n) => levels.find((lv) => Number(n) <= LEVELS[lv].last) || "n3";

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
export const allLessons = () => Promise.all(levels.map(lessons)).then((lists) => lists.flat());
export const lesson = (n) => lessons(levelOf(n)).then((ls) => ls.find((l) => l.id === Number(n)));
/** N5 kanji (what N5 tests and mocks use). */
export const kanji = () => json("kanji.json");
/** Keep later levels out of earlier lessons and their distractor pools. */
export const kanjiFor = (n) => Promise.all(levels
  .filter((lv) => LEVELS[lv].first <= LEVELS[levelOf(n)].last)
  .map((lv) => json("kanji.json", lv))).then((lists) => lists.flat());
export const kanjiAll = () => kanjiFor(LAST_LESSON);
export const kanaTable = async () => {
  const base = await json("kana.json");
  // Keep the beginner readings intact even if the optional intermediate table is offline.
  const [elementary, extra] = await Promise.all(["n4", "n3"].map((level) => json("kana.json", level).catch(() => ({}))));
  return { strings: { ...extra.strings, ...base.strings }, tests: { ...extra.tests, ...elementary.tests, ...base.tests } };
};
export const vocab = (n) => json(`vocab/lesson-${pad(n)}.json`, levelOf(n)).then((d) => d.words.map((w) => ({ ...w, lesson: n })));
// N4 and N3 lessons get their grammar explanations, tests and sentence questions stage by stage;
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

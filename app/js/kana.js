// Which script Japanese text is shown in, plus the kana versions of stored strings.
//   "kana":  hiragana/katakana only (default — kanji are learned in the kanji steps)
//   "both":  kanji with a kana line underneath
//   "kanji": kanji only
let mode = "kana";
let table = { strings: {}, tests: {} };

export const setMode = (m) => { mode = m; };
export const getMode = () => mode;
export const kanaOnly = () => mode === "kana";
export const setTable = (t) => { table = t || { strings: {}, tests: {} }; };

/** A stored string in the current script. */
export const T = (s) => (mode === "kana" && s ? table.strings[s] ?? s : s);

/** Kana versions of a stored question's fields (q, choices, pieces, why), or null. */
export const forQuestion = (id) => (mode === "kana" ? table.tests[id] || null : null);

/** Kana versions whatever the mode (for furigana). */
export const kanaStrings = () => table.strings;
export const kanaTest = (id) => table.tests[id] || null;

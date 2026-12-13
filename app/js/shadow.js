// Shadowing: how close what the learner said (speech recognition text) is to the model sentence.
// Recognition writes Japanese with kanji, kana or both, so the heard text is compared with both the
// sentence and its kana reading, and the better match counts. Punctuation and spaces are ignored,
// katakana is read as hiragana.

const PUNCT = /[\s、。！？!?,.「」『』（）()・…〜~ー－-]/g;
const toHira = (s) => s.replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60));
export const norm = (s) => toHira(String(s || "").normalize("NFKC")).replace(PUNCT, "");

/** Longest common subsequence length. */
function lcs(a, b) {
  const row = new Array(b.length + 1).fill(0);
  for (let i = 1; i <= a.length; i++) {
    let prev = 0;
    for (let j = 1; j <= b.length; j++) {
      const tmp = row[j];
      row[j] = a[i - 1] === b[j - 1] ? prev + 1 : Math.max(row[j], row[j - 1]);
      prev = tmp;
    }
  }
  return row[b.length];
}

const sim = (a, b) => (a.length + b.length ? (2 * lcs(a, b)) / (a.length + b.length) : 0);

/** 0–100: how well `heard` matches the sentence `ja` (with reading `kana`). */
export function shadowScore(heard, ja, kana) {
  const h = norm(heard);
  if (!h) return 0;
  return Math.round(100 * Math.max(sim(h, norm(ja)), sim(h, norm(kana || ja))));
}

export const verdict = (score) => (score >= 85 ? { tone: "ok", text: "Excellent! That sounded just right." }
  : score >= 60 ? { tone: "good", text: "Good. A few sounds were different: listen once more and repeat." }
  : { tone: "bad", text: "Not quite. Listen again, then say the whole sentence." });

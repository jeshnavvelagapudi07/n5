// Furigana (ruby) for exam text, built by lining up a kanji string with its stored kana version.
//   segments("来週 京都へ", "らいしゅう きょうとへ") → [{t:"来週", rt:"らいしゅう"}, {t:" "}, {t:"京都", rt:"きょうと"}, {t:"へ"}]
// Where no kana version is stored, each kanji run is looked up in a dictionary of runs
// learned from every aligned pair (vocabulary, examples, passages…).

const RUN = /[\p{Script=Han}々〆ヶ0-9０-９]+/gu;
const HAS_HAN = /[\p{Script=Han}々〆ヶ]/u;
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Split ja into plain text and kanji runs with their readings; null if the two don't line up. */
export function segments(ja, kana) {
  if (!ja || !kana) return null;
  if (!HAS_HAN.test(ja)) return [{ t: ja }];
  const parts = [];
  let last = 0, src = "^";
  for (const m of ja.matchAll(RUN)) {
    if (m.index > last) { parts.push({ t: ja.slice(last, m.index) }); src += esc(ja.slice(last, m.index)); }
    if (HAS_HAN.test(m[0])) { parts.push({ t: m[0], cap: true }); src += "(.+?)"; }
    else { parts.push({ t: m[0] }); src += esc(m[0]); }
    last = m.index + m[0].length;
  }
  if (last < ja.length) { parts.push({ t: ja.slice(last) }); src += esc(ja.slice(last)); }
  const got = kana.match(new RegExp(src + "$", "u"));
  if (!got) return null;
  let g = 1;
  return parts.flatMap((p) => {
    if (!p.cap) return [{ t: p.t }];
    const rt = got[g++];
    // "1時間" / "いちじかん" stays whole; "3時" / "3じ" → "3" + 時(じ).
    const d = /^[0-9０-９]+/.exec(p.t)?.[0];
    if (d && rt.startsWith(d)) return [{ t: d }, { t: p.t.slice(d.length), rt: rt.slice(d.length) }];
    return [{ t: p.t, rt }];
  });
}

/** A furigana dictionary: whole strings → kana, plus kanji runs → their most common reading. */
export function dictionary() {
  const whole = new Map();
  const runs = new Map(); // base → Map(reading → count)
  const add = (ja, kana) => {
    if (!ja || !kana || typeof ja !== "string" || typeof kana !== "string" || ja === kana) return;
    if (!whole.has(ja)) whole.set(ja, kana);
    for (const s of segments(ja, kana) || []) {
      if (!s.rt || /[0-9０-９]/.test(s.t)) continue; // "3時" → さんじ says nothing about 時 alone
      const m = runs.get(s.t) || new Map();
      m.set(s.rt, (m.get(s.rt) || 0) + 1);
      runs.set(s.t, m);
    }
  };
  const best = (base) => {
    const m = runs.get(base);
    return m ? [...m].sort((a, b) => b[1] - a[1])[0][0] : null;
  };
  /** Segments for ja: aligned with its stored kana when known, else run by run. */
  const segs = (ja) => {
    if (!ja) return [];
    const k = whole.get(ja);
    const s = k && segments(ja, k);
    if (s) return s;
    const out = [];
    let last = 0;
    for (const m of ja.matchAll(RUN)) {
      if (m.index > last) out.push({ t: ja.slice(last, m.index) });
      out.push(...runSegs(m[0]));
      last = m.index + m[0].length;
    }
    if (last < ja.length) out.push({ t: ja.slice(last) });
    return out;
  };
  // A run not seen whole: split it into the longest known pieces.
  const runSegs = (run) => {
    if (!HAS_HAN.test(run)) return [{ t: run }];
    const d = /^[0-9０-９]+/.exec(run)?.[0];
    if (d) return [{ t: d }, ...runSegs(run.slice(d.length))];
    const r = best(run);
    if (r) return [{ t: run, rt: r }];
    const out = [];
    for (let i = 0; i < run.length;) {
      let j = run.length;
      while (j > i + 1 && !best(run.slice(i, j))) j--;
      const piece = run.slice(i, j);
      out.push(best(piece) ? { t: piece, rt: best(piece) } : { t: piece });
      i = j;
    }
    return out;
  };
  return { add, segs, has: (ja) => whole.has(ja) };
}

/**
 * Ruby nodes for segments. skip: a [start, end) character range; underline wraps it in <u>,
 * noRead drops the furigana inside it (the word whose reading is being tested).
 */
export function rubyNodes(h, segs, { skip = null, underline = false, noRead = false } = {}) {
  const out = [];
  let pos = 0;
  const inSkip = (a, b) => noRead && skip && a < skip[1] && b > skip[0];
  for (const s of segs) {
    const a = pos, b = pos + s.t.length;
    pos = b;
    if (!s.rt || inSkip(a, b)) out.push({ a, b, node: s.t, plain: true });
    else out.push({ a, b, node: h("ruby", {}, s.t, h("rp", {}, "("), h("rt", {}, s.rt), h("rp", {}, ")")) });
  }
  if (!skip || !underline) return out.map((x) => x.node);
  // Cut plain text at the underline edges and wrap the range.
  const before = [], mid = [], after = [];
  for (const x of out) {
    if (!x.plain) { (x.b <= skip[0] ? before : x.a >= skip[1] ? after : mid).push(x.node); continue; }
    const t = x.node;
    const c0 = Math.max(0, Math.min(t.length, skip[0] - x.a)), c1 = Math.max(0, Math.min(t.length, skip[1] - x.a));
    if (c0) before.push(t.slice(0, c0));
    if (c1 > c0) mid.push(t.slice(c0, c1));
    if (c1 < t.length) after.push(t.slice(c1));
  }
  return [...before, h("u", { class: "ul" }, mid), ...after];
}

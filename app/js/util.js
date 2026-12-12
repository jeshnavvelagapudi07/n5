// Small pure helpers shared by the app and the unit tests (no DOM here).

/** Deterministic PRNG (mulberry32). Same seed → same sequence. */
export function rng(seed = Date.now()) {
  let a = typeof seed === "string" ? hash(seed) : seed >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hash(s) {
  let h = 2166136261;
  for (const c of s) h = Math.imul(h ^ c.codePointAt(0), 16777619);
  return h >>> 0;
}

export function shuffle(arr, r = Math.random) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function pick(arr, r = Math.random) {
  return arr[Math.floor(r() * arr.length)];
}

/** Take up to n items from arr at random. */
export function sample(arr, n, r = Math.random) {
  return shuffle(arr, r).slice(0, n);
}

export const KANJI_RE = /[一-鿿々]/;
export const hasKanji = (s) => !!s && KANJI_RE.test(s);

/** Local calendar day as YYYY-MM-DD. */
export function today(d = new Date()) {
  const p = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export function pct(ok, total) {
  return total ? Math.round((ok / total) * 100) : 0;
}

export function fmtDuration(ms) {
  if (ms <= 0) return "now";
  const m = Math.round(ms / 60000);
  if (m < 60) return `${m} min`;
  const h = Math.round(m / 60);
  if (h < 48) return `${h} h`;
  return `${Math.round(h / 24)} days`;
}

export function fmtClock(sec) {
  sec = Math.max(0, Math.ceil(sec));
  const m = Math.floor(sec / 60), s = sec % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

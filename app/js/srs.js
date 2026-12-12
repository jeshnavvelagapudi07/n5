// Spaced repetition (WaniKani-style stages). Pure functions; times in ms.
const H = 3600e3, D = 24 * H;
/** Wait after reaching stage i+1 (stage 1 = just learned). */
export const INTERVALS = [4 * H, 8 * H, 1 * D, 2 * D, 7 * D, 14 * D, 30 * D, 120 * D];
export const DONE = INTERVALS.length + 1; // 9 = retired ("burned")
export const STAGE_NAMES = ["", "New", "New", "Learning", "Learning", "Familiar", "Familiar", "Strong", "Strong", "Mastered"];

export function learn(now) {
  return { s: 1, due: now + INTERVALS[0], ok: 0, bad: 0 };
}

export function answer(item, correct, now) {
  const it = { ...item };
  if (correct) {
    it.ok++;
    it.s = Math.min(it.s + 1, DONE);
  } else {
    it.bad++;
    // Past the one-week stage, a miss drops two stages; otherwise one.
    it.s = Math.max(1, it.s - (it.s >= 5 ? 2 : 1));
  }
  it.due = it.s >= DONE ? null : now + INTERVALS[it.s - 1];
  return it;
}

export function isDue(item, now) {
  return item.s < DONE && item.due <= now;
}

/** Keys of due items, oldest due first. */
export function dueKeys(srs, now) {
  return Object.entries(srs)
    .filter(([, it]) => isDue(it, now))
    .sort((a, b) => a[1].due - b[1].due)
    .map(([k]) => k);
}

/** When the next item becomes due (ms timestamp) or null. */
export function nextDue(srs, now) {
  let n = Infinity;
  for (const it of Object.values(srs)) if (it.s < DONE && it.due > now && it.due < n) n = it.due;
  return n === Infinity ? null : n;
}

// One review window per study day. Keep recall history after the queue closes.
export const DONE = 9;
export const STAGE_NAMES = ["", "New", "New", "Learning", "Learning", "Familiar", "Familiar", "Strong", "Strong", "Mastered"];

export function midnight(time, offset = 0) {
  const d = new Date(time);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + offset).getTime();
}

export function learn(now, previous = {}) {
  return { s: 1, ok: 0, bad: 0, ...previous, at: now, due: midnight(now, 1) };
}

// Before v82 a first review was scheduled four hours after study. Recover
// the original study day. Retire old repeating schedules without losing stats.
function dueTime(item) {
  if (item.due == null) return null;
  // A stale schedule must never override the actual local day of study.
  if (item.at != null) return midnight(item.at, 1);
  return item.s === 1 && !item.ok && !item.bad ? midnight(item.due - 4 * 3600e3, 1) : null;
}

export function answer(item, correct, now) {
  const it = { ...item };
  if (correct) {
    it.ok++;
    it.s = Math.min(it.s + 1, DONE);
  } else {
    it.bad++;
    // At higher stages, a miss drops two stages; otherwise one.
    it.s = Math.max(1, it.s - (it.s >= 5 ? 2 : 1));
  }
  it.at = now;
  it.due = null;
  return it;
}

export function isDue(item, now) {
  const due = dueTime(item);
  return due != null && due <= now && now < midnight(due, 1);
}

export function queued(item, now) {
  const due = dueTime(item);
  return due != null && now < midnight(due, 1);
}

export function dueKeys(srs, now) {
  return Object.keys(srs).filter(k => isDue(srs[k], now))
    .sort((a,b) => (srs[a].at ?? srs[a].due) - (srs[b].at ?? srs[b].due));
}

export function nextDue(srs, now) {
  let next = Infinity;
  for (const item of Object.values(srs)) {
    const due = dueTime(item);
    if (due != null && due > now && due < next) next = due;
  }
  return next === Infinity ? null : next;
}

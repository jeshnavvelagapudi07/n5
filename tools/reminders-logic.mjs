// What reminder (if any) a learner gets right now. Pure: used by tools/reminders.mjs and the unit tests.
// A learner's reminder record (Firestore remind/{uid}, written by the app) holds:
//   push, email: booleans; utcHour: the hour (UTC) of their chosen time; tz: IANA time zone;
//   lastDay: their last study day (yyyy-mm-dd, their time); streak, freezes; exam: yyyy-mm-dd or ""; level; lastSent.

const DAY = 86400000;
const dayNum = (iso) => { const [y, m, d] = iso.split("-").map(Number); return Date.UTC(y, m - 1, d) / DAY; };

/** The learner's local date (yyyy-mm-dd) at `now`. */
export function localDate(now, tz) {
  try { return new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" }).format(now); }
  catch { return now.toISOString().slice(0, 10); }
}

/**
 * Returns { kind, title, body, channels: ["push", "email"] } or null.
 * Rules (at most one message a day, and none on a day they already studied):
 *   - the day before the exam: good luck;
 *   - missed yesterday? no: studied yesterday but not yet today → keep the streak (or a plain daily nudge);
 *   - away 2 days: a gentle daily nudge;
 *   - away 3, 7 or 14 days: a "come back" message; after 14 days, nothing more.
 */
export function decide(r, now = new Date()) {
  const today = localDate(now, r.tz);
  if (r.lastSent === today) return null;
  const channels = [r.push && r.subs && Object.keys(r.subs).length ? "push" : null, r.email ? "email" : null].filter(Boolean);
  if (!channels.length) return null;
  const studied = r.lastDay === today;
  const away = r.lastDay ? dayNum(today) - dayNum(r.lastDay) : Infinity;
  const toExam = r.exam ? dayNum(r.exam) - dayNum(today) : null;
  const level = (r.level || "n5").toUpperCase();
  const examLine = toExam != null && toExam > 1 ? ` ${toExam} days to your JLPT ${level}.` : "";
  if (toExam === 1) return { kind: "exam", title: `Good luck tomorrow!`, body: `Your JLPT ${level} is tomorrow. A short review of your weak points, then rest well.`, channels };
  if (studied) return null;
  if (away === 1 && r.streak > 0) {
    return { kind: "streak", title: `Keep your ${r.streak}-day streak 🔥`, body: `You haven't studied today yet. A few minutes keeps your streak going.${examLine}`, channels };
  }
  if (away <= 2) return { kind: "daily", title: "Time for Japanese", body: `A lesson step or a few reviews is enough for today.${examLine}`, channels };
  if ([3, 7, 14].includes(away)) {
    return { kind: "comeback", title: "Your Japanese is waiting", body: `It's been ${away} days. Pick up where you left off: your reviews are ready.${examLine}`, channels };
  }
  return null;
}

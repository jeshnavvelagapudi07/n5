// Study plan towards a JLPT date: days left and the pace needed to finish the lessons in time.

const DAY = 86400000;
const midnight = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());

/** The JLPT is held on the first Sunday of July and of December (in Japan; dates can differ abroad). */
export function firstSunday(year, month) {
  const d = new Date(year, month, 1);
  d.setDate(1 + ((7 - d.getDay()) % 7));
  return d;
}

/** The next two exam days after `now`. */
export function nextExamDates(now = new Date()) {
  const out = [];
  for (let y = now.getFullYear(); out.length < 2; y++) {
    for (const m of [6, 11]) {
      const d = firstSunday(y, m);
      if (d > midnight(now) && out.length < 2) out.push(d);
    }
  }
  return out;
}

export const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export const parseIso = (s) => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || ""); return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null; };

/**
 * examDate: Date; lessonsLeft: lessons not yet passed (of 25).
 * Lessons should be done 3 weeks before the exam (1 week if time is short), leaving time for mock exams.
 */
export function makePlan(examDate, lessonsLeft, now = new Date(), total = 25) {
  const today = midnight(now);
  const days = Math.round((midnight(examDate) - today) / DAY);
  if (days < 0) return { days, past: true };
  const buffer = days >= 42 ? 21 : days >= 14 ? 7 : 0;
  const studyDays = Math.max(1, days - buffer);
  const finishBy = new Date(today.getTime() + studyDays * DAY);
  const weeks = studyDays / 7;
  const perWeek = lessonsLeft ? Math.max(1, Math.ceil(lessonsLeft / Math.max(weeks, 1 / 7))) : 0;
  // Where you'd be on an even pace from 25 lessons over the full study time: are you behind?
  const tight = lessonsLeft / Math.max(weeks, 1 / 7) > 4; // more than 4 lessons a week is a lot
  return { days, weeks: Math.floor(days / 7), finishBy, perWeek, lessonsLeft, done: total - lessonsLeft, tight, mocksFrom: buffer ? finishBy : null };
}

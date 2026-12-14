// Totals for the owner's admin dashboard (#/admin), computed from every account by tools/admin-stats.mjs.
// Only counts and averages leave this function: no emails, names or uids, so the dashboard holds no personal data.

import { LAST_LESSON, LEVELS } from "../app/js/data.js";

const DAY = 86_400_000;
const iso = (t) => new Date(t).toISOString().slice(0, 10);
const days = (now, n) => Array.from({ length: n }, (_, i) => iso(now - (n - 1 - i) * DAY));

/** Same rule as the site (store.js lessonStatus): both lesson tests at 70% pass; any step done = started. */
function lessonState(l) {
  const sc = l?.scores || {};
  if (sc.test != null && sc.ktest != null && Math.min(sc.test, sc.ktest) >= 70) return "passed";
  return Object.keys(l?.done || {}).length || Object.keys(sc).length ? "started" : null;
}

function testGroup(id) {
  if (/^jlpt-/.test(id)) return "Mock exams";
  if (/^cp\d/.test(id)) return "Checkpoints";
  if (/^kread-/.test(id)) return null; // speed reading: a reading speed, not a score
  if (/^kana-/.test(id)) return "Kana tests";
  return "Other";
}

/**
 * users: [{ created, lastSignIn, verified, providers: ["password" | "google.com"] }] (times in ms)
 * progress: [{ state, bytes }] (the parsed progress document of each account that has one)
 * remind: [{ push, email, subs, sentAt }] (sentAt in ms or null)
 */
export function summarize({ users = [], progress = [], remind = [], now = Date.now() }) {
  const last30 = days(now, 30);
  const signups = Object.fromEntries(last30.map((d) => [d, 0]));
  for (const u of users) if (u.created && iso(u.created) in signups) signups[iso(u.created)]++;

  const active = Object.fromEntries(last30.map((d) => [d, 0]));
  const today = iso(now);
  const since = (n) => iso(now - (n - 1) * DAY);
  let a1 = 0, a7 = 0, a30 = 0;
  const lessons = Array.from({ length: LAST_LESSON }, (_, i) => ({ n: i + 1, started: 0, passed: 0 }));
  const levels = { n5: 0, n4: 0, n3: 0, none: 0 };
  const streaks = { "0": 0, "1–2": 0, "3–6": 0, "7–29": 0, "30+": 0 };
  const tests = {};
  const items = {};
  let examDates = 0, maxBytes = 0, totalBytes = 0, srsItems = 0;

  for (const { state: s, bytes = 0 } of progress) {
    if (!s || typeof s !== "object") continue;
    totalBytes += bytes; maxBytes = Math.max(maxBytes, bytes);
    const act = Object.keys(s.activity || {}).filter((d) => (s.activity[d] || 0) > 0);
    for (const d of act) if (d in active) active[d]++;
    const lastDay = act.sort().at(-1) || "";
    if (lastDay >= today) a1++;
    if (lastDay >= since(7)) a7++;
    if (lastDay >= since(30)) a30++;

    for (const l of lessons) {
      const st = lessonState(s.lessons?.[l.n]);
      if (st) l.started++;
      if (st === "passed") l.passed++;
    }
    const lv = s.settings?.examLevel;
    levels[typeof lv === "string" && Object.hasOwn(LEVELS, lv) ? lv : "none"]++;
    if (s.settings?.examDate && s.settings.examDate >= today) examDates++;

    // the streak is alive if the last active day was today or yesterday (freezes aside)
    const st = s.streak || {};
    const alive = st.last && st.last >= since(2 + (st.freezes || 0)) ? st.count || 0 : 0;
    streaks[alive >= 30 ? "30+" : alive >= 7 ? "7–29" : alive >= 3 ? "3–6" : alive >= 1 ? "1–2" : "0"]++;

    for (const [id, t] of Object.entries(s.tests || {})) {
      const g = testGroup(id);
      if (!g || !t) continue;
      const r = (tests[id] ||= { id, group: g, learners: 0, passed: 0, bestSum: 0, attempts: 0 });
      r.learners++; r.passed += t.passed ? 1 : 0; r.bestSum += Number(t.best) || 0;
      r.attempts += Array.isArray(t.history) ? t.history.length : 1;
    }
    for (const [k, it] of Object.entries(s.srs || {})) {
      srsItems++;
      if (!it || !(it.ok || it.bad)) continue;
      const r = (items[k] ||= { key: k, learners: 0, ok: 0, bad: 0 });
      r.learners++; r.ok += it.ok || 0; r.bad += it.bad || 0;
    }
  }

  const hardest = Object.values(items)
    .filter((r) => r.learners >= 3 && r.ok + r.bad >= 5)
    .map((r) => ({ ...r, missRate: Math.round((r.bad / (r.ok + r.bad)) * 100) }))
    .sort((a, b) => b.missRate - a.missRate || b.bad - a.bad)
    .slice(0, 25);

  const weekAgo = now - 7 * DAY;
  return {
    generated: now,
    accounts: {
      total: users.length,
      verified: users.filter((u) => u.verified).length,
      google: users.filter((u) => u.providers?.includes("google.com")).length,
      email: users.filter((u) => u.providers?.includes("password")).length,
      new7: users.filter((u) => u.created >= weekAgo).length,
      signedIn7: users.filter((u) => u.lastSignIn >= weekAgo).length,
    },
    learners: { withProgress: progress.length, active1: a1, active7: a7, active30: a30, examDates, srsItems },
    signups: last30.map((d) => [d, signups[d]]),
    active: last30.map((d) => [d, active[d]]),
    lessons,
    levels,
    streaks: Object.entries(streaks),
    tests: Object.values(tests)
      .map(({ bestSum, ...r }) => ({ ...r, avgBest: r.learners ? Math.round(bestSum / r.learners) : 0 }))
      .sort((a, b) => a.group.localeCompare(b.group) || a.id.localeCompare(b.id, "en", { numeric: true })),
    hardest,
    reminders: {
      push: remind.filter((r) => r.push && Object.keys(r.subs || {}).length).length,
      email: remind.filter((r) => r.email).length,
      sent24h: remind.filter((r) => r.sentAt && r.sentAt >= now - DAY).length,
    },
    storage: { totalBytes, maxBytes, limitBytes: 900_000 },
  };
}

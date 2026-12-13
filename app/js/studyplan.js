// The study plan for the learner's JLPT goal: which lessons to do each week until the exam.
// Made once by the AI from the learner's real progress (or by a simple even pace when the AI is off),
// then kept until the goal changes (level, date, lessons studied before) or the learner asks for a new one.

import * as ai from "./ai.js";
import * as store from "./store.js";
import * as D from "./data.js";
import { makePlan, iso, parseIso } from "./plan.js";

const DAY = 86400000;
const midnight = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());

/** What the plan depends on: a plan made for another goal is out of date. */
export const goalKey = (s = store.settings()) => `${s.examLevel || ""}|${s.examDate || ""}|${s.known || 0}`;

/** The saved plan if it was made for the current goal, else null. */
export function current() {
  const p = store.get().plan;
  return p && p.key === goalKey() ? p : null;
}

/** Lessons the goal's level needs (N4 builds on N5, so it covers lessons 1–50). */
export const lastLesson = (level) => D.LEVELS[level === "n4" ? "n4" : "n5"].last;

/** Lessons still to do for the goal, in course order. */
export function lessonsLeft(level) {
  const out = [];
  for (let n = 1; n <= lastLesson(level); n++) if (!store.lessonDone(n)) out.push(n);
  return out;
}

/** The plain plan: the lessons left in course order, an even number each week. */
export function evenWeeks(left, perWeek) {
  const weeks = [];
  for (let i = 0; i < left.length; i += Math.max(1, perWeek)) weeks.push({ lessons: left.slice(i, i + Math.max(1, perWeek)), focus: "" });
  return weeks;
}

const clip = (s, n) => String(s ?? "").replace(/\s+/g, " ").trim().slice(0, n);

/**
 * Checks what the AI sent. Every lesson left must appear exactly once, in course order (the course builds on itself),
 * in no more weeks than there are before the exam. Returns the cleaned plan or null.
 */
export function validate(raw, left, maxWeeks) {
  if (!raw || typeof raw !== "object" || !Array.isArray(raw.weeks)) return null;
  const weeks = raw.weeks.map((w) => ({ lessons: Array.isArray(w?.lessons) ? w.lessons.map(Number) : null, focus: clip(w?.focus, 200) }));
  if (!weeks.length || weeks.length > Math.max(1, maxWeeks) || weeks.some((w) => !w.lessons)) return null;
  const flat = weeks.flatMap((w) => w.lessons);
  if (flat.length !== left.length || flat.some((n, i) => n !== left[i])) return null;
  while (weeks.length && !weeks[weeks.length - 1].lessons.length) weeks.pop();
  return {
    summary: clip(raw.summary, 600),
    weeks,
    mocks: clip(raw.mocks, 300),
    tips: (Array.isArray(raw.tips) ? raw.tips : []).map((t) => clip(t, 200)).filter(Boolean).slice(0, 4),
  };
}

const SCHEMA = {
  type: "OBJECT",
  properties: {
    summary: { type: "STRING" },
    weeks: { type: "ARRAY", items: { type: "OBJECT", properties: { lessons: { type: "ARRAY", items: { type: "INTEGER" } }, focus: { type: "STRING" } }, required: ["lessons", "focus"] } },
    mocks: { type: "STRING" },
    tips: { type: "ARRAY", items: { type: "STRING" } },
  },
  required: ["summary", "weeks", "mocks", "tips"],
};

const SYSTEM = `You plan study for a learner of Japanese using a website course that follows the Minna no Nihongo lesson order
(lessons 1–25 cover JLPT N5, lessons 26–50 cover N4). Each lesson has words, grammar, kanji, a lesson test and a kanji test,
and takes about 1–2 hours. There is a checkpoint test after every 5 lessons, and mock exams in the real JLPT format.
Make a week-by-week plan from the data you get.
Rules: put every lesson left into exactly one week, in the same order as given (the course builds on itself; never reorder or skip).
Use no more weeks than the study weeks given. Spread the load evenly, lighter if the learner has been inactive, and put
lessons with heavy grammar (for example the て-form, plain forms, conditionals, passive and causative) where there is room.
"focus" is one short sentence on what that week is about. "summary" is 2–3 friendly sentences: where the learner is,
what the pace means day to day, and whether it is realistic. "mocks" says how to use the weeks before the exam for mock exams
and reviews. "tips" are 2–4 short, practical tips based on the data (weak test scores, reviews due, inactivity).
Plain English, no Japanese script, no markdown.`;

async function facts(level, date, left, p) {
  const s = store.get();
  const all = await (level === "n4" ? D.allLessons() : D.lessons("n5"));
  const theme = Object.fromEntries(all.map((l) => [l.id, l.theme]));
  const scores = Object.entries(s.lessons).filter(([, l]) => l.scores?.test != null)
    .map(([n, l]) => `lesson ${n}: test ${l.scores.test}%, kanji ${l.scores.ktest ?? "–"}%`).slice(-12);
  const tests = Object.entries(s.tests).map(([k, t]) => `${k}: best ${t.best}%${t.passed ? " (passed)" : ""}`).slice(-12);
  const since = Date.now() - 14 * DAY;
  const activeDays = Object.keys(s.activity).filter((d) => +new Date(d) >= since).length;
  return [
    `Today: ${iso(new Date())}. Exam: JLPT ${level.toUpperCase()} on ${iso(date)} (${p.days} days away).`,
    `Study weeks before the mock-exam period: ${Math.max(1, Math.ceil(p.studyDays / 7))} (lessons should be finished by ${iso(p.finishBy)}).`,
    `Lessons needed for this level: 1–${lastLesson(level)}. Studied before joining the site: up to lesson ${s.settings.known || 0}.`,
    `Lessons done: ${lastLesson(level) - left.length}. Lessons left (${left.length}), in order:`,
    ...left.map((n) => `- ${n}: ${theme[n] || ""}`),
    `Reviews due now: ${store.dueKeys().length}. Days active in the last 14: ${activeDays}. Streak: ${store.streak()} days.`,
    scores.length ? `Recent lesson test scores: ${scores.join("; ")}.` : "No lesson tests taken on the site yet.",
    tests.length ? `Checkpoints and mock exams: ${tests.join("; ")}.` : "No checkpoints or mock exams taken yet.",
  ].join("\n");
}

/**
 * Makes the plan for the current goal and saves it. Uses the AI when it is available; if the AI is off or fails,
 * saves the even-pace plan instead and returns the AI error so the page can show it.
 */
export async function make() {
  const st = store.settings();
  const level = st.examLevel, date = parseIso(st.examDate);
  if (!level || !date) return { plan: null };
  const left = lessonsLeft(level);
  const p = makePlan(date, left.length, new Date(), lastLesson(level));
  if (p.past) return { plan: null };
  const maxWeeks = Math.max(1, Math.ceil(p.studyDays / 7));
  const base = { key: goalKey(st), made: Date.now(), start: iso(midnight(new Date())), level, date: st.examDate };
  let got = null, error = null;
  if (left.length && ai.available()) {
    try { got = validate(await ai.ask({ system: SYSTEM, turns: await facts(level, date, left, p), schema: SCHEMA, temperature: 0.3, maxTokens: 3000 }), left, maxWeeks); }
    catch (e) { error = e; }
  }
  const plan = got ? { ...base, source: "ai", ...got }
    : { ...base, source: "pace", summary: "", weeks: evenWeeks(left, p.perWeek), mocks: "", tips: [] };
  store.setPlan(plan);
  return { plan, error };
}

/** The week of the plan that holds today (0-based), and its first day. */
export function weekOf(plan, now = new Date()) {
  const start = parseIso(plan.start) || midnight(now);
  const i = Math.max(0, Math.floor((midnight(now) - start) / (7 * DAY)));
  return { i, from: (k) => new Date(start.getTime() + k * 7 * DAY) };
}

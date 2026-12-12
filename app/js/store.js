// Learner progress, saved in localStorage. One versioned JSON object.
import { today } from "./util.js";
import * as SRS from "./srs.js";

const KEY = "n5-progress";
const VERSION = 1;

export const DEFAULT_SETTINGS = {
  kana: true,        // show kana line under Japanese sentences
  romaji: true,      // show romaji on vocabulary cards
  rate: 0.9,         // speech rate
  theme: "auto",     // auto | light | dark
  batch: 20,         // reviews per session
};

function fresh() {
  return { v: VERSION, created: Date.now(), settings: { ...DEFAULT_SETTINGS }, lessons: {}, srs: {}, tests: {}, streak: { last: null, count: 0 }, activity: {} };
}

function migrate(d) {
  if (!d || typeof d !== "object" || typeof d.v !== "number") return fresh();
  const f = fresh();
  return { ...f, ...d, settings: { ...f.settings, ...(d.settings || {}) }, v: VERSION };
}

let state = fresh();
let saveError = null;
const listeners = new Set();

export function load() {
  try {
    const raw = localStorage.getItem(KEY);
    state = raw ? migrate(JSON.parse(raw)) : fresh();
  } catch {
    state = fresh();
    saveError = "Your saved progress could not be read, so a fresh start was made.";
  }
  return state;
}

export function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
    saveError = null;
  } catch {
    saveError = "Progress can't be saved in this browser (private mode or storage full). Export it from Settings to keep it.";
  }
  listeners.forEach((f) => f(state));
}

export const get = () => state;
export const settings = () => state.settings;
export const lastSaveError = () => saveError;
export const onChange = (f) => (listeners.add(f), () => listeners.delete(f));

export function setSetting(k, v) {
  state.settings[k] = v;
  save();
}

/* ---- lesson steps ---- */

export function lesson(n) {
  return (state.lessons[n] ||= { done: {}, scores: {} });
}

export function stepDone(n, key) {
  return !!state.lessons[n]?.done?.[key];
}

/** Record a step result. score is 0–100 or null for steps without a score. */
export function completeStep(n, key, score = null, passed = true) {
  const l = lesson(n);
  if (score !== null) l.scores[key] = Math.max(l.scores[key] ?? 0, score);
  if (passed) l.done[key] = true;
  activity(1);
  save();
}

export function lessonStatus(n) {
  const best = state.lessons[n]?.scores?.test ?? null;
  if (best === null) return Object.keys(state.lessons[n]?.done || {}).length ? "started" : "new";
  if (best >= 90) return "mastered";
  if (best >= 70) return "passed";
  return "started";
}

/* ---- tests (checkpoints, mock) ---- */

export function recordTest(id, result) {
  const t = (state.tests[id] ||= { best: 0, passed: false, history: [] });
  t.best = Math.max(t.best, result.score);
  t.passed ||= result.passed;
  t.history = [...t.history, { date: Date.now(), ...result }].slice(-10);
  activity(1);
  save();
}

export const testInfo = (id) => state.tests[id] || null;

/* ---- spaced repetition ---- */

export function learnItems(keys) {
  const now = Date.now();
  let added = 0;
  for (const k of keys) if (!state.srs[k]) { state.srs[k] = SRS.learn(now); added++; }
  if (added) save();
  return added;
}

export function review(key, correct) {
  const it = state.srs[key];
  if (!it) return;
  state.srs[key] = SRS.answer(it, correct, Date.now());
  activity(1);
  save();
}

export const dueKeys = () => SRS.dueKeys(state.srs, Date.now());

export function counts() {
  const c = { vocab: 0, kanji: 0, grammar: 0 };
  for (const k of Object.keys(state.srs)) c[{ v: "vocab", k: "kanji", g: "grammar" }[k[0]]]++;
  return c;
}

/* ---- streak ---- */

function activity(n) {
  const d = today();
  state.activity[d] = (state.activity[d] || 0) + n;
  if (state.streak.last !== d) {
    const y = new Date(); y.setDate(y.getDate() - 1);
    state.streak.count = state.streak.last === today(y) ? state.streak.count + 1 : 1;
    state.streak.last = d;
  }
}

export function streak() {
  const y = new Date(); y.setDate(y.getDate() - 1);
  const alive = state.streak.last === today() || state.streak.last === today(y);
  return alive ? state.streak.count : 0;
}

/* ---- export / import / reset ---- */

export function exportJSON() {
  return JSON.stringify({ app: "n5", exported: new Date().toISOString(), ...state }, null, 1);
}

export function importJSON(text) {
  const d = JSON.parse(text);
  if (!d || d.app !== "n5" || typeof d.v !== "number" || typeof d.lessons !== "object" || typeof d.srs !== "object") {
    throw new Error("This file isn't an n5 progress export.");
  }
  delete d.app; delete d.exported;
  state = migrate(d);
  save();
}

export function reset() {
  const s = state.settings;
  state = fresh();
  state.settings = s;
  save();
}

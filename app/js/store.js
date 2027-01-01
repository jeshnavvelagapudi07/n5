// Learner progress, saved in localStorage. One versioned JSON object.
import { today, hash } from "./util.js";
import { LAST_LESSON } from "./data.js";
import * as SRS from "./srs.js";

const GUEST_KEY = "n5-progress";
let KEY = GUEST_KEY; // per-user key once logged in: n5-progress:<uid>
const VERSION = 1;

export const DEFAULT_SETTINGS = {
  script: "kana",    // kana | both | kanji — how Japanese text is shown (kanji are taught in the kanji steps)
  goal: 50, league: null,
  tapWords: true,
  romaji: true,      // show romaji on vocabulary cards
  rate: 0.9,         // speech rate
  theme: "auto",     // auto | light | dark
  batch: 20,         // reviews per session
  sfx: true,         // sound effects in quizzes
  examDate: null,    // "yyyy-mm-dd": the JLPT date the study plan counts down to
  examLevel: null,   // "n5" | "n4" | "n3": which JLPT the learner is taking
  known: 0,          // "I already studied up to lesson n" before joining (those lessons count as done)
  motion: "auto",    // auto | reduce — animations
};

function fresh() {
  return { v: VERSION, created: Date.now(), settings: { ...DEFAULT_SETTINGS }, lessons: {}, custom: {}, passages: {}, coach: {}, diary: {}, xp: {}, xpDevices: {}, bestStreak: 0, reading: {}, srs: {}, tests: {}, drills: {}, talks: {}, streak: { last: null, count: 0 }, activity: {}, plan: null, mistakes: {}, seen: {} };
}

export function trimSeen(seen, limit = 20000) {
  const entries = Object.entries(seen || {});
  if (entries.length <= limit) return seen || {};
  return Object.fromEntries(entries.sort((a, b) => b[1] - a[1]).slice(0, limit));
}

export function markSeen(questions) {
  const now = Date.now();
  for (const q of questions) {
    if (!q.id) continue;
    state.seen[q.id] = now;
    if (q.ref?.vocabId) {
      state.seen["word:" + q.ref.vocabId] = now;
      state.seen[q.type + ":" + q.ref.vocabId] = now;
    }
  }
  state.seen = trimSeen(state.seen);
  save();
}

function migrate(d) {
  if (!d || typeof d !== "object" || typeof d.v !== "number") return fresh();
  const f = fresh();
  const settings = { ...f.settings, ...(d.settings || {}) };
  delete settings.kana; // replaced by "script"
  if (![20, 50, 100].includes(settings.goal)) settings.goal = 50;
  return { ...f, ...d, ...mergeXP(d), diary: trimDiary(d.diary), coach: d.coach || {}, custom: recent(d.custom,500), passages: recent(d.passages,10), bestStreak: Math.max(d.bestStreak || 0, d.streak?.count || 0), reading: d.reading || {}, seen: trimSeen(d.seen), settings, v: VERSION };
}

let state = fresh();
let saveError = null;
const listeners = new Set();

/** Load progress for a user (or the guest copy when uid is null). */
export function load(uid = null) {
  KEY = uid ? `${GUEST_KEY}:${uid}` : GUEST_KEY;
  try {
    const raw = localStorage.getItem(KEY);
    state = raw ? migrate(JSON.parse(raw)) : fresh();
  } catch {
    state = fresh();
    saveError = "Your saved progress could not be read, so a fresh start was made.";
  }
  return state;
}

/** milestone: a finished step, test, drill or talk, or a whole-state change: synced at once. Plain review answers are batched. */
export function save(milestone = false) {
  state.updated = Date.now();
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
    saveError = null;
  } catch {
    saveError = "Progress can't be saved in this browser (private mode or storage full). Export it from Settings to keep it.";
  }
  listeners.forEach((f) => f(state, milestone));
}

export const get = () => state;

/** Replace the whole state (after merging with the cloud copy) and save it. */
export function replace(next) {
  state = migrate(next);
  save(true);
}

/** Progress saved on this device before accounts existed (or before logging in), if any. */
export function takeGuest() {
  try {
    const raw = localStorage.getItem(GUEST_KEY);
    if (!raw) return null;
    const d = migrate(JSON.parse(raw));
    return Object.keys(d.lessons).length || Object.keys(d.srs).length || Object.keys(d.tests).length ? d : null;
  } catch { return null; }
}
export function dropGuest() { try { localStorage.removeItem(GUEST_KEY); } catch {} }
export function dropLocal(uid) { try { localStorage.removeItem(`${GUEST_KEY}:${uid}`); } catch {} }

/**
 * Combine two copies of progress (e.g. this device and the cloud) without losing anything:
 * steps done are united, best scores kept, each review item keeps the copy with more reviews.
 */
/** Merges two copies of the progress. newer: "a" or "b" when it is known which copy was saved last (settings come from it). */
export function merge(a, b, newerHint) {
  if (!a) return migrate(b);
  if (!b) return migrate(a);
  a = migrate(a); b = migrate(b);
  const newer = newerHint === "a" ? a : newerHint === "b" ? b : (b.updated || 0) > (a.updated || 0) ? b : a;
  const out = fresh();
  out.created = Math.min(a.created || Infinity, b.created || Infinity);
  out.updated = Math.max(a.updated || 0, b.updated || 0);
  out.settings = { ...newer.settings };
  // An unrelated offline save must not undo an explicit league opt-out.
  const consent = (a.settings.leagueChanged || 0) > (b.settings.leagueChanged || 0) ? a.settings : b.settings;
  if (consent.leagueChanged) {
    out.settings.league = consent.league;
    out.settings.leagueChanged = consent.leagueChanged;
  }
  out.diary = trimDiary({ ...a.diary, ...b.diary });
  out.coach = mergeCoach(a.coach,b.coach);
  out.custom = recent({ ...a.custom, ...b.custom },500);
  out.passages = recent({ ...a.passages, ...b.passages },10);
  out.seen = { ...a.seen };
  for (const [id, at] of Object.entries(b.seen)) out.seen[id] = Math.max(out.seen[id] || 0, at);
  out.seen = trimSeen(out.seen);
  for (const n of new Set([...Object.keys(a.lessons), ...Object.keys(b.lessons)])) {
    const x = a.lessons[n] || { done: {}, scores: {} }, y = b.lessons[n] || { done: {}, scores: {} };
    const scores = { ...x.scores };
    for (const [k, v] of Object.entries(y.scores || {})) scores[k] = Math.max(scores[k] ?? 0, v);
    out.lessons[n] = { done: { ...x.done, ...y.done }, scores };
    const self = (newer === b ? y.self ?? x.self : x.self ?? y.self);
    if (self) out.lessons[n].self = self;
  }
  for (const [id, result] of [...Object.entries(a.reading), ...Object.entries(b.reading)]) {
    if (!out.reading[id] || result.at > out.reading[id].at) out.reading[id] = result;
  }
  for (const k of new Set([...Object.keys(a.srs), ...Object.keys(b.srs)])) {
    const x = a.srs[k], y = b.srs[k];
    if (!x || !y) { out.srs[k] = x || y; continue; }
    if ((x.at ?? 0) !== (y.at ?? 0)) {
      out.srs[k] = (x.at ?? 0) > (y.at ?? 0) ? x : y;
      continue;
    }
    const nx = x.ok + x.bad, ny = y.ok + y.bad;
    out.srs[k] = nx > ny ? x : ny > nx ? y : (x.due ?? Infinity) >= (y.due ?? Infinity) ? x : y;
  }
  for (const k of new Set([...Object.keys(a.tests), ...Object.keys(b.tests)])) {
    const x = a.tests[k], y = b.tests[k];
    if (!x || !y) { out.tests[k] = x || y; continue; }
    const hist = [...x.history, ...y.history].filter((h, i, all) => all.findIndex((o) => o.date === h.date) === i).sort((p, q) => p.date - q.date).slice(-10);
    out.tests[k] = { best: Math.max(x.best, y.best), passed: x.passed || y.passed, history: hist };
  }
  for (const [k, v] of [...Object.entries(a.talks || {}), ...Object.entries(b.talks || {})]) out.talks[k] = Math.max(out.talks[k] || 0, v);
  for (const [k, v] of [...Object.entries(a.drills || {}), ...Object.entries(b.drills || {})]) out.drills[k] = Math.max(out.drills[k] ?? 0, v);
  const latest = (a.streak.last || "") > (b.streak.last || "") ? a : a.streak.last === b.streak.last
    ? (a.streak.count > b.streak.count ? a : b.streak.count > a.streak.count ? b : newer) : b;
  out.streak = { ...latest.streak };
  for (const key of Object.keys(out.srs)) if (key.startsWith("c:") && !out.custom[key.slice(2)]) delete out.srs[key];
  out.bestStreak = Math.max(a.bestStreak, b.bestStreak);
  Object.assign(out, mergeXP(a, b));
  reachGoal(out);
  for (const [d, n] of [...Object.entries(a.activity), ...Object.entries(b.activity)]) out.activity[d] = Math.max(out.activity[d] || 0, n);
  out.plan = (a.plan?.made || 0) >= (b.plan?.made || 0) ? a.plan || null : b.plan || null;
  for (const [k, v] of [...Object.entries(a.mistakes || {}), ...Object.entries(b.mistakes || {})]) if (!out.mistakes[k] || v.last > out.mistakes[k].last) out.mistakes[k] = v;
  // an entry cleared on one device (answered right twice) stays cleared only if it wasn't missed again since
  for (const src of [a, b]) for (const [k, t] of Object.entries(src.cleared || {})) if (out.mistakes[k] && out.mistakes[k].last <= t) delete out.mistakes[k];
  const cleared = { ...(a.cleared || {}), ...(b.cleared || {}) };
  if (Object.keys(cleared).length) out.cleared = cleared;
  return out;
}
export const settings = () => state.settings;
export const lastSaveError = () => saveError;
export const onChange = (f) => (listeners.add(f), () => listeners.delete(f));

export function setSetting(k, v) {
  state.settings[k] = v;
  if (k === "league") state.settings.leagueChanged = Date.now();
  if (k === "goal") reachGoal(state);
  save(k === "league");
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
  activity(1);
  if (passed && !l.done[key]) {
    l.done[key] = true;
    return addXP("step", 1, true);
  }
  save(true);
}

/** A lesson is passed when both its lesson test and its kanji test are passed (70%); mastered at 90%. */
export function lessonStatus(n) {
  const st = ownStatus(n);
  // Lessons the learner studied before joining count as done until they take the tests here.
  return (st === "new" || st === "started") && n <= (state.settings.known || 0) ? "skipped" : st;
}
function ownStatus(n) {
  const sc = state.lessons[n]?.scores || {};
  if (sc.test == null || sc.ktest == null) return Object.keys(state.lessons[n]?.done || {}).length ? "started" : "new";
  const best = Math.min(sc.test, sc.ktest);
  if (best >= 90) return "mastered";
  if (best >= 70) return "passed";
  return "started";
}
/** Passed, mastered or studied before joining. */
export const lessonDone = (n) => ["passed", "mastered", "skipped"].includes(lessonStatus(n));

/** "I already studied up to lesson n" (0 = none). */
export function setKnown(n) {
  state.settings.known = Math.max(0, Math.min(LAST_LESSON, Math.floor(Number(n)) || 0));
  save(true);
}

/** The study plan made for the current goal (kept until the goal changes or the learner asks for a new one). */
export function setPlan(plan) {
  state.plan = plan;
  save(true);
}

/* ---- tests (checkpoints, mock) ---- */

export function recordTest(id, result) {
  const t = (state.tests[id] ||= { best: 0, passed: false, history: [] });
  t.best = Math.max(t.best, result.score);
  t.passed ||= result.passed;
  t.history = [...t.history, { date: Date.now(), ...result }].slice(-10);
  activity(1);
  if (id.startsWith("jlpt-")) return addXP("mock", 1, true);
  save(true);
}

export const testInfo = (id) => state.tests[id] || null;

/** Best percentage per もんだい drill. */
export function recordDrill(kind, pc) {
  state.drills = { ...(state.drills || {}), [kind]: Math.max(state.drills?.[kind] ?? 0, pc) };
  activity(1);
  save(true);
}

/** Best stars (1–3) per conversation with Sora (key: "lesson-6", "topic-shop"). */
export function recordTalk(key, stars) {
  state.talks = { ...(state.talks || {}), [key]: Math.max(state.talks?.[key] ?? 0, stars) };
  activity(1);
  save(true);
}
export const talkStars = (key) => state.talks?.[key] ?? 0;

/* ---- mistake notebook ---- */

export const MAX_MISTAKES = 150;
const RIGHT_TO_CLEAR = 2;
/** The parts of a question the notebook keeps (enough to ask it again). Typed and audio/passage questions aren't kept. */
function snapshot(q) {
  const keep = ["label", "prompt", "sub", "choices", "answer", "why", "type", "section", "speak", "full", "lang"];
  const out = {};
  for (const k of keep) if (q[k] != null) out[k] = q[k];
  if (q.ref) out.ref = { lesson: q.ref.lesson ?? null, grammar: q.ref.grammar ?? null };
  // mock exam questions ask about an underlined word in a sentence: keep the sentence, word marked 【 】
  if (q.sentence && q.sentence !== q.prompt) {
    out.prompt = q.underline && q.sentence.includes(q.underline) ? q.sentence.replace(q.underline, `【${q.underline}】`) : q.sentence;
    if (q.underline && q.label == null) out.label = "About the word in 【 】:";
  }
  return out;
}
const noteId = (q) => q.id || `h:${hash(`${q.prompt}|${(q.choices || []).join("|")}`).toString(36)}`;
const keepable = (q) => q && Array.isArray(q.choices) && q.choices.length > 1 && typeof q.prompt === "string" && !q.input && !q.listening && !q.listenOnly && !q.passage && !q.audio;

/** Every answered question passes through here: misses go into the notebook; two right answers take one out. */
export function noteAnswer(q, right) {
  if (!keepable(q)) return;
  const id = noteId(q);
  const m = (state.mistakes ||= {});
  if (right) {
    if (!m[id]) return;
    if (++m[id].right >= RIGHT_TO_CLEAR) { delete m[id]; (state.cleared ||= {})[id] = Date.now(); trimCleared(); }
  } else {
    m[id] = { q: snapshot(q), wrong: (m[id]?.wrong || 0) + 1, right: 0, last: Date.now() };
    const ids = Object.keys(m);
    if (ids.length > MAX_MISTAKES) for (const k of ids.sort((x, y) => m[x].last - m[y].last).slice(0, ids.length - MAX_MISTAKES)) delete m[k];
  }
  save();
}
function trimCleared() {
  const c = state.cleared, ids = Object.keys(c);
  if (ids.length > 300) for (const k of ids.sort((x, y) => c[x] - c[y]).slice(0, ids.length - 300)) delete c[k];
}
/** Notebook entries, most recent first: [{ id, q, wrong, right, last }]. */
export const mistakes = () => Object.entries(state.mistakes || {}).map(([id, v]) => ({ id, ...v })).sort((a, b) => b.last - a.last);
export function dropMistake(id) {
  if (!state.mistakes?.[id]) return;
  delete state.mistakes[id];
  (state.cleared ||= {})[id] = Date.now();
  save();
}

/* ---- spaced repetition ---- */

export function storyUnlocked(story, done = lessonDone) {
  return done(story.after) || !!state.reading[story.id]?.done;
}

export function finishStory(id, score) {
  const first = !state.reading[id]?.done;
  state.reading[id] = { done: true, score, at: Date.now() };
  activity(1);
  if (first) return addXP("story", 1, true);
  save();
}

export function learnItems(keys) {
  const now = Date.now();
  let added = 0;
  for (const k of keys) if (!state.srs[k] || !SRS.queued(state.srs[k], now)) {
    state.srs[k] = SRS.learn(now, state.srs[k]);
    added++;
  }
  if (added) save();
  return added;
}

export function review(key, correct) {
  const it = state.srs[key];
  if (!it || !SRS.isDue(it, Date.now())) return;
  state.srs[key] = SRS.answer(it, correct, Date.now());
  activity(1);
  if (correct) return addXP("review");
  save();
}

export const dueKeys = () => SRS.dueKeys(state.srs, Date.now());

export function counts() {
  const c = { vocab: 0, kanji: 0, grammar: 0, kana: 0 };
  for (const k of Object.keys(state.srs)) c[{ v: "vocab", k: "kanji", g: "grammar", n: "kana" }[k[0]]]++;
  return c;
}

/* ---- streak ---- */

const daysSince = (iso) => {
  if (!iso) return Infinity;
  const [y, m, d] = iso.split("-").map(Number);
  const now = new Date();
  return Math.round((new Date(now.getFullYear(), now.getMonth(), now.getDate()) - new Date(y, m - 1, d)) / 86400000);
};
/** Streak freezes: one is earned every 7 days of streak (2 at most); each covers one missed day. */
export const MAX_FREEZES = 2;

function activity(n) {
  const d = today();
  state.activity[d] = (state.activity[d] || 0) + n;
}

const points = { mission: 10, review: 1, step: 10, story: 15, mock: 50, diary: 10 };

// Merge monotone counters separately per installation. A repeat sync cannot
// double credit a device, and two offline learners' sessions both count.
function mergeXP(a, b = {}) {
  const xp = {}, xpDevices = {};
  const days = [...new Set([...Object.keys(a.xp || {}), ...Object.keys(b.xp || {})])]
    .filter(d => /^\d{4}-\d\d-\d\d$/.test(d)).sort().slice(-400);
  for (const day of days) {
    const totals = xpDevices[day] = {};
    for (const src of [a, b]) {
      for (const [device, n] of Object.entries(src.xpDevices?.[day] || { legacy: src.xp?.[day] })) {
        if (Number.isSafeInteger(n) && n > 0) totals[device] = Math.max(totals[device] || 0, n);
      }
    }
    xp[day] = Object.values(totals).reduce((sum, v) => sum + v, 0);
  }
  return { xp, xpDevices };
}

let device;
function installation() {
  if (device) return device;
  try { device = localStorage.getItem("n5-xp-device"); } catch { /* private mode */ }
  if (!device) {
    device = Array.from(crypto.getRandomValues(new Uint8Array(6)), b => b.toString(16).padStart(2, "0")).join("");
    try { localStorage.setItem("n5-xp-device", device); } catch { /* session only */ }
  }
  return device;
}

export const dailyXP = () => state.xp[today()] || 0;
export function addXP(kind, n = 1, milestone = false) {
  if (!Object.hasOwn(points, kind) || !Number.isSafeInteger(n) || n < 1) return;
  const d = today(), id = installation(), gain = points[kind] * n;
  const totals = state.xpDevices[d] ||= {};
  totals[id] = (totals[id] || 0) + gain;
  state.xp[d] = (state.xp[d] || 0) + gain;
  if (Object.keys(state.xp).length > 400) Object.assign(state, mergeXP(state));
  reachGoal(state);
  save(milestone);
}

function reachGoal(data) {
  const d = today();
  if ((data.xp[d] || 0) < data.settings.goal) return;
  const s = data.streak;
  if (!s.last || s.last < d) {
    const missed = daysSince(s.last) - 1;
    if (missed === 0) s.count += 1;
    else if (missed > 0 && missed <= (s.freezes || 0) && s.count) { s.freezes -= missed; s.saved = { day: d, used: missed }; s.count += 1; }
    else { s.count = 1; s.freezes = 0; }
    data.bestStreak = Math.max(data.bestStreak, s.count);
    s.last = d;
    if (s.count % 7 === 0) s.freezes = Math.min(MAX_FREEZES, (s.freezes || 0) + 1);
  }
}

/** The streak in days; still alive while the freezes cover the days missed. */
export function streak() {
  const missed = daysSince(state.streak.last) - 1;
  return missed <= 0 || missed <= (state.streak.freezes || 0) ? state.streak.count : 0;
}
export const freezes = () => (streak() ? state.streak.freezes || 0 : 0);
/** Set on the day a freeze kept the streak going: { day, used }. */
export const freezeSaved = () => (state.streak.saved?.day === today() ? state.streak.saved.used : 0);

/* ---- export / import / reset ---- */

export function exportJSON() {
  return JSON.stringify({ app: "n5", exported: new Date().toISOString(), ...state }, null, 1);
}

export const MAX_IMPORT = 850_000;
export function importJSON(text) {
  if (text.length > MAX_IMPORT) throw new Error("This file is too large to import.");
  const d = JSON.parse(text);
  if (!d || d.app !== "n5" || typeof d.v !== "number" || typeof d.lessons !== "object" || typeof d.srs !== "object") {
    throw new Error("This file isn't an n5 progress export.");
  }
  delete d.app; delete d.exported;
  state = migrate(d);
  save(true);
}

export function reset() {
  const s = state.settings;
  state = fresh();
  state.settings = s;
  save(true);
}

function trimDiary(entries = {}) {
  return Object.fromEntries(Object.entries(entries || {}).filter(([, text]) => typeof text === "string")
    .sort(([a], [b]) => b.localeCompare(a)).slice(0, 200));
}

export function saveDiary(text) {
  const id = today() + "/" + Date.now() + "/" + hash(text);
  state.diary = trimDiary({ ...state.diary, [id]: text.slice(0, 400) });
  addXP("diary", 1, true);
}

function mergeCoach(a,b) {
  if (a.week !== b.week) return (a.week || "") > (b.week || "") ? a : b;
  if (!a.week) return {};
  const newer = (a.at || 0) > (b.at || 0) ? a : b;
  const checks = { ...a.checks };
  for (const [key, v] of Object.entries(b.checks || {})) {
    if (!checks[key] || checks[key].at < v.at) checks[key] = v;
  }
  return { ...newer, ai: newer.ai || a.ai || b.ai, checks };
}

export function updateCoach(week, changes) {
  const previous = state.coach.week === week ? state.coach : {};
  state.coach = { ...previous, week, at: Date.now(), ...changes };
  save();
}

// Bounded, newest first. Device pairs may have learned different personal words.
function recent(rows, cap) {
  return Object.fromEntries(Object.entries(rows || {}).sort(([a,x],[b,y]) => y.at-x.at || a.localeCompare(b)).slice(0,cap));
}

export function savePassage(text) {
  const excerpt = text.trim().slice(0,2000);
  if (!excerpt) return;
  state.passages[hash(excerpt)] = { text:excerpt, at:Date.now() };
  state.passages = recent(state.passages,10);
  save(true);
}

export function addCustom(word, reading, meaning) {
  if (![word,reading,meaning].every(x => typeof x === "string" && x.trim())) return null;
  const card = { word:word.trim().slice(0,50), reading:reading.trim().slice(0,60), meaning:meaning.trim().slice(0,100), at:Date.now() };
  const id = hash(card.word + "/" + card.reading).toString(36);
  if (!state.custom[id] && Object.keys(state.custom).length >= 500) return null;
  state.custom[id] = card;
  const key = "c:" + id;
  if (!learnItems([key])) save();
  return key;
}

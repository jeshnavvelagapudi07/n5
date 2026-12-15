// Saves each user's progress to Firestore (REST API): one document per user, users/{uid}.
// Saves are conditional: a save only lands if the document is still the version this device last saw
// (its updateTime), so two open devices can't overwrite each other's progress. A save that loses the race
// fails with a conflict; sync.js then pulls, merges and saves again. Each save also stamps the server time
// (`at`), which the security rules use to refuse more than one write every 10 seconds per learner.
import * as appcheck from "./appcheck.js";
import { FIREBASE } from "./config.js";
import * as auth from "./auth.js";
import { today, hash } from "./util.js";

const base = () => `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(FIREBASE.projectId)}/databases/(default)/documents`;
const docName = (uid) => `projects/${FIREBASE.projectId}/databases/(default)/documents/users/${uid}`;
const docUrl = (uid) => `${base()}/users/${encodeURIComponent(uid)}`;

/** An error from Firestore, with its status ("FAILED_PRECONDITION", "PERMISSION_DENIED", …). */
export class CloudError extends Error {
  constructor(message, status, http) { super(message); this.status = status; this.http = http; }
  /** Another device saved first (or the document was deleted): pull, merge and try again. */
  get conflict() { return ["FAILED_PRECONDITION", "ALREADY_EXISTS", "NOT_FOUND"].includes(this.status); }
}

async function call(url, { method = "GET", body, keepalive = false } = {}) {
  const t = await auth.token();
  const payload = body ? JSON.stringify(body) : undefined;
  // keepalive requests (sent as the tab closes) are limited to 64 KB; larger saves go as normal requests.
  const ka = keepalive && (payload?.length || 0) < 60_000;
  const ac = ka ? {} : await appcheck.headers(); // not while the page closes (keepalive): no time to fetch a token
  const res = await fetch(url, { method, keepalive: ka, headers: { authorization: `Bearer ${t}`, "content-type": "application/json", ...ac }, body: payload, signal: AbortSignal.timeout?.(20_000) });
  if (res.status === 404 && method === "GET") return null;
  if (!res.ok) {
    const d = await res.json().catch(() => ({}));
    const status = d.error?.status || (/FAILED_PRECONDITION|ALREADY_EXISTS|PERMISSION_DENIED|NOT_FOUND/.exec(d.error?.message || "") || [])[0] || "";
    throw new CloudError(d.error?.message || `Cloud save failed (${res.status})`, status, res.status);
  }
  return method === "DELETE" ? null : res.json();
}

/** The user's saved progress, the version it is at and when it was saved: { progress, updateTime, at } (null/0 if none yet). */
/** The admin dashboard's totals (admin/stats), or null when they haven't been made yet. Refused unless you are the admin. */
export async function adminStats() {
  const d = await call(`${base()}/admin/stats`);
  const s = d?.fields?.json?.stringValue;
  return s ? JSON.parse(s) : null;
}

/** Whether this account is the site's admin (admins/{uid} exists; each account can read only its own). */
export async function isAdmin(uid) {
  // batchGet answers "missing" instead of a 404, so most accounts don't see a failed request in the console.
  const r = await call(`${base()}:batchGet`, { method: "POST", body: { documents: [`projects/${FIREBASE.projectId}/databases/(default)/documents/admins/${uid}`] } });
  return !!r?.some?.((x) => x.found);
}

export async function pull(uid) {
  const d = await call(docUrl(uid));
  const s = d?.fields?.progress?.stringValue;
  const at = Date.parse(d?.fields?.at?.timestampValue || "") || 0; // when it was last saved, by the server's clock
  return { progress: s ? JSON.parse(s) : null, updateTime: d?.updateTime || null, at };
}

/**
 * Saves the progress if the cloud copy is still at `updateTime` (null: only if there is no document yet).
 * Returns the new updateTime. Throws CloudError (`.conflict` when another device saved first).
 * stamp=false leaves out the server-time stamp, for rules deployed before the stamp existed.
 */
export async function push(uid, state, keepalive = false, updateTime = null, stamp = true) {
  let json = JSON.stringify(state);
  // Reserve room for permanent learner progress when the history gets large.
  if (json.length > 800000 && state.seen) {
    const entries = Object.entries(state.seen).sort((a, b) => b[1] - a[1]);
    while (entries.length && json.length > 800000) {
      entries.length = Math.floor(entries.length * 0.8);
      json = JSON.stringify({ ...state, seen: Object.fromEntries(entries) });
    }
  }
  // Firestore documents are at most 1 MiB: refuse clearly instead of failing on the server.
  if (json.length >= 890_000) throw new CloudError("Your progress is too large to save to the cloud. It stays on this device.", "TOO_LARGE", 413);
  const write = {
    update: { name: docName(uid), fields: { progress: { stringValue: json }, updated: { integerValue: String(Date.now()) } } },
    updateMask: { fieldPaths: ["progress", "updated"] },
    currentDocument: updateTime ? { updateTime } : { exists: false },
  };
  if (stamp) write.updateTransforms = [{ fieldPath: "at", setToServerValue: "REQUEST_TIME" }];
  const r = await call(`${base()}:commit`, { method: "POST", body: { writes: [write] }, keepalive });
  if (state.settings?.league?.name === leagueName(uid)) postScore(uid, state).catch(() => {});
  return r?.writeResults?.[0]?.updateTime || r?.commitTime || null;
}

export const remove = (uid) => call(docUrl(uid), { method: "DELETE" });

/** A Firestore REST value for a plain JS value (booleans, integers, strings, objects). */
const value = (v) => (typeof v === "boolean" ? { booleanValue: v } : Number.isInteger(v) ? { integerValue: String(v) }
  : v && typeof v === "object" ? { mapValue: { fields: Object.fromEntries(Object.entries(v).map(([k, x]) => [k, value(x)])) } } : { stringValue: String(v ?? "") });

/**
 * Saves the reminder record remind/{uid} (see app/js/remind.js). device: { key, sub } adds this device's push
 * subscription (sub null removes it) without touching other devices'.
 */
export async function saveRemind(uid, rec, device = null) {
  const name = `projects/${FIREBASE.projectId}/databases/(default)/documents/remind/${uid}`;
  const fields = Object.fromEntries(Object.entries(rec).map(([k, v]) => [k, value(v)]));
  const paths = Object.keys(rec);
  if (device) {
    paths.push(`subs.${device.key}`);
    if (device.sub) fields.subs = { mapValue: { fields: { [device.key]: value(device.sub) } } };
  }
  await call(`${base()}:commit`, { method: "POST", body: { writes: [{ update: { name, fields }, updateMask: { fieldPaths: paths },
    updateTransforms: [{ fieldPath: "at", setToServerValue: "REQUEST_TIME" }] }] } });
}
export const removeRemind = (uid) => call(`${base()}/remind/${encodeURIComponent(uid)}`, { method: "DELETE" });

// The weekly board is independent of progress saves. Its only public fields
// are a generated alias and XP for Monday through Sunday, using local dates.
export function weekScore(xp, date = new Date()) {
  const monday = new Date(date);
  monday.setDate(date.getDate() - (date.getDay() + 6) % 7);
  const week = today(monday);
  let score = 0;
  for (let i = 0; i < 7; i++) {
    score += xp[today(monday)] || 0;
    monday.setDate(monday.getDate() + 1);
  }
  return { week, score: Math.min(14000, score) };
}

const playerURL = (week, uid) => base() + "/league/" + week + "/players/" + encodeURIComponent(uid);
export const leagueName = uid => "Learner-" + String(hash("league/" + uid) % 100000000).padStart(8, "0");
const posted = new Map();
let queue = Promise.resolve();
function enqueue(task) {
  queue = queue.catch(() => {}).then(task);
  return queue;
}

export function postScore(uid, state) {
  const { week, score } = weekScore(state.xp);
  const name = leagueName(uid), url = playerURL(week, uid);
  return enqueue(async () => {
    if (state.settings.league?.name !== name || posted.get(url) >= score) return;
    let previous = posted.get(url);
    if (previous == null) {
      const record = await call(url);
      if (record) previous = Number(record.fields.xp.integerValue);
    }
    if (previous == null || previous < score) {
      // A learner can join late, after several days of offline study.
      do {
        previous = Math.min(score, (previous || 0) + 2000);
        await call(url, { method: "PATCH", body: { fields: {
          name: { stringValue: name }, xp: { integerValue: String(previous) },
        } } });
      } while (previous < score);
    }
    posted.set(url, previous);
  });
}

export function leaveLeague(uid, league) {
  return enqueue(async () => {
    if (league?.name !== leagueName(uid) || !/^\d{4}-\d\d-\d\d$/.test(league.since)) return;
    const start = new Date(league.since + "T12:00:00");
    const end = new Date(weekScore({}).week + "T12:00:00");
    for (const day = start; day <= end; day.setDate(day.getDate() + 7)) {
      const url = playerURL(today(day), uid);
      await call(url, { method: "DELETE" });
      posted.delete(url);
    }
  });
}

export async function leaderboard(uid, state) {
  await postScore(uid, state);
  const { week } = weekScore(state.xp);
  const parent = base() + "/league/" + week;
  const from = [{ collectionId: "players" }], field = { fieldPath: "xp" };
  const rows = await call(parent + ":runQuery", { method: "POST", body: {
    structuredQuery: { from, orderBy: [{ field, direction: "DESCENDING" }], limit: 30 },
  } });
  const players = rows.filter(r => r.document).map(({ document: d }) => ({
    mine: d.name.endsWith("/" + uid), name: d.fields.name.stringValue, xp: Number(d.fields.xp.integerValue),
  }));
  const score = posted.get(playerURL(week, uid));
  let rank = 1 + players.filter(p => p.xp > score).length;
  if (rank > 30) {
    const counts = await call(parent + ":runAggregationQuery", { method: "POST", body: {
      structuredAggregationQuery: {
        structuredQuery: { from, where: { fieldFilter: { field, op: "GREATER_THAN", value: { integerValue: String(score) } } } },
        aggregations: [{ alias: "ahead", count: {} }],
      },
    } });
    rank = 1 + Number(counts.find(c => c.result).result.aggregateFields.ahead.integerValue);
  }
  return { players, rank, score, week };
}

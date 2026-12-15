// Keeps the logged-in user's progress in the cloud: pull + merge on login,
// push a few seconds after each change, and again when the page is hidden.
import * as store from "./store.js";
import * as cloud from "./cloud.js";

let uid = null, timer = null, retry = null, pushing = null, dirty = false;
let status = "idle"; // idle | saving | saved | offline | error
let lastError = "";
const listeners = new Set();
const set = (s, err = "") => { status = s; lastError = err; listeners.forEach((f) => f(status, lastError)); };

export const getStatus = () => ({ status, error: lastError });
export const onStatus = (f) => (listeners.add(f), () => listeners.delete(f));

/** Start syncing for a user: load their local copy, merge guest + cloud progress. */
/** askGuest: when logging in to an existing account, ask before adding this device's guest progress to it
 * (signing up adds it without asking: the new account is the learner's own). */
export async function begin(id, { askGuest = false, email = "" } = {}) {
  uid = id;
  version = pushedVersion = null; conflicts = 0;
  // When this browser last saved for this learner (other tabs and reloads count for the 10 s rule too).
  try { lastPush = Number(localStorage.getItem(`n5-lastpush:${uid}`)) || 0; } catch { lastPush = 0; }
  store.load(uid);
  const guest = store.takeGuest();
  if (guest && (!askGuest || confirm(`Add the progress made on this device without an account to ${email || "this account"}?`))) {
    store.replace(store.merge(store.get(), guest)); store.dropGuest();
  }
  pulled = false;
  dirty = true;
  try {
    set("saving");
    // Render after merging. A rate-limited upload can take another 10.5 seconds.
    await new Promise(resolve => flush(false, resolve).then(resolve, resolve));
  } catch {
    // flush() already set the status and scheduled a retry
  }
}

/** Has this session merged the cloud copy yet? Until it has, nothing may be pushed: a device that
 * couldn't read the cloud (offline, error, read quota used up) would otherwise overwrite newer
 * progress saved from another device with its own older copy. */
let pulled = false;
/** The cloud document's version as this device last saw it (from a pull or its own save); saves are made against it. */
let version = null, pushedVersion = null;
async function pullMerge() {
  const id = uid;
  const { progress, updateTime, at } = await cloud.pull(id);
  if (id !== uid) throw new Error("logged out");
  lastPush = Math.max(lastPush, Math.min(at, Date.now())); // another device's save counts for the 10 s rule too
  // Whose settings are newer is decided by the server's clock, not the devices' (CLK-01): if the cloud copy
  // changed since this device's own last save, another device saved after us.
  const newer = pushedVersion ? (updateTime && updateTime !== pushedVersion ? "b" : "a") : undefined;
  paused = true;
  const merged = store.merge(store.get(), progress, newer);
  try { store.replace(merged); } finally { paused = false; }
  version = updateTime;
  pulled = true;
  // Nothing new on this device: the cloud copy already has it all, so there is nothing to save.
  return !!progress && JSON.stringify(merged) === JSON.stringify(store.merge(progress, null));
}

let paused = false, lastPush = 0, failures = 0, conflicts = 0, stamp = true;
/** The security rules allow one save every 10 seconds per learner (AZ-02). */
export const MIN_GAP_MS = 10_500;
/** Wait before retrying a failed save: 30 s, 60 s, 2 min … up to 10 min, randomised so clients don't retry in waves. */
export const backoff = (n, rand = Math.random()) => Math.min(30_000 * 2 ** n, 600_000) * (0.5 + rand);
/** Everyday changes (each review answer, a learned word) are saved to the cloud at most once a minute;
 * milestones (finished step or test, import, reset) a few seconds after they happen. Hiding the tab,
 * logging out and "Save now" save at once. This keeps a learner to ~12 cloud writes a day (docs/audit/capacity.md). */
export const BATCH_MS = 60_000;
store.onChange((s, milestone) => {
  if (!uid || paused) return;
  dirty = true;
  schedule(milestone ? Math.max(2500, lastPush + MIN_GAP_MS - Date.now()) : Math.max(2500, lastPush + BATCH_MS - Date.now()));
});

let due = Infinity;
/** Save in `ms`, unless a save is already due sooner (a milestone must not be delayed by the batched change after it). */
function schedule(ms) {
  const at = Date.now() + ms;
  if (timer && at >= due) return;
  clearTimeout(timer);
  due = at;
  timer = setTimeout(() => { timer = null; due = Infinity; flush().catch(() => {}); }, ms);
}

/** Push now. Resolves when saved; on failure keeps retrying in the background. */
export async function flush(keepalive = false, onMerged = null) {
  if (!uid) return;
  clearTimeout(timer); timer = null; due = Infinity;
  if (pushing && !keepalive) return pushing;
  set("saving");
  let sent = null;
  const p = (async () => {
    if (!pulled && (await pullMerge())) { sent = store.get().updated; return; }
    onMerged?.();
    // The rules allow one save every 10 s: wait out the gap rather than be refused (a closing tab can't wait).
    const gap = lastPush + MIN_GAP_MS - Date.now();
    if (gap > 0 && !keepalive) await new Promise((r) => setTimeout(r, gap));
    sent = store.get().updated;
    lastPush = Date.now();
    try { localStorage.setItem(`n5-lastpush:${uid}`, String(lastPush)); } catch {}
    try { version = await cloud.push(uid, store.get(), keepalive, version, stamp); }
    catch (e) {
      // Rules from before the server-time stamp refuse it: save without it (and keep doing so this session).
      if (e.status !== "PERMISSION_DENIED" || !stamp) throw e;
      version = await cloud.push(uid, store.get(), keepalive, version, false);
      stamp = false;
    }
    pushedVersion = version;
  })().then(
    () => { if (store.get().updated === sent) dirty = false; set(dirty ? "saving" : "saved"); failures = 0; conflicts = 0; clearTimeout(retry); if (dirty) schedule(Math.max(500, lastPush + BATCH_MS - Date.now())); },
    (e) => {
      clearTimeout(retry);
      if (e instanceof cloud.CloudError && (e.conflict || e.status === "PERMISSION_DENIED") && conflicts < 3) {
        // Another device saved first (or saved less than 10 s ago, which the rules refuse before checking
        // the version): pull, merge and save again once the rules allow the next write.
        conflicts++; pulled = false; dirty = true; set("saving");
        retry = setTimeout(() => flush().catch(() => {}), MIN_GAP_MS);
        throw e;
      }
      set(navigator.onLine === false ? "offline" : "error", e.message);
      retry = setTimeout(() => flush().catch(() => {}), backoff(failures++));
      throw e;
    });
  pushing = p.finally(() => { pushing = null; });
  pushing.catch(() => {}); // callers handle the error through p
  return p;
}

/** Stop syncing (log out). Tries a final save; returns false if it couldn't. */
export async function end({ keepLocal = false } = {}) {
  if (!uid) return true;
  let ok = true;
  if (dirty || !pulled || pushing) { try { await flush(); } catch { ok = false; } }
  clearTimeout(timer); timer = null; due = Infinity; clearTimeout(retry);
  if (ok && !keepLocal) store.dropLocal(uid);
  uid = null;
  set("idle");
  return ok;
}

if (typeof window !== "undefined") {
  window.addEventListener("online", () => { if (uid && dirty) flush().catch(() => {}); });
  document.addEventListener("visibilitychange", () => { if (uid && document.visibilityState === "hidden" && dirty) flush(true).catch(() => {}); });
}

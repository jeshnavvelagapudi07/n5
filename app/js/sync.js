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
export async function begin(id) {
  uid = id;
  store.load(uid);
  const guest = store.takeGuest();
  if (guest) { store.replace(store.merge(store.get(), guest)); store.dropGuest(); }
  try {
    set("saving");
    const remote = await cloud.pull(uid);
    const merged = store.merge(store.get(), remote);
    paused = true;
    store.replace(merged);
    paused = false;
    dirty = true;
    await flush();
  } catch (e) {
    paused = false;
    set(navigator.onLine === false ? "offline" : "error", e.message);
    schedule(30_000);
  }
}

let paused = false;
store.onChange(() => { if (uid && !paused) { dirty = true; schedule(2500); } });

function schedule(ms) {
  clearTimeout(timer);
  timer = setTimeout(() => flush().catch(() => {}), ms);
}

/** Push now. Resolves when saved; on failure keeps retrying in the background. */
export async function flush(keepalive = false) {
  if (!uid) return;
  clearTimeout(timer);
  if (pushing && !keepalive) return pushing;
  set("saving");
  const sent = store.get().updated;
  const p = cloud.push(uid, store.get(), keepalive).then(
    () => { if (store.get().updated === sent) dirty = false; set(dirty ? "saving" : "saved"); clearTimeout(retry); if (dirty) schedule(500); },
    (e) => { set(navigator.onLine === false ? "offline" : "error", e.message); clearTimeout(retry); retry = setTimeout(() => flush().catch(() => {}), 30_000); throw e; });
  pushing = p.finally(() => { pushing = null; });
  return p;
}

/** Stop syncing (log out). Tries a final save; returns false if it couldn't. */
export async function end({ keepLocal = false } = {}) {
  if (!uid) return true;
  let ok = true;
  try { await flush(); } catch { ok = false; }
  clearTimeout(timer); clearTimeout(retry);
  if (ok && !keepLocal) store.dropLocal(uid);
  uid = null;
  set("idle");
  return ok;
}

if (typeof window !== "undefined") {
  window.addEventListener("online", () => { if (uid && dirty) flush().catch(() => {}); });
  document.addEventListener("visibilitychange", () => { if (uid && document.visibilityState === "hidden" && dirty) flush(true).catch(() => {}); });
}

// Admin mode: the admin account (marked in Firestore admins/{uid} by tools/admin-stats.mjs) sees only the
// admin pages: dashboard, content editor and account. The answer is kept on this device per account, so a
// reload opens the admin pages at once; it is checked again in the background on every visit.
// "Preview the site" lets the admin look at learner pages for this tab only (sessionStorage).
import * as cloud from "./cloud.js";

const KEY = "n5-admin", PREVIEW = "n5-admin-preview";
const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || null; } catch { return null; } };

/** true / false if known for this account on this device, undefined if never checked. */
export function cached(uid) {
  const r = read();
  return r && r.uid === uid ? !!r.on : undefined;
}

/** Asks Firestore and remembers the answer. A network error keeps what was known (false if nothing). */
export async function check(uid) {
  try {
    const on = await cloud.isAdmin(uid);
    localStorage.setItem(KEY, JSON.stringify({ uid, on }));
    return on;
  } catch (e) {
    if (e?.http === 403) { localStorage.setItem(KEY, JSON.stringify({ uid, on: false })); return false; }
    return cached(uid) ?? false;
  }
}

export function forget() { localStorage.removeItem(KEY); sessionStorage.removeItem(PREVIEW); }

export const previewing = () => sessionStorage.getItem(PREVIEW) === "1";
export function preview(on) { if (on) sessionStorage.setItem(PREVIEW, "1"); else sessionStorage.removeItem(PREVIEW); }

/** Pages the admin can open outside preview. */
export const adminPath = (path) => /^\/(admin|account|action|verify)(\/|$)/.test(path);

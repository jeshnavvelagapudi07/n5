// Saves each user's progress to Firestore (REST API): one document per user, users/{uid}.
import { FIREBASE } from "./config.js";
import * as auth from "./auth.js";

const docUrl = (uid) => `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(FIREBASE.projectId)}/databases/(default)/documents/users/${encodeURIComponent(uid)}`;

async function req(method, uid, body, keepalive = false) {
  const t = await auth.token();
  const url = method === "PATCH" ? `${docUrl(uid)}?updateMask.fieldPaths=progress&updateMask.fieldPaths=updated` : docUrl(uid);
  const res = await fetch(url, { method, keepalive, headers: { authorization: `Bearer ${t}`, "content-type": "application/json" }, body: body ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout?.(20_000) });
  if (res.status === 404 && method === "GET") return null;
  if (!res.ok) {
    const d = await res.json().catch(() => ({}));
    throw new Error(d.error?.message || `Cloud save failed (${res.status})`);
  }
  return method === "DELETE" ? null : res.json();
}

/** The user's saved progress object, or null if none yet. */
export async function pull(uid) {
  const d = await req("GET", uid);
  const s = d?.fields?.progress?.stringValue;
  return s ? JSON.parse(s) : null;
}

export async function push(uid, state, keepalive = false) {
  await req("PATCH", uid, { fields: { progress: { stringValue: JSON.stringify(state) }, updated: { integerValue: String(Date.now()) } } }, keepalive);
}

export const remove = (uid) => req("DELETE", uid);

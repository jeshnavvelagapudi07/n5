// Firebase App Check without the SDK: a reCAPTCHA v3 token is exchanged for an App Check token, which is sent
// with Firestore and AI requests (header X-Firebase-AppCheck). Lets Firebase refuse requests from other people's scripts.
// reCAPTCHA is loaded only when the first cloud or AI request needs it (guests who never log in or use AI don't load it).
// If it can't load (blocked, offline), requests go without a token: fine until the owner turns on enforcement.
import { FIREBASE, APP_CHECK } from "./config.js";

// The token is kept in this browser until 5 minutes before it expires, so a learner costs about one
// Fraud Defense check per token lifetime (set to 1 day in Firebase), not one per page load. Free: 10,000 checks a month.
const KEY = "n5-appcheck";
let cached = (() => { try { return JSON.parse(localStorage.getItem(KEY)) || null; } catch { return null; } })(); // { token, expires }
let failedAt = 0; // after a failure, wait 10 minutes before trying again (saves keep working without a token)
let pending = null;
let script = null;

// provider "enterprise": Google Cloud Fraud Defense (reCAPTCHA Enterprise) key; otherwise a classic reCAPTCHA v3 key.
const ENT = APP_CHECK.provider === "enterprise";
const enabled = () => !!(APP_CHECK.siteKey && APP_CHECK.appId && FIREBASE.apiKey);

function loadRecaptcha() {
  const ready = ENT ? globalThis.grecaptcha?.enterprise : globalThis.grecaptcha;
  if (ready?.execute) return Promise.resolve(ready);
  script ||= new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = `https://www.google.com/recaptcha/${ENT ? "enterprise.js" : "api.js"}?render=${encodeURIComponent(APP_CHECK.siteKey)}`;
    s.async = true;
    s.onload = () => { const g = ENT ? globalThis.grecaptcha.enterprise : globalThis.grecaptcha; g.ready(() => resolve(g)); };
    s.onerror = () => { script = null; reject(new Error("reCAPTCHA didn't load")); };
    document.head.append(s);
  });
  return script;
}

async function fetchToken() {
  const g = await loadRecaptcha();
  const rc = await g.execute(APP_CHECK.siteKey, { action: "appcheck" });
  const how = ENT ? ["exchangeRecaptchaEnterpriseToken", { recaptchaEnterpriseToken: rc }] : ["exchangeRecaptchaV3Token", { recaptchaV3Token: rc }];
  const url = `https://firebaseappcheck.googleapis.com/v1/projects/${FIREBASE.projectId}/apps/${APP_CHECK.appId}:${how[0]}?key=${FIREBASE.apiKey}`;
  const res = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(how[1]), signal: AbortSignal.timeout?.(15_000) });
  if (!res.ok) throw new Error(`App Check ${res.status}`);
  const d = await res.json();
  const ttl = parseFloat(d.ttl) || 3600;
  cached = { token: d.token, expires: Date.now() + ttl * 1000 };
  try { localStorage.setItem(KEY, JSON.stringify(cached)); } catch {}
  return d.token;
}

/** An App Check token, or null when App Check is off or unavailable. Refreshed 5 minutes before it expires. */
export async function token() {
  if (!enabled()) return null;
  if (cached && Date.now() < cached.expires - 5 * 60_000) return cached.token;
  if (Date.now() - failedAt < 10 * 60_000) return null;
  pending ||= fetchToken().catch(() => { failedAt = Date.now(); return null; }).finally(() => { pending = null; });
  return pending;
}

/** Headers to add to a Firebase request. */
export async function headers() {
  const t = await token();
  return t ? { "X-Firebase-AppCheck": t } : {};
}

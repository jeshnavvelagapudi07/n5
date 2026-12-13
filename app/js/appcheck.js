// Firebase App Check without the SDK: a reCAPTCHA v3 token is exchanged for an App Check token, which is sent
// with Firestore and AI requests (header X-Firebase-AppCheck). Lets Firebase refuse requests from other people's scripts.
// reCAPTCHA is loaded only when the first cloud or AI request needs it (guests who never log in or use AI don't load it).
// If it can't load (blocked, offline), requests go without a token: fine until the owner turns on enforcement.
import { FIREBASE, APP_CHECK } from "./config.js";

let cached = null; // { token, expires }
let failedAt = 0; // after a failure, wait 10 minutes before trying again (saves keep working without a token)
let pending = null;
let script = null;

const enabled = () => !!(APP_CHECK.siteKey && APP_CHECK.appId && FIREBASE.apiKey);

function loadRecaptcha() {
  if (globalThis.grecaptcha?.execute) return Promise.resolve(globalThis.grecaptcha);
  script ||= new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = `https://www.google.com/recaptcha/api.js?render=${encodeURIComponent(APP_CHECK.siteKey)}`;
    s.async = true;
    s.onload = () => globalThis.grecaptcha.ready(() => resolve(globalThis.grecaptcha));
    s.onerror = () => { script = null; reject(new Error("reCAPTCHA didn't load")); };
    document.head.append(s);
  });
  return script;
}

async function fetchToken() {
  const g = await loadRecaptcha();
  const recaptchaV3Token = await g.execute(APP_CHECK.siteKey, { action: "appcheck" });
  const url = `https://firebaseappcheck.googleapis.com/v1/projects/${FIREBASE.projectId}/apps/${APP_CHECK.appId}:exchangeRecaptchaV3Token?key=${FIREBASE.apiKey}`;
  const res = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ recaptchaV3Token }), signal: AbortSignal.timeout?.(15_000) });
  if (!res.ok) throw new Error(`App Check ${res.status}`);
  const d = await res.json();
  const ttl = parseFloat(d.ttl) || 3600;
  cached = { token: d.token, expires: Date.now() + ttl * 1000 };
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

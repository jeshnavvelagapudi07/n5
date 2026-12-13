// Email + password accounts through the Firebase Auth REST API (no SDK needed).
import { FIREBASE } from "./config.js";

const KEY = "n5-session";
const ID = "https://identitytoolkit.googleapis.com/v1/accounts:";
const TOKEN = "https://securetoken.googleapis.com/v1/token";

let session = read();
const listeners = new Set();

function read() {
  try { return JSON.parse(localStorage.getItem(KEY)) || null; } catch { return null; }
}
function write(s) {
  session = s;
  try { s ? localStorage.setItem(KEY, JSON.stringify(s)) : localStorage.removeItem(KEY); } catch {}
  listeners.forEach((f) => f(s));
}

export const user = () => session && { uid: session.uid, email: session.email, name: session.name };
export const onAuth = (f) => (listeners.add(f), () => listeners.delete(f));

const MESSAGES = {
  EMAIL_EXISTS: "An account with this email already exists. Log in instead.",
  // Same words for a wrong email and a wrong password, so the form never reveals who has an account.
  EMAIL_NOT_FOUND: "Email or password is wrong.",
  INVALID_PASSWORD: "Email or password is wrong.",
  INVALID_LOGIN_CREDENTIALS: "Email or password is wrong.",
  INVALID_EMAIL: "That email address doesn't look right.",
  MISSING_PASSWORD: "Enter a password.",
  WEAK_PASSWORD: "Use a password of at least 6 characters.",
  TOO_MANY_ATTEMPTS_TRY_LATER: "Too many attempts. Wait a few minutes and try again.",
  USER_DISABLED: "This account has been disabled.",
  TOKEN_EXPIRED: "Please log in again.",
  USER_NOT_FOUND: "This account no longer exists.",
  OPERATION_NOT_ALLOWED: "Email sign-in isn't turned on for this site yet (Firebase → Authentication → Email/Password).",
  API_KEY_INVALID: "The site's Firebase settings are wrong (API key).",
};

export class AuthError extends Error {}

async function call(url, body, form = false) {
  let res;
  try {
    res = await fetch(`${url}${url.includes("?") ? "&" : "?"}key=${encodeURIComponent(FIREBASE.apiKey)}`, {
      method: "POST",
      headers: { "content-type": form ? "application/x-www-form-urlencoded" : "application/json" },
      body: form ? new URLSearchParams(body) : JSON.stringify(body),
      signal: AbortSignal.timeout?.(15_000),
    });
  } catch {
    throw new AuthError("Can't reach the login server. Check your internet connection.");
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const code = String(data.error?.message || "").split(/[ :]/)[0];
    throw Object.assign(new AuthError(MESSAGES[code] || `Login failed (${code || res.status}).`), { code });
  }
  return data;
}

function start(d, name) {
  write({ uid: d.localId, email: d.email, name: name || d.displayName || "", idToken: d.idToken, refreshToken: d.refreshToken,
    expires: Date.now() + Number(d.expiresIn || 3600) * 1000 });
}

export async function signUp(email, password, name) {
  const d = await call(`${ID}signUp`, { email, password, returnSecureToken: true });
  start(d, name);
  if (name) call(`${ID}update`, { idToken: d.idToken, displayName: name, returnSecureToken: false }).catch(() => {});
  return user();
}

export async function logIn(email, password) {
  const d = await call(`${ID}signInWithPassword`, { email, password, returnSecureToken: true });
  start(d);
  return user();
}

export function sendReset(email) {
  return call(`${ID}sendOobCode`, { requestType: "PASSWORD_RESET", email });
}

export function logOut() {
  write(null);
}

/** A valid ID token, refreshed when it's about to expire. */
export async function token() {
  if (!session) throw new AuthError("Not logged in.");
  if (Date.now() < session.expires - 60_000) return session.idToken;
  try {
    const d = await call(TOKEN, { grant_type: "refresh_token", refresh_token: session.refreshToken }, true);
    write({ ...session, idToken: d.id_token, refreshToken: d.refresh_token, expires: Date.now() + Number(d.expires_in) * 1000 });
    return session.idToken;
  } catch (e) {
    if (e.code && e.code !== "TOO_MANY_ATTEMPTS_TRY_LATER") logOut(); // refresh token revoked/expired
    throw e;
  }
}

export async function deleteAccount() {
  await call(`${ID}delete`, { idToken: await token() });
  logOut();
}

// Email + password accounts through the Firebase Auth REST API (no SDK needed).
import { FIREBASE, GOOGLE_CLIENT_ID } from "./config.js";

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
  WEAK_PASSWORD: "Use a password of at least 8 characters.",
  PASSWORD_DOES_NOT_MEET_REQUIREMENTS: "Use a password of at least 8 characters.",
  TOO_MANY_ATTEMPTS_TRY_LATER: "Too many attempts. Wait a few minutes and try again.",
  USER_DISABLED: "This account has been disabled.",
  TOKEN_EXPIRED: "Please log in again.",
  USER_NOT_FOUND: "This account no longer exists.",
  OPERATION_NOT_ALLOWED: "Email sign-in isn't turned on for this site yet (Firebase → Authentication → Email/Password).",
  API_KEY_INVALID: "The site's Firebase settings are wrong (API key).",
  CREDENTIAL_TOO_OLD_LOGIN_AGAIN: "For your safety, log out and log in again, then try once more.",
  INVALID_OOB_CODE: "This link is out of date or was already used. Ask for a new one.",
  EXPIRED_OOB_CODE: "This link has expired. Ask for a new one.",
  INVALID_IDP_RESPONSE: "Google sign-in didn't work. Try again.",
  FEDERATED_USER_ID_ALREADY_LINKED: "That Google account is already used by another Nihongo Michi account.",
  QUOTA_EXCEEDED: "Too many emails were sent today. Try again tomorrow.",
  EMAIL_CHANGE_NEEDS_VERIFICATION: "Confirm your email address first, then change it.",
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

function start(d, name, extra = {}) {
  const keep = session?.uid === d.localId && session.verify ? { verify: true } : {};
  write({ uid: d.localId, email: d.email, name: name || d.displayName || "", idToken: d.idToken, refreshToken: d.refreshToken,
    expires: Date.now() + Number(d.expiresIn || 3600) * 1000, ...keep, ...extra });
}

/* ---- New email accounts confirm their address before they can go on (accounts made before this date are left alone) ---- */
const VERIFY_SINCE = Date.UTC(2026, 11, 13);
/** True while this email account still has to confirm its address. */
export const needsVerify = () => !!session?.verify;
export function markVerified() { if (session?.verify) { const rest = { ...session }; delete rest.verify; write(rest); } }
/** After a password log-in: a new account that hasn't confirmed its address yet goes to the confirm page. */
export async function checkVerified() {
  const info = await lookup().catch(() => null);
  if (info && !info.emailVerified && info.createdAt >= VERIFY_SINCE && session) write({ ...session, verify: true });
  return info;
}

export async function signUp(email, password, name) {
  const d = await call(`${ID}signUp`, { email, password, returnSecureToken: true });
  start(d, name, { verify: true });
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

/* ---- email links (Firebase emails come back to this site: see docs/accounts.md, "Email action link") ---- */

/** Sends "confirm your email address". */
export async function sendVerify() {
  return call(`${ID}sendOobCode`, { requestType: "VERIFY_EMAIL", idToken: await token() });
}

/** What the server knows about this account: { emailVerified, providers: ["password", "google.com"] }. */
export async function lookup() {
  const d = await call(`${ID}lookup`, { idToken: await token() });
  const u = d.users?.[0] || {};
  return { emailVerified: !!u.emailVerified, createdAt: Number(u.createdAt || 0), providers: (u.providerUserInfo || []).map((p) => p.providerId) };
}

/** For a reset link: the email it is for (also checks the link is still valid). */
export async function checkResetCode(oobCode) {
  return (await call(`${ID}resetPassword`, { oobCode })).email;
}
export const confirmReset = (oobCode, newPassword) => call(`${ID}resetPassword`, { oobCode, newPassword });
/** For verify-email and change-email links. */
export const applyCode = (oobCode) => call(`${ID}update`, { oobCode });

/* ---- account changes ---- */

export async function setName(name) {
  await call(`${ID}update`, { idToken: await token(), displayName: name, returnSecureToken: false });
  write({ ...session, name });
}
/** A new email is changed only after the learner clicks the link sent to it. */
export async function changeEmail(newEmail) {
  return call(`${ID}sendOobCode`, { requestType: "VERIFY_AND_CHANGE_EMAIL", idToken: await token(), newEmail });
}
export async function changePassword(password) {
  const d = await call(`${ID}update`, { idToken: await token(), password, returnSecureToken: true });
  start({ ...d, localId: session.uid, email: session.email }, session.name);
}

/* ---- Continue with Google: Google's sign-in page sends back an ID token, Firebase turns it into a session ---- */

const GOOGLE_KEY = "n5-google";
export const googleEnabled = () => !!GOOGLE_CLIENT_ID;
const here = () => `${location.origin}${location.pathname}`;
const rand = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, "0")).join("");

/** Goes to Google's sign-in page. mode: "login" (sign in or sign up) or "link" (add Google to this account). */
export function googleStart(mode = "login") {
  const state = rand(), nonce = rand();
  sessionStorage.setItem(GOOGLE_KEY, JSON.stringify({ state, nonce, mode }));
  const q = new URLSearchParams({ client_id: GOOGLE_CLIENT_ID, redirect_uri: here(), response_type: "id_token", scope: "openid email profile", nonce, state, prompt: "select_account" });
  location.assign(`https://accounts.google.com/o/oauth2/v2/auth?${q}`);
}

/** On the way back from Google: { idToken, mode } if this page load is Google's answer (the address is cleaned), else null. */
export function googleReturn() {
  if (!/[#&]id_token=|[#&]error=/.test(location.hash)) return null;
  const q = new URLSearchParams(location.hash.slice(1));
  const saved = JSON.parse(sessionStorage.getItem(GOOGLE_KEY) || "null");
  sessionStorage.removeItem(GOOGLE_KEY);
  history.replaceState(null, "", `${location.pathname}${location.search}#/`);
  if (q.get("error")) return { error: q.get("error") === "access_denied" ? "Google sign-in was cancelled." : "Google sign-in didn't work. Try again." };
  const idToken = q.get("id_token");
  // The answer must be the one this tab asked for (state), for this sign-in (nonce inside the token).
  let nonce = null;
  try { nonce = JSON.parse(atob(idToken.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))).nonce; } catch {}
  if (!saved || q.get("state") !== saved.state || nonce !== saved.nonce) return { error: "Google sign-in didn't work (the answer didn't match). Try again." };
  return { idToken, mode: saved.mode };
}

/** Signs in (or up) with a Google ID token, or adds Google to the logged-in account (mode "link"). */
export async function googleSignIn(idToken, mode = "login") {
  const body = { postBody: `id_token=${encodeURIComponent(idToken)}&providerId=google.com`, requestUri: here(), returnSecureToken: true, returnIdpCredential: true };
  if (mode === "link") body.idToken = await token();
  const d = await call(`${ID}signInWithIdp`, body);
  // An account with this email exists with a password and Google can't be added to it automatically:
  // the learner logs in with the password first, then adds Google on the Account page (never auto-linked).
  if (d.needConfirmation || d.errorMessage) {
    throw new AuthError(d.errorMessage && MESSAGES[d.errorMessage] ? MESSAGES[d.errorMessage]
      : "You already have an account with this email. Log in with your email and password, then add Google on your Account page.");
  }
  if (mode === "link") { start({ ...d, localId: session.uid, email: session.email }, session.name); return user(); }
  start(d, d.displayName || d.fullName || "");
  return { ...user(), isNew: !!d.isNewUser };
}

export async function deleteAccount() {
  await call(`${ID}delete`, { idToken: await token() });
  logOut();
}

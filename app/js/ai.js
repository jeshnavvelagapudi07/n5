// AI help (explanations, practice chat), free and with no server of our own.
// Two ways to reach Gemini:
//  1. "site": the site's own Firebase project, through Firebase AI Logic (Gemini Developer API,
//     no-cost Spark plan). Switched on once in the Firebase console, see docs/ai.md. The Gemini key
//     stays inside Firebase; the browser only sends the public Firebase web key.
//  2. "own": a learner's own free Gemini API key, typed in Settings and kept only in this browser.
// Both use Google's free tier, so answers stop when the day's free limit is used up. Every caller
// must cope with that: catch AIError and show err.message (they are written for learners).
import * as appcheck from "./appcheck.js";
import { FIREBASE } from "./config.js";

// Flash-Lite first: its free daily limit is much larger than Flash's.
export const MODELS = ["gemini-3.5-flash-lite", "gemini-3.5-flash"];
const SITE_URL = (m) => `https://firebasevertexai.googleapis.com/v1beta/projects/${FIREBASE.projectId}/models/${m}:generateContent`;
const OWN_URL = (m) => `https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent`;
const KEY = "n5-ai-key", USE = "n5-ai-use", OFF = "n5-ai-site-off", CACHE = "n5-ai-cache";
/** Requests a day from one browser on the site's shared free quota, so one learner can't use it all. */
export const DAILY = 60;
const CACHE_MAX = 150;

export class AIError extends Error {
  constructor(kind, message) { super(message); this.kind = kind; }
}
const MSG = {
  off: "AI help isn't switched on for this site yet. You can add your own free Gemini key in Settings to use it now.",
  quota: "The free AI has reached today's limit. It comes back tomorrow, or add your own free Gemini key in Settings.",
  limit: `You've used today's ${DAILY} free AI answers on this device. They come back tomorrow, or add your own free Gemini key in Settings.`,
  key: "Your Gemini key was refused. Check it in Settings.",
  net: "Couldn't reach the AI. Check your internet connection and try again.",
  blocked: "The AI couldn't answer that one. Try asking in a different way.",
  empty: "The AI gave an empty answer. Try again.",
};
const fail = (kind) => new AIError(kind, MSG[kind]);

const ls = {
  get: (k, d = null) => { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set: (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch {} },
};
const today = () => new Date().toISOString().slice(0, 10);

export const ownKey = () => ls.get(KEY, "") || "";
export function setOwnKey(k) { ls.set(KEY, String(k || "").trim() || null); ls.set(OFF, null); }
/** On logout: remove this person's own Gemini key and cached answers, so the next person in this browser can't use them.
 * The daily count stays: it limits the browser, not the person. */
export function forget() { ls.set(KEY, null); ls.set(CACHE, null); }
export function usedToday() { const u = ls.get(USE); return u?.day === today() ? u.n : 0; }
function count() { ls.set(USE, { day: today(), n: usedToday() + 1 }); }

const siteConfigured = () => !!(FIREBASE.apiKey && FIREBASE.projectId);
// When the site's AI answers "not switched on", don't ask again for an hour.
const siteOff = () => (ls.get(OFF) || 0) > Date.now();

/** Can AI help be offered at all? (Shows buttons; a request can still fail with AIError.) */
export const available = () => !!globalThis.__N5_AI__ || !!ownKey() || siteConfigured();

export function status() {
  return { own: !!ownKey(), site: siteConfigured(), siteOff: siteOff(), used: usedToday(), limit: DAILY };
}

/** Cache answers that don't change (explanations), so a second look costs nothing. */
function cached(key) { return key ? ls.get(CACHE, {})[key] : undefined; }
function remember(key, value) {
  if (!key) return;
  const c = ls.get(CACHE, {});
  c[key] = value;
  const keys = Object.keys(c);
  for (const k of keys.slice(0, Math.max(0, keys.length - CACHE_MAX))) delete c[k];
  ls.set(CACHE, c);
}

/**
 * Ask Gemini.
 * @param {object} o
 * @param {string} o.system   instructions for the model
 * @param {Array<{role:"user"|"model", text:string}>|string} o.turns  the conversation, or one question
 * @param {object} [o.schema] a JSON response schema: the answer is then parsed JSON
 * @param {string} [o.cacheKey] keep the answer in this browser under this key
 * @param {string} [o.thinking] how much the model thinks first: "minimal" | "low" (better Japanese, a little slower)
 * @returns {Promise<string|object>}
 */
export async function ask({ system, turns, schema = null, cacheKey = null, temperature = 0.4, maxTokens = 1500, thinking = "low" }) {
  const hit = cached(cacheKey);
  if (hit !== undefined) return hit;
  const conv = typeof turns === "string" ? [{ role: "user", text: turns }] : turns;
  let out;
  if (globalThis.__N5_AI__) {
    // Tests: a fake model. It can throw { kind: "quota" } etc. to act out a failure.
    try { out = await globalThis.__N5_AI__({ system, turns: conv, schema }); }
    catch (e) { throw MSG[e?.kind] ? fail(e.kind) : e; }
  }
  else {
    const body = {
      systemInstruction: { parts: [{ text: system }] },
      contents: conv.map((t) => ({ role: t.role, parts: [{ text: t.text }] })),
      generationConfig: { temperature, maxOutputTokens: maxTokens, thinkingConfig: { thinkingLevel: thinking },
        ...(schema ? { responseMimeType: "application/json", responseSchema: schema } : {}) },
    };
    out = await send(body);
    if (schema) { try { out = JSON.parse(out); } catch { throw fail("empty"); } }
  }
  remember(cacheKey, out);
  return out;
}

async function send(body) {
  const routes = [];
  if (ownKey()) routes.push("own");
  if (siteConfigured() && !siteOff()) routes.push("site");
  if (!routes.length) throw fail("off");
  let last = null;
  for (const route of routes) {
    if (route === "site" && usedToday() >= DAILY) { last = fail("limit"); continue; }
    try {
      const text = await viaModels(route, body);
      if (route === "site") count();
      return text;
    } catch (e) {
      if (!(e instanceof AIError)) throw e;
      last = e;
      // Fall through to the next route only when this one can't serve anyone right now.
      if (!["quota", "off", "key"].includes(e.kind)) throw e;
    }
  }
  throw last;
}

async function viaModels(route, body) {
  let last = null;
  for (const m of MODELS) {
    try { return await post(route, m, body); } catch (e) {
      last = e;
      if (!(e instanceof AIError) || e.kind !== "quota") throw e; // another model only helps with quota
    }
  }
  throw last;
}

async function post(route, model, body) {
  const headers = { "content-type": "application/json", "x-goog-api-key": route === "own" ? ownKey() : FIREBASE.apiKey, ...(route === "own" ? {} : await appcheck.headers()) };
  let res;
  try { res = await fetch(route === "own" ? OWN_URL(model) : SITE_URL(model), { method: "POST", headers, body: JSON.stringify(body), signal: AbortSignal.timeout?.(60_000) }); }
  catch { throw fail("net"); }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const reason = JSON.stringify(data.error || {});
    if (res.status === 429) throw fail("quota");
    if (route === "own" && (res.status === 400 || res.status === 403) && /API_KEY|api key/i.test(reason)) throw fail("key");
    // 401: App Check is enforced for AI Logic (the site doesn't use App Check). 403/404: AI Logic is off.
    if (route === "site" && (res.status === 401 || res.status === 403 || res.status === 404)) { ls.set(OFF, Date.now() + 600e3); throw fail("off"); }
    if (res.status >= 500) throw fail("net");
    throw fail("blocked");
  }
  const cand = data.candidates?.[0];
  if (!cand) throw fail(data.promptFeedback?.blockReason ? "blocked" : "empty");
  const text = (cand.content?.parts || []).filter((p) => !p.thought && p.text).map((p) => p.text).join("").trim();
  if (!text) throw fail(cand.finishReason === "SAFETY" ? "blocked" : "empty");
  return text;
}

// Streak reminders: the learner chooses a time and how to be reminded (notifications on this device, email).
// The app keeps a small record in the cloud (remind/{uid}) that the hourly sender reads (tools/reminders.mjs):
// the reminder hour, time zone, last study day, streak, exam date, and this device's push subscription.
import * as store from "./store.js";
import * as auth from "./auth.js";
import * as cloud from "./cloud.js";
import { VAPID_PUBLIC_KEY, accountsEnabled } from "./config.js";

export const DEFAULT = { push: false, email: false, time: "19:00" };
export const prefs = () => ({ ...DEFAULT, ...(store.settings().remind || {}) });

export const pushSupported = () => typeof window !== "undefined" && "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
export const pushReady = () => !!VAPID_PUBLIC_KEY && pushSupported();
export const tz = () => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC"; } catch { return "UTC"; } };

/** The reminder hour in UTC for a local "HH:MM" today. */
export function utcHour(time, now = new Date()) {
  const [hh, mm] = String(time).split(":").map(Number);
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate(), hh || 0, mm || 0);
  return d.getUTCHours();
}

/** What the sender needs to know (changes to any of it are saved). */
function record() {
  const p = prefs(), st = store.get(), s = store.settings();
  return { push: !!p.push, email: !!p.email, utcHour: utcHour(p.time), tz: tz(), lastDay: st.streak?.last || "", streak: store.streak(),
    freezes: store.freezes(), exam: s.examDate || "", level: s.examLevel || "" };
}

const KEY = () => `n5-remind:${auth.user()?.uid}`;
const deviceKey = () => {
  let k = localStorage.getItem("n5-push-device");
  if (!k) { k = `d${Array.from(crypto.getRandomValues(new Uint8Array(6)), (b) => b.toString(16).padStart(2, "0")).join("")}`; localStorage.setItem("n5-push-device", k); }
  return k;
};

let timer = null, last = 0;
/** Saves the record if it changed since this browser last saved it (and reminders are or were on). */
export function publish(extra = null, force = false) {
  const u = auth.user();
  if (!accountsEnabled() || !u) return Promise.resolve(false);
  const rec = record();
  const sig = JSON.stringify(rec);
  const before = localStorage.getItem(KEY());
  const wasOn = before && /"(push|email)":true/.test(before);
  if (!force && !extra && (sig === before || (!rec.push && !rec.email && !wasOn))) return Promise.resolve(false);
  return new Promise((resolve, reject) => {
    clearTimeout(timer);
    // The rules allow one save every 10 s.
    timer = setTimeout(async () => {
      try {
        last = Date.now();
        await cloud.saveRemind(u.uid, rec, extra);
        localStorage.setItem(KEY(), sig);
        resolve(true);
      } catch (e) { reject(e); }
    }, Math.max(300, last + 10_500 - Date.now()));
  });
}

/** Turns notifications on for this device: asks the browser, subscribes, saves the subscription. */
export async function enablePush() {
  if (!pushReady()) throw new Error("Notifications aren't available in this browser.");
  const perm = await Notification.requestPermission();
  if (perm !== "granted") throw new Error("Notifications are blocked. Allow them for this site in the browser's settings, then try again.");
  const reg = await navigator.serviceWorker.ready;
  const key = Uint8Array.from(atob(VAPID_PUBLIC_KEY.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
  const sub = (await reg.pushManager.getSubscription()) || (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key }));
  const j = sub.toJSON();
  store.setSetting("remind", { ...prefs(), push: true });
  await publish({ key: deviceKey(), sub: { endpoint: j.endpoint, keys: { p256dh: j.keys.p256dh, auth: j.keys.auth } } }, true);
}

/** Turns notifications off for this device (other devices keep theirs). */
export async function disablePush() {
  try { const reg = await navigator.serviceWorker?.getRegistration(); const sub = await reg?.pushManager?.getSubscription(); await sub?.unsubscribe(); } catch {}
  store.setSetting("remind", { ...prefs(), push: false });
  await publish({ key: deviceKey(), sub: null }, true);
}

export async function setEmail(on) {
  store.setSetting("remind", { ...prefs(), email: !!on });
  await publish(null, true);
}

export async function setTime(time) {
  store.setSetting("remind", { ...prefs(), time });
  await publish(null, true);
}

/** Keeps the record up to date as the learner studies (the last study day and streak change once a day). */
export function watch() {
  store.onChange(() => { publish().catch(() => {}); });
}

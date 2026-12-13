// Sends streak reminders (web push and email). Run every hour by .github/workflows/reminders.yml.
// Reads only the learners whose chosen reminder hour is now (Firestore remind/{uid} where utcHour == this hour),
// so each learner costs about one read a day.
// Secrets (GitHub Actions → Settings → Secrets): FIREBASE_SERVICE_ACCOUNT (JSON), VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY,
// VAPID_SUBJECT (mailto:…), BREVO_API_KEY, REMINDER_FROM (verified sender email). SITE_URL is optional.
// Needs: npm install --no-save firebase-admin web-push (the workflow does this)
import { decide, localDate } from "./reminders-logic.mjs";

const env = process.env;
const emulator = !!env.FIRESTORE_EMULATOR_HOST; // tests: tools/reminders.test.mjs
if (!env.FIREBASE_SERVICE_ACCOUNT && !emulator) { console.log("FIREBASE_SERVICE_ACCOUNT not set: nothing to do."); process.exit(0); }
const SITE = env.SITE_URL || "https://jeshnavvelagapudi07.github.io/n5/";

const { initializeApp, cert } = await import("firebase-admin/app");
const { getFirestore, FieldValue } = await import("firebase-admin/firestore");
const { getAuth } = await import("firebase-admin/auth");
const webpush = env.VAPID_PRIVATE_KEY ? await import("web-push").then((m) => m.default ?? m) : null;
if (webpush) webpush.setVapidDetails(env.VAPID_SUBJECT || "mailto:noreply@example.com", env.VAPID_PUBLIC_KEY, env.VAPID_PRIVATE_KEY);

initializeApp(emulator ? { projectId: env.GCLOUD_PROJECT || "demo-n5" } : { credential: cert(JSON.parse(env.FIREBASE_SERVICE_ACCOUNT)) });
const db = getFirestore(), auth = getAuth();
const now = env.NOW ? new Date(env.NOW) : new Date();
const hour = Number(env.HOUR ?? now.getUTCHours());
const snap = await db.collection("remind").where("utcHour", "==", hour).get();
let pushed = 0, mailed = 0, skipped = 0;

async function email(to, msg) {
  if (!env.BREVO_API_KEY || !env.REMINDER_FROM) return false;
  const settings = `${SITE}#/settings`;
  const res = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: { "api-key": env.BREVO_API_KEY, "content-type": "application/json", accept: "application/json" },
    body: JSON.stringify({
      sender: { name: "Nihongo Michi", email: env.REMINDER_FROM },
      to: [{ email: to }],
      subject: msg.title,
      textContent: `${msg.body}\n\nContinue: ${SITE}\n\nYou get this because you turned on email reminders. Turn them off in Settings: ${settings}`,
      htmlContent: `<p style="font-size:16px">${msg.body}</p><p><a href="${SITE}" style="font-weight:bold">Continue learning →</a></p>`
        + `<p style="color:#777;font-size:12px">You get this because you turned on email reminders. <a href="${settings}">Turn them off in Settings</a>.</p>`,
      headers: { "List-Unsubscribe": `<${settings}>` },
    }),
  });
  if (!res.ok) console.log(`email failed (${res.status})`);
  return res.ok;
}

for (const doc of snap.docs) {
  const r = doc.data();
  const subs = r.subs || {}; // one push subscription per device: { d<hash>: { endpoint, keys } }
  const msg = decide({ ...r, subs }, now);
  if (!msg) { skipped++; continue; }
  let sent = false;
  if (msg.channels.includes("push") && webpush) {
    const gone = [];
    for (const [k, sub] of Object.entries(subs)) {
      try { await webpush.sendNotification(sub, JSON.stringify({ title: msg.title, body: msg.body, url: SITE })); sent = true; pushed++; }
      catch (e) { if ([404, 410].includes(e.statusCode)) gone.push(k); else console.error(`push failed (${e.statusCode ?? e.message})`); }
    }
    if (gone.length) await doc.ref.update(Object.fromEntries(gone.map((k) => [`subs.${k}`, FieldValue.delete()])));
  }
  if (msg.channels.includes("email")) {
    // Email only to confirmed addresses, so nobody gets mail they didn't sign up for.
    const u = await auth.getUser(doc.id).catch(() => null);
    if (u?.email && u.emailVerified && await email(u.email, msg)) { sent = true; mailed++; }
  }
  if (sent) await doc.ref.update({ lastSent: localDate(now, r.tz), sentAt: FieldValue.serverTimestamp() });
}
console.log(`hour ${hour} UTC: ${snap.size} learners, ${pushed} notifications, ${mailed} emails, ${skipped} with nothing to send`);
process.exit(0); // the Firestore client keeps the process alive otherwise

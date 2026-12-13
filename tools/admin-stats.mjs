// Builds the owner's admin dashboard data. Run every 6 hours by .github/workflows/admin-stats.yml.
// 1. Marks the admin: the account with ADMIN_EMAIL (a GitHub secret, so the address isn't in the public code) gets
//    admins/{uid}, once its email is confirmed. Other admins/ documents are removed.
// 2. Reads every account and progress document and writes only totals to admin/stats (tools/admin-stats-logic.mjs).
// Cost: one Firestore read per learner per run (4 runs a day), well inside the free 50,000 reads a day up to ~10,000 learners.
// Secrets: FIREBASE_SERVICE_ACCOUNT (JSON), ADMIN_EMAIL. Needs: npm install --no-save firebase-admin (the workflow does this)
import { summarize } from "./admin-stats-logic.mjs";

const env = process.env;
const emulator = !!env.FIRESTORE_EMULATOR_HOST; // tests: tests/reminders.test.mjs
if (!env.FIREBASE_SERVICE_ACCOUNT && !emulator) { console.log("FIREBASE_SERVICE_ACCOUNT not set: nothing to do."); process.exit(0); }

const { initializeApp, cert } = await import("firebase-admin/app");
const { getFirestore, Timestamp } = await import("firebase-admin/firestore");
const { getAuth } = await import("firebase-admin/auth");
initializeApp(emulator ? { projectId: env.GCLOUD_PROJECT || "demo-n5" } : { credential: cert(JSON.parse(env.FIREBASE_SERVICE_ACCOUNT)) });
const db = getFirestore(), auth = getAuth();
const now = env.NOW ? Date.parse(env.NOW) : Date.now();

// accounts
const users = [];
const byUid = new Map();
if (env.USERS_JSON) for (const u of JSON.parse(env.USERS_JSON)) users.push(u); // tests: the Auth emulator isn't started
else {
  let page;
  do {
    page = await auth.listUsers(1000, page?.pageToken);
    for (const u of page.users) {
      const rec = {
        created: Date.parse(u.metadata.creationTime) || 0,
        lastSignIn: Date.parse(u.metadata.lastRefreshTime || u.metadata.lastSignInTime || "") || 0,
        verified: !!u.emailVerified,
        providers: u.providerData.map((p) => p.providerId),
      };
      users.push(rec); byUid.set(u.uid, u);
    }
  } while (page.pageToken);
}

// the admin
let admin = "not set (add the ADMIN_EMAIL secret)";
if (env.ADMIN_EMAIL) {
  const u = env.ADMIN_UID ? { uid: env.ADMIN_UID, emailVerified: true } : await auth.getUserByEmail(env.ADMIN_EMAIL.trim()).catch(() => null);
  const keep = u?.emailVerified ? u.uid : null;
  admin = !u ? "no account with that email yet (sign up first)" : keep ? "set" : "email not confirmed yet";
  for (const d of (await db.collection("admins").get()).docs) if (d.id !== keep) await d.ref.delete();
  if (keep) await db.doc(`admins/${keep}`).set({ at: Timestamp.fromMillis(now) });
}

// progress and reminders
const progress = [];
for (const d of (await db.collection("users").get()).docs) {
  const s = d.get("progress");
  if (typeof s !== "string") continue;
  try { progress.push({ state: JSON.parse(s), bytes: s.length }); } catch {}
}
const remind = (await db.collection("remind").get()).docs.map((d) => {
  const r = d.data();
  return { push: !!r.push, email: !!r.email, subs: r.subs || {}, sentAt: r.sentAt?.toMillis?.() ?? null };
});

const stats = summarize({ users, progress, remind, now });
await db.doc("admin/stats").set({ json: JSON.stringify(stats), at: Timestamp.fromMillis(now) });
console.log(`admin: ${admin}. ${users.length} accounts, ${progress.length} with progress, ${remind.length} reminder settings.`);
process.exit(0); // the Firestore client keeps the process alive otherwise

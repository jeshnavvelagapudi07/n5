// Runs tools/admin-stats.mjs against the Firestore emulator (npm run test:rules runs it too).
import { test } from "node:test";
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";

test("the admin job marks only the admin and writes totals without personal data", async () => {
  process.env.GCLOUD_PROJECT = "demo-n5";
  const app = initializeApp({ projectId: "demo-n5" }, "admin-stats-test");
  const db = getFirestore(app);
  const day = (d) => ({ [d]: 3 });
  await db.doc("users/u1").set({ progress: JSON.stringify({ v: 1, settings: { examLevel: "n5" }, lessons: { 1: { done: { goal: 1 }, scores: { test: 80, ktest: 90 } } }, activity: day("2027-03-10"), streak: { last: "2027-03-10", count: 4 }, tests: {}, srs: {} }), updated: 1 });
  await db.doc("users/u2").set({ progress: JSON.stringify({ v: 1, settings: {}, lessons: { 1: { done: { goal: 1 }, scores: {} } }, activity: day("2027-02-01"), streak: {}, tests: {}, srs: {} }), updated: 1 });
  await db.doc("admins/old").set({ at: new Date() });
  const users = [{ created: Date.parse("2027-03-09"), lastSignIn: Date.parse("2027-03-10"), verified: true, providers: ["password"] }];
  const { stdout } = await promisify(execFile)("node", ["tools/admin-stats.mjs"], { timeout: 60_000, encoding: "utf8",
    env: { ...process.env, NOW: "2027-03-10T12:00:00Z", ADMIN_EMAIL: "owner@example.com", ADMIN_UID: "boss", USERS_JSON: JSON.stringify(users) } });
  try {
    assert.match(stdout, /admin: set\. 1 accounts, 2 with progress/);
    assert.deepEqual((await db.collection("admins").get()).docs.map((d) => d.id), ["boss"], "the old mark is removed");
    const s = JSON.parse((await db.doc("admin/stats").get()).get("json"));
    assert.equal(s.learners.active1, 1);
    assert.equal(s.learners.active30, 1);
    assert.deepEqual(s.lessons[0], { n: 1, started: 2, passed: 1 });
    assert.deepEqual(s.levels, { n5: 1, n4: 0, n3: 0, none: 1 });
    assert.equal(s.signups.at(-2)[1], 1);
    assert.doesNotMatch(JSON.stringify(s), /owner@example|u1|u2|boss/, "no emails or uids in the totals");
  } finally {
    await db.terminate();
  }
});

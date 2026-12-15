// Firestore security rules tests (run on the emulator): npm run test:rules
import { test, before, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { initializeTestEnvironment, assertSucceeds, assertFails } from "@firebase/rules-unit-testing";
import { doc, getDoc, setDoc, updateDoc, deleteDoc, serverTimestamp, Timestamp } from "firebase/firestore";

let env;
before(async () => {
  env = await initializeTestEnvironment({ projectId: "demo-n5", firestore: { rules: readFileSync(new URL("../firestore.rules", import.meta.url), "utf8"), host: "127.0.0.1", port: 8080 } });
});
after(() => env?.cleanup());
beforeEach(() => env.clearFirestore());

const db = (uid) => (uid ? env.authenticatedContext(uid) : env.unauthenticatedContext()).firestore();
const good = (extra = {}) => ({ progress: "{}", updated: Date.now(), at: serverTimestamp(), ...extra });
/** Puts a document in place without the rules (as if saved `ago` ms earlier). */
const seed = (uid, data) => env.withSecurityRulesDisabled((c) => setDoc(doc(c.firestore(), "users", uid), data));
const ago = (ms) => Timestamp.fromMillis(Date.now() - ms);

test("a learner can create, read, update (after 10 s) and delete their own document", async () => {
  await assertSucceeds(setDoc(doc(db("A"), "users", "A"), good()));
  await assertSucceeds(getDoc(doc(db("A"), "users", "A")));
  await seed("A", { progress: "{}", updated: 1, at: ago(11_000) });
  await assertSucceeds(updateDoc(doc(db("A"), "users", "A"), { progress: "{\"x\":1}", updated: 2, at: serverTimestamp() }));
  await assertSucceeds(deleteDoc(doc(db("A"), "users", "A")));
});

test("nobody can read, write or delete another learner's document; logged-out requests are refused", async () => {
  await seed("B", { progress: "{}", updated: 1, at: ago(60_000) });
  await assertFails(getDoc(doc(db("A"), "users", "B")));
  await assertFails(setDoc(doc(db("A"), "users", "B"), good()));
  await assertFails(updateDoc(doc(db("A"), "users", "B"), { updated: 2, at: serverTimestamp() }));
  await assertFails(deleteDoc(doc(db("A"), "users", "B")));
  await assertFails(getDoc(doc(db(null), "users", "B")));
  await assertFails(setDoc(doc(db(null), "users", "C"), good()));
});

test("only progress (a string under 900,000 characters), updated (an int) and the server time are allowed", async () => {
  const me = doc(db("A"), "users", "A");
  await assertFails(setDoc(me, good({ admin: true })), "extra field");
  await assertFails(setDoc(me, good({ progress: "x".repeat(900_000) })), "too big");
  await assertFails(setDoc(me, good({ progress: 5 })), "progress not a string");
  await assertFails(setDoc(me, good({ updated: "now" })), "updated not an int");
  await assertFails(setDoc(me, good({ at: Timestamp.fromMillis(Date.now()) })), "at is not the server's time");
  await assertFails(setDoc(me, { progress: "{}", updated: 1 }), "no server-time stamp");
});

test("a second save within 10 seconds is refused; documents from before the stamp can be updated once", async () => {
  await seed("A", { progress: "{}", updated: 1, at: ago(3_000) });
  await assertFails(updateDoc(doc(db("A"), "users", "A"), { updated: 2, at: serverTimestamp() }));
  await seed("A", { progress: "{}", updated: 1 });
  await assertSucceeds(updateDoc(doc(db("A"), "users", "A"), { updated: 2, at: serverTimestamp() }));
  await assertFails(updateDoc(doc(db("A"), "users", "A"), { updated: 3, at: serverTimestamp() }), "and then the 10 s rule applies");
});

const remind = (extra = {}) => ({ push: false, email: true, utcHour: 10, tz: "Asia/Tokyo", lastDay: "2027-03-09", streak: 3, freezes: 0, exam: "", level: "n5", at: serverTimestamp(), ...extra });

test("reminders: own record only, valid fields, the sender's fields can't be changed by the learner", async () => {
  await assertSucceeds(setDoc(doc(db("A"), "remind", "A"), remind()));
  await assertFails(getDoc(doc(db("B"), "remind", "A")), "another learner");
  await assertFails(setDoc(doc(db("B"), "remind", "B"), remind({ utcHour: 24 })), "hour out of range");
  await assertFails(setDoc(doc(db("B"), "remind", "B"), remind({ email: "yes" })), "not a bool");
  await assertFails(setDoc(doc(db("B"), "remind", "B"), remind({ lastSent: "2027-03-10" })), "the sender's field");
  await assertFails(setDoc(doc(db("B"), "remind", "B"), remind({ admin: 1 })), "extra field");
  await seed2("A", { ...remind(), at: ago(11_000), lastSent: "2027-03-09" });
  await assertSucceeds(updateDoc(doc(db("A"), "remind", "A"), { email: false, at: serverTimestamp() }));
  await seed2("A", { ...remind(), at: ago(11_000), lastSent: "2027-03-09" });
  await assertFails(updateDoc(doc(db("A"), "remind", "A"), { lastSent: "", at: serverTimestamp() }), "can't reset lastSent");
  await seed2("A", { ...remind(), at: ago(2_000) });
  await assertFails(updateDoc(doc(db("A"), "remind", "A"), { email: false, at: serverTimestamp() }), "within 10 s");
});
const seed2 = (uid, data) => env.withSecurityRulesDisabled((c) => setDoc(doc(c.firestore(), "remind", uid), data));

test("admin dashboard: only a marked admin with a confirmed email reads admin/stats; nobody writes it", async () => {
  await env.withSecurityRulesDisabled(async (c) => {
    await setDoc(doc(c.firestore(), "admin", "stats"), { json: "{}" });
    await setDoc(doc(c.firestore(), "admins", "boss"), { at: Timestamp.now() });
  });
  const as = (uid, verified) => env.authenticatedContext(uid, { email_verified: verified }).firestore();
  await assertSucceeds(getDoc(doc(as("boss", true), "admin", "stats")));
  await assertFails(getDoc(doc(as("boss", false), "admin", "stats")), "email not confirmed");
  await assertFails(getDoc(doc(as("A", true), "admin", "stats")), "a learner");
  await assertFails(getDoc(doc(db(null), "admin", "stats")), "logged out");
  await assertFails(setDoc(doc(as("boss", true), "admin", "stats"), { json: "{\"x\":1}" }), "not even the admin writes");
  await assertFails(setDoc(doc(as("A", true), "admins", "A"), { at: Timestamp.now() }), "nobody can make themselves admin");
  await assertSucceeds(getDoc(doc(as("boss", true), "admins", "boss")), "the admin sees their own mark");
  await assertFails(getDoc(doc(as("A", true), "admins", "boss")), "but not others'");
});

test("admin mode check (app/js/cloud.js isAdmin): REST batchGet of your own admins/{uid} says found or missing, never another's", async () => {
  await env.withSecurityRulesDisabled((c) => setDoc(doc(c.firestore(), "admins", "boss"), { at: Timestamp.now() }));
  const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
  const token = (uid) => `${b64({ alg: "none", typ: "JWT" })}.${b64({ sub: uid, user_id: uid, aud: "demo-n5", iss: "https://securetoken.google.com/demo-n5", iat: Math.floor(Date.now() / 1000), exp: Math.floor(Date.now() / 1000) + 3600, email_verified: true, firebase: { sign_in_provider: "password" } })}.`;
  const name = (uid) => `projects/demo-n5/databases/(default)/documents/admins/${uid}`;
  const ask = (as, uid) => fetch("http://127.0.0.1:8080/v1/projects/demo-n5/databases/(default)/documents:batchGet", {
    method: "POST", headers: { authorization: `Bearer ${token(as)}`, "content-type": "application/json" }, body: JSON.stringify({ documents: [name(uid)] }),
  });
  const boss = await ask("boss", "boss");
  assert.equal(boss.status, 200);
  assert.ok((await boss.json()).some((x) => x.found));
  const learner = await ask("A", "A");
  assert.equal(learner.status, 200, "a learner gets an answer, not an error");
  assert.ok((await learner.json()).some((x) => x.missing));
  assert.equal((await ask("A", "boss")).status, 403, "nobody can check someone else");
});

test("weekly league only accepts bounded increases from the owner and a generated alias", async () => {
  const path = "league/2026-12-14/players/alice";
  const own = doc(db("alice"), path), other = doc(db("bob"), path);
  const player = { name: "Learner-01234567", xp: 50 };
  await assertFails(setDoc(other, player));
  await assertFails(setDoc(doc(db(null), path), player));
  await assertFails(setDoc(doc(db("alice"), "league/invalid/players/alice"), player));
  for (const invalid of [{ email: "a@example.com" }, { name: "Alice" }, { name: "Learner-" + "9".repeat(200) },
    { xp: -1 }, { xp: 1.2 }, { xp: 2001 }, { xp: "42" }]) {
    await assertFails(setDoc(own, { ...player, ...invalid }));
  }
  await assertSucceeds(setDoc(own, player));
  await assertFails(getDoc(doc(db(null), path)));
  await assertSucceeds(getDoc(other));
  await assertFails(updateDoc(other, { xp: 51 }));
  await assertFails(updateDoc(own, { xp: 51, name: "Learner-12345678" }));
  for (const xp of [49, 50, 2051]) await assertFails(updateDoc(own, { xp }));
  await assertSucceeds(updateDoc(own, { xp: 51 }));
  await assertFails(deleteDoc(other));
  await assertSucceeds(deleteDoc(own));
});

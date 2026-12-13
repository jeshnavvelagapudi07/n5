// Runs tools/reminders.mjs against the Firestore emulator with a fake push service (npm run test:rules runs it too).
import { test } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:https";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { execFile, execFileSync } from "node:child_process";
import { promisify } from "node:util";
import * as webpush from "web-push";
import { initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";

test("the hourly sender pushes to learners whose hour it is, once a day, and forgets dead subscriptions", async () => {
  const got = [];
  // web-push only speaks HTTPS: a throwaway self-signed certificate that only the sender child trusts
  const dir = mkdtempSync(join(tmpdir(), "n5-push-"));
  execFileSync("openssl", ["req", "-x509", "-newkey", "rsa:2048", "-nodes", "-days", "1", "-subj", "/CN=127.0.0.1", "-addext", "subjectAltName=IP:127.0.0.1", "-keyout", join(dir, "key.pem"), "-out", join(dir, "cert.pem")], { stdio: "ignore" });
  const srv = createServer({ key: readFileSync(join(dir, "key.pem")), cert: readFileSync(join(dir, "cert.pem")) }, (req, res) => { got.push(req.url); res.statusCode = req.url.includes("gone") ? 410 : 201; res.end(); }).listen(0);
  const port = srv.address().port;
  const vapid = webpush.generateVAPIDKeys();
  // a real browser key pair for the subscription (the payload is encrypted to it)
  const { createECDH, randomBytes } = await import("node:crypto");
  const ecdh = createECDH("prime256v1"); ecdh.generateKeys();
  const keys = { p256dh: ecdh.getPublicKey("base64url"), auth: randomBytes(16).toString("base64url") };
  const db = getFirestore(initializeApp({ projectId: "demo-n5" }, "seed"));
  const base = { push: true, email: false, tz: "Asia/Tokyo", streak: 4, freezes: 0, exam: "", level: "n5" };
  await db.doc("remind/a").set({ ...base, utcHour: 10, lastDay: "2027-03-09", subs: { d1: { endpoint: `https://127.0.0.1:${port}/push/a`, keys }, d2: { endpoint: `https://127.0.0.1:${port}/gone/a`, keys } } });
  await db.doc("remind/b").set({ ...base, utcHour: 10, lastDay: "2027-03-10", subs: { d1: { endpoint: `https://127.0.0.1:${port}/push/b`, keys } } }); // studied today
  await db.doc("remind/c").set({ ...base, utcHour: 11, lastDay: "2027-03-09", subs: { d1: { endpoint: `https://127.0.0.1:${port}/push/c`, keys } } }); // another hour
  const run = async () => (await promisify(execFile)("node", ["tools/reminders.mjs"], { timeout: 60_000, env: { ...process.env, GCLOUD_PROJECT: "demo-n5", NODE_EXTRA_CA_CERTS: join(dir, "cert.pem"), NO_PROXY: "127.0.0.1,localhost", no_proxy: "127.0.0.1,localhost", NOW: "2027-03-10T10:07:00Z", VAPID_PUBLIC_KEY: vapid.publicKey, VAPID_PRIVATE_KEY: vapid.privateKey, VAPID_SUBJECT: "mailto:test@example.com" }, encoding: "utf8" })).stdout;
  try {
  const out = await run();
  assert.match(out, /hour 10 UTC: 2 learners, 1 notifications, 0 emails, 1 with nothing to send/);
  assert.deepEqual(got.sort(), ["/gone/a", "/push/a"]);
  const a = (await db.doc("remind/a").get()).data();
  assert.equal(a.lastSent, "2027-03-10");
  assert.deepEqual(Object.keys(a.subs), ["d1"], "the dead subscription is removed");
  got.length = 0;
  await run();
  assert.deepEqual(got, [], "not sent twice the same day");
  } finally {
    srv.close();
    await db.terminate();
  }
});

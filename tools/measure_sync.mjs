// Counts the Firestore requests one learner causes, using the real app and sync code with a fake Firebase.
// Used for the capacity model in docs/audit/capacity.md (checkpoint SCL-01).
//   node tools/measure_sync.mjs            (needs Playwright, like the e2e tests)
// Prints reads and writes for: opening the app, a 12-question practice quiz, and 12 reviews,
// at a "thinking" pace of 3 s per answer and a fast pace of 0.8 s.
import { createRequire } from "node:module";
import { serve } from "../tests/serve.mjs";

const { chromium } = createRequire(import.meta.url)("playwright");
const srv = await serve(0);
const BASE = `http://127.0.0.1:${srv.address().port}/`;
const browser = await chromium.launch();

async function run(kind, think) {
  const ctx = await browser.newContext({ serviceWorkers: "block", reducedMotion: "reduce" });
  await ctx.addInitScript((kind) => {
    globalThis.__N5_TEST__ = true;
    globalThis.__N5_FIREBASE__ = { apiKey: "test-key", projectId: "demo" };
    localStorage.setItem("n5-session", JSON.stringify({ uid: "u1", email: "learner@example.com", name: "", idToken: "t", refreshToken: "r", expires: Date.now() + 36e5 }));
    if (kind === "reviews") {
      const srs = {};
      for (let i = 1; i <= 20; i++) srs[`v:n5-l1-v${i}`] = { s: 1, due: Date.now() - 1000, ok: 0, bad: 0 };
      localStorage.setItem("n5-progress:u1", JSON.stringify({ v: 1, created: Date.now(), updated: Date.now(), settings: {}, lessons: {}, srs, tests: {}, activity: {}, streak: { last: null, count: 0 } }));
    }
  }, kind);
  const n = { reads: 0, writes: 0, bytes: 0 };
  await ctx.route("https://firestore.googleapis.com/**", (r) => {
    if (r.request().method() === "GET") { n.reads++; return r.fulfill({ status: 404, body: "{}" }); }
    n.writes++; n.bytes += (r.request().postData() || "").length;
    return r.fulfill({ status: 200, contentType: "application/json", body: "{}" });
  });
  const p = await ctx.newPage();
  await p.goto(kind === "reviews" ? `${BASE}#/reviews` : `${BASE}#/lesson/1/practice`);
  await p.click(kind === "reviews" ? "text=Start reviews" : "text=Start practice");
  await p.waitForTimeout(500);
  const atLoad = { ...n };
  let answers = 0;
  for (let i = 0; i < 12; i++) {
    await p.locator(".q-card .choice").first().waitFor();
    await p.waitForTimeout(think);
    await p.locator(".q-card .choice[data-correct]").click();
    answers++;
    const next = p.locator(".quiz-nav .next, .quiz-nav button:has-text('Next →'), .quiz-nav button:has-text('Submit')").first();
    const label = await next.innerText();
    await next.click();
    if (/See results|Submit/.test(label)) break;
  }
  await p.waitForTimeout(4000); // let the last debounced save go out
  await ctx.close();
  return { kind, thinkMs: think, answers, loadReads: atLoad.reads, loadWrites: atLoad.writes,
    writesWhileAnswering: n.writes - atLoad.writes, writesPerAnswer: +((n.writes - atLoad.writes) / answers).toFixed(2), avgWriteKB: +(n.bytes / Math.max(1, n.writes) / 1024).toFixed(1) };
}

const rows = [];
for (const kind of ["practice", "reviews"]) for (const think of [3000, 800]) rows.push(await run(kind, think));
console.table(rows);
await browser.close();
srv.close();

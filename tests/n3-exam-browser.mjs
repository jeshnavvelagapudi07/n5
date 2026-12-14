// Run with node tests/n3-exam-browser.mjs from the repository root.
import { createRequire } from "node:module";
import assert from "node:assert/strict";
import { serve } from "./serve.mjs";

const { chromium } = createRequire(import.meta.url)("playwright"); // same as tests/e2e.mjs
const browser = await chromium.launch();
const server = await serve();
const base = `http://127.0.0.1:${server.address().port}/`;
const page = await browser.newPage({ serviceWorkers: "block", reducedMotion: "reduce" });
const errors = [];
const audio = new Set();
page.on("pageerror", (e) => errors.push(e.message));
page.on("response", (r) => {
  if (!r.ok()) errors.push(`${r.status()} ${r.url()}`);
  if (r.url().includes("/audio/listening/")) audio.add(r.url().split("/").pop());
});
page.on("dialog", (d) => d.accept());
await page.addInitScript(() => {
  globalThis.__N5_TEST__ = true;
  globalThis.__N5_FIREBASE__ = { apiKey: "", projectId: "" };
  globalThis.__N5_APPCHECK__ = { siteKey: "", appId: "" };
});

try {
  await page.goto(base + "#/n3/mock");
  await page.locator(".drill-group").first().waitFor();
  assert.equal(await page.locator(".path .node").count(), 6);
  assert.equal(await page.locator(".drills .drill").count(), 17);
  assert.match(await page.locator("main").innerText(), /95 or more.*at least 19/);
  await page.click("a[href='#/n3/mock/1']");
  assert.match(await page.locator(".ticket").innerText(), /N3/);
  assert.match(await page.locator(".exam-root").innerText(), /without furigana/);
  await page.click("text=I'm ready");
  const counts = [[8, 6, 11, 5, 5], [13, 5, 5, 4, 6, 4, 2], [6, 6, 3, 4, 9]];
  for (let i = 0; i < 3; i++) {
    await page.locator(".eq").first().waitFor();
    assert.deepEqual(await page.locator(".mondai").evaluateAll((ms) => ms.map((m) => m.querySelectorAll(".eq").length)), counts[i]);
    const [min, sec] = (await page.locator(".exam-bar .timer").innerText()).split(":").map(Number);
    const elapsed = [30, 70, 40][i] * 60 - min * 60 - sec;
    assert.ok(elapsed >= 0 && elapsed < 15, `timer for section ${i + 1}`);
    assert.equal(await page.locator(".booklet ruby").count(), 0);
    if (i === 0) {
      assert.equal(await page.locator(".eq-prompt u").count(), 8 + 6 + 5);
      await page.locator(".opt[data-correct]").first().click();
      await page.reload();
      await page.click("button:has-text('Resume where you left off')");
      await page.locator(".opt[data-correct].on").waitFor();
    }
    if (i === 1) assert.equal(await page.locator(".passage.long").count(), 1);
    if (i === 2) {
      assert.equal(await page.locator(".m-player").count(), 5);
      assert.equal(await page.locator(".scene-box .scene").count(), 4);
      assert.equal(await page.locator("#s3-3-0 .scene, #s3-3-0 .pic-panel, .booklet .script").count(), 0);
      assert.deepEqual(await page.locator("#s3-3-0 .opt").allTextContents(), ["①", "②", "③", "④"]);
      await page.waitForFunction(() => !document.querySelector(".audio-deck .now")?.textContent.startsWith("Loading"));
      assert.ok(audio.has("n3-mondai-summary.mp3"));
      assert.equal([...audio].filter((f) => f.startsWith("n3-mock1-")).length, 28);
    }
    await page.locator(".opt[data-correct]:not(.on)").evaluateAll((buttons) => buttons.forEach((b) => b.click()));
    await page.click(".exam-bar button:has-text('Hand in')");
    if (i < 2) await page.click(`text=Start section ${i + 2}`);
  }
  assert.match(await page.locator(".report").innerText(), /180 \/ 180/);
  assert.equal(await page.locator(".score-table strong:has-text('60 / 60')").count(), 3);
  const result = await page.evaluate(() => JSON.parse(localStorage.getItem("n5-progress")).tests["jlpt-n3-1"].history.at(-1));
  assert.deepEqual([result.lang, result.reading, result.listen, result.passed], [60, 60, 60, true]);
  await page.click("text=All mock exams");
  await page.click("a[href='#/n3/mock/drill/summary']");
  await page.click("text=Start the drill");
  await page.locator(".m-player").waitFor();
  assert.equal(await page.locator(".eq").count(), 4);
  await page.click(".exam-bar button:has-text('Hand in')");
  assert.equal(await page.locator(".review-sec .why").count(), 4);
  assert.equal(await page.locator(".review-sec summary:has-text('Script')").count(), 4);
  await page.click("text=All drills and exams");
  await page.click("a[href='#/n3/mock/drill/long']");
  await page.click("text=Start the drill");
  await page.locator(".passage.long").waitFor();
  await page.click(".exam-bar button:has-text('Hand in')");
  assert.equal(await page.locator(".review-sec .why").count(), 4);

  // Every N3 checkpoint is reachable. Finish checkpoint 15 to check its onward link.
  for (let k = 11; k <= 15; k++) {
    await page.goto(base + `#/checkpoint/${k}`);
    await page.locator("main h1", { hasText: `Checkpoint ${k}` }).waitFor();
    await page.click("text=Start the checkpoint");
    await page.locator(".quiz-head").waitFor();
    assert.match(await page.locator(".count").innerText(), /1 \/ 39/);
  }
  // Move through the quiz synchronously using its normal click handlers.
  await page.evaluate(() => {
    for (let k = 0; k < 39; k++) {
      document.querySelector(".q-card [data-correct]").click();
      document.querySelector(".quiz-nav .primary").click();
    }
  });
  await page.click(".results a[href='#/n3/mock']");
  await page.locator(".drill-group").first().waitFor();
  assert.deepEqual(errors, []);
  console.log("N3 exam, listening, review, drills and checkpoint browser checks passed");
} finally {
  await browser.close();
  server.close();
}

// Browser tests. Run: node tests/e2e.mjs   (needs Playwright + Chromium)
import { createRequire } from "node:module";
import assert from "node:assert/strict";
import { serve } from "./serve.mjs";

const { chromium } = createRequire(import.meta.url)("playwright");
const srv = await serve();
const BASE = `http://127.0.0.1:${srv.address().port}/`;
const browser = await chromium.launch();
let failed = 0;
const errors = [];

async function newPage(opts = {}) {
  const ctx = await browser.newContext({ serviceWorkers: "block", ...opts });
  await ctx.addInitScript(() => { globalThis.__N5_TEST__ = true; });
  const p = await ctx.newPage();
  p.on("pageerror", (e) => errors.push(`${p.url()}: ${e}`));
  p.on("console", (m) => { if (m.type() === "error") errors.push(`${p.url()}: ${m.text()}`); });
  p.on("dialog", (d) => d.accept());
  return p;
}
const go = async (p, hash) => { await p.goto(BASE + hash); await p.locator("main h1").first().waitFor(); };

/** Answer every question. right: true/false/fraction (0–1, first share right). */
async function answerAll(p, right = true) {
  for (let n = 0; n < 200; n++) {
    const choice = p.locator(".q-card .choice");
    await choice.first().waitFor();
    const count = Number((await p.locator(".count").innerText()).split("/")[1]);
    const cur = Number((await p.locator(".count").innerText()).split("/")[0]);
    const ok = right === true || (typeof right === "number" && cur <= Math.floor(count * right));
    if (ok) await p.locator(".q-card .choice[data-correct]").click();
    else await p.locator(".q-card .choice:not([data-correct])").first().click();
    const next = p.locator(".quiz-nav .next, .quiz-nav button:has-text('Next →'), .quiz-nav button:has-text('Submit')").first();
    const label = await next.innerText();
    await next.click();
    if (/See results|Submit/.test(label)) break;
  }
  await p.locator(".results h2").waitFor();
}

async function t(name, fn) {
  const start = errors.length;
  try {
    await fn();
    assert.deepEqual(errors.slice(start), [], `no console errors: ${errors.slice(start).join(" | ")}`);
    console.log(`ok - ${name}`);
  } catch (e) {
    failed++;
    console.log(`not ok - ${name}\n  ${String(e.stack || e).split("\n").slice(0, 4).join("\n  ")}`);
  }
}

await t("home shows the path: 25 lessons, 5 checkpoints, mock", async () => {
  const p = await newPage();
  await go(p, "#/");
  assert.equal(await p.locator(".path .node").count(), 31);
  assert.match(await p.locator(".card.next").innerText(), /Lesson 1/);
  await p.close();
});

await t("lesson 1 flow: goal → vocab quiz → reviews queue", async () => {
  const p = await newPage();
  await go(p, "#/lesson/1");
  await p.click("text=Start the lesson");
  await p.click("text=Let's start");
  await p.locator("h1:has-text('Vocabulary 1')").waitFor();
  const cards = await p.locator(".cards .card").count();
  assert.ok(cards >= 8, `word cards (${cards})`);
  // Hide-meanings toggle blurs meanings
  await p.check("text=Hide meanings");
  assert.equal(await p.locator(".card.hidden-meaning").count(), cards);
  await p.click("text=Take the quiz");
  await answerAll(p, true);
  assert.match(await p.locator(".results .score").innerText(), /100%/);
  await p.click("text=Next: Vocabulary 2");
  await p.locator("h1:has-text('Vocabulary 2')").waitFor();
  const st = await p.evaluate(() => JSON.parse(localStorage.getItem("n5-progress")));
  assert.equal(st.lessons[1].done.v1, true);
  assert.equal(Object.keys(st.srs).filter((k) => k.startsWith("v:n5-l1-")).length, cards);
  await p.close();
});

await t("failing a quiz does not complete the step and shows study links", async () => {
  const p = await newPage();
  await go(p, "#/lesson/2/vocab/1");
  await p.click("text=Take the quiz");
  await answerAll(p, false);
  assert.match(await p.locator(".results").innerText(), /Not yet/);
  assert.ok(await p.locator(".mistakes li").count() > 5);
  const st = await p.evaluate(() => JSON.parse(localStorage.getItem("n5-progress")));
  assert.ok(!st.lessons[2].done.v1);
  await p.close();
});

await t("grammar point: explanation, examples, check quiz", async () => {
  const p = await newPage();
  await go(p, "#/lesson/1/grammar/n5-l1-g1");
  assert.ok(await p.locator(".examples li").count() >= 3);
  await p.click("text=Check yourself");
  await answerAll(p, true);
  const st = await p.evaluate(() => JSON.parse(localStorage.getItem("n5-progress")));
  assert.ok(st.lessons[1].done["g:n5-l1-g1"] && st.srs["g:n5-l1-g1"]);
  await p.close();
});

await t("kanji step and kanji quiz", async () => {
  const p = await newPage();
  await go(p, "#/lesson/1/kanji");
  assert.equal(await p.locator(".kanji-grid .card").count(), 8);
  await p.click("text=Take the quiz");
  await answerAll(p, true);
  const st = await p.evaluate(() => JSON.parse(localStorage.getItem("n5-progress")));
  assert.ok(st.srs["k:日"]);
  await p.close();
});

await t("lesson test (exam mode) passes and marks lesson passed", async () => {
  const p = await newPage();
  await go(p, "#/lesson/4/test");
  await p.click("text=Start the test");
  // exam mode: no feedback before submitting
  await p.locator(".q-card .choice[data-correct]").click();
  assert.equal(await p.locator(".feedback").count(), 0);
  await answerAll(p, 0.8);
  assert.match(await p.locator(".results").innerText(), /Passed/);
  await go(p, "#/lesson/4");
  assert.match(await p.locator("main").innerText(), /Passed|Mastered/);
  await p.close();
});

await t("reviews: due items are asked and rescheduled", async () => {
  const p = await newPage();
  await go(p, "#/");
  await p.evaluate(() => {
    const s = { v: 1, settings: {}, lessons: {}, tests: {}, srs: {
      "v:n5-l1-v1": { s: 1, due: 0, ok: 0, bad: 0 }, "k:日": { s: 3, due: 0, ok: 2, bad: 0 }, "g:n5-l1-g1": { s: 5, due: 0, ok: 4, bad: 0 },
      "v:n5-l2-v3": { s: 2, due: Date.now() + 1e9, ok: 1, bad: 0 } } };
    localStorage.setItem("n5-progress", JSON.stringify(s));
  });
  await p.reload();
  await p.locator("main h1").first().waitFor();
  assert.equal(await p.locator("#due-badge").innerText(), "3");
  await go(p, "#/reviews");
  await p.click("text=Start reviews");
  await answerAll(p, 0.67);
  const st = await p.evaluate(() => JSON.parse(localStorage.getItem("n5-progress")).srs);
  const stages = ["v:n5-l1-v1", "k:日", "g:n5-l1-g1"].map((k) => st[k].s);
  assert.equal(stages.filter((s, i) => s > [1, 3, 5][i]).length, 2, `two promoted: ${stages}`);
  assert.ok(Object.values(st).every((x) => x.due > Date.now()));
  await p.close();
});

await t("checkpoint 1: all sections, listening falls back to script without a voice", async () => {
  const p = await newPage();
  await go(p, "#/checkpoint/1");
  await p.click("text=Start the checkpoint");
  await p.locator(".timer").waitFor();
  await answerAll(p, true);
  const txt = await p.locator(".results").innerText();
  assert.match(txt, /Passed|mastered/);
  for (const s of ["Vocabulary", "Grammar", "Reading", "Listening"]) assert.match(txt, new RegExp(s));
  const st = await p.evaluate(() => JSON.parse(localStorage.getItem("n5-progress")).tests);
  assert.equal(st.cp1.passed, true);
  await p.close();
});

await t("mock exam: three timed sections and JLPT scoring", async () => {
  const p = await newPage();
  await go(p, "#/mock");
  await p.click("text=Start the mock exam");
  const counts = [];
  for (let s = 0; s < 3; s++) {
    await p.locator(".count").waitFor();
    counts.push(Number((await p.locator(".count").innerText()).split("/")[1]));
    await answerAll(p, s === 2 ? 0.5 : true);
    if (s < 2) await p.click(`text=Start section ${s + 2}`);
  }
  assert.deepEqual(counts, [21, 24, 24]);
  const txt = await p.locator(".results").innerText();
  assert.match(txt, /\/ 180/);
  assert.match(txt, /120 \/ 120/);
  const st = await p.evaluate(() => JSON.parse(localStorage.getItem("n5-progress")).tests.mock1);
  assert.equal(st.history.at(-1).lang, 120);
  assert.equal(st.passed, true);
  await p.close();
});

await t("leaving an exam asks for confirmation", async () => {
  const p = await newPage();
  let asked = 0;
  p.removeAllListeners("dialog");
  p.on("dialog", (d) => { asked++; d.dismiss(); });
  await go(p, "#/lesson/1/test");
  await p.click("text=Start the test");
  await p.locator(".q-card .choice").first().click();
  await p.evaluate(() => { location.hash = "#/settings"; });
  await p.waitForTimeout(200);
  assert.equal(asked, 1);
  assert.ok(await p.locator(".q-card").isVisible(), "still on the test");
  await p.close();
});

await t("search finds words, grammar and kanji", async () => {
  const p = await newPage();
  await go(p, "#/search");
  await p.fill("input[type=search]", "tabemasu");
  await p.locator("text=食べます").first().waitFor();
  await p.fill("input[type=search]", "食");
  await p.locator("h2:has-text('Kanji')").waitFor();
  await p.fill("input[type=search]", "zzzzqq");
  await p.locator("text=No results.").waitFor();
  await p.close();
});

await t("settings: kana toggle, export and import round-trip, reset", async () => {
  const p = await newPage({ acceptDownloads: true });
  await go(p, "#/lesson/1/vocab/1");
  await p.click("text=Take the quiz");
  await answerAll(p, true);
  await go(p, "#/settings");
  await p.uncheck("text=Show kana under Japanese sentences");
  const [dl] = await Promise.all([p.waitForEvent("download"), p.click("text=Export progress")]);
  const file = await dl.path();
  await p.click("text=Reset all progress");
  await go(p, "#/");
  assert.equal(await p.evaluate(() => Object.keys(JSON.parse(localStorage.getItem("n5-progress")).srs).length), 0);
  assert.equal(await p.evaluate(() => JSON.parse(localStorage.getItem("n5-progress")).settings.kana), false, "settings kept on reset");
  await go(p, "#/settings");
  await p.setInputFiles("input[type=file]", file);
  await p.waitForFunction(() => Object.keys(JSON.parse(localStorage.getItem("n5-progress")).srs).length > 0);
  await go(p, "#/lesson/3/grammar/n5-l3-g1");
  assert.equal(await p.locator(".examples .kana").count(), 0, "kana hidden");
  await p.close();
});

await t("every page of every lesson renders", async () => {
  const p = await newPage();
  const lessons = await (await fetch(BASE + "data/n5/lessons.json")).json();
  for (const l of lessons) {
    const hashes = [`#/lesson/${l.id}`, `#/lesson/${l.id}/goal`, `#/lesson/${l.id}/kanji`, `#/lesson/${l.id}/practice`, `#/lesson/${l.id}/test`, `#/lesson/${l.id}/self`];
    for (let v = 1; v <= l.vocab.parts; v++) hashes.push(`#/lesson/${l.id}/vocab/${v}`);
    for (const g of l.grammar) hashes.push(`#/lesson/${l.id}/grammar/${g.id}`);
    for (const h of hashes) {
      await go(p, h);
      const title = await p.locator("main h1").first().innerText();
      assert.ok(!/Couldn't load|not found/i.test(title), `${h}: ${title}`);
      assert.ok(!/\bnull\b|undefined|\[object/.test(await p.locator("main").innerText()), `${h} has stray null/undefined`);
    }
    // practice quiz builds for every lesson
    await go(p, `#/lesson/${l.id}/practice`);
    await p.click("text=Start practice");
    await p.locator(".q-card").waitFor();
    assert.equal(Number((await p.locator(".count").innerText()).split("/")[1]), 12, `lesson ${l.id} practice size`);
  }
  for (const h of ["#/checkpoint/2", "#/checkpoint/5", "#/nope", "#/lesson/99"]) await go(p, h);
  await p.close();
});

await t("mobile layout has no horizontal scroll", async () => {
  const p = await newPage({ viewport: { width: 375, height: 740 }, isMobile: true, hasTouch: true });
  for (const h of ["#/", "#/lesson/5/vocab/1", "#/lesson/5/grammar/n5-l5-g1", "#/lesson/5/kanji", "#/mock"]) {
    await go(p, h);
    const over = await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    assert.ok(over <= 0, `${h} overflows by ${over}px`);
  }
  await go(p, "#/checkpoint/1");
  await p.click("text=Start the checkpoint");
  await p.locator(".q-card").waitFor();
  assert.ok((await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)) <= 0, "quiz overflows");
  await p.close();
});

await t("offline: the service worker serves pages visited before", async () => {
  const ctx = await browser.newContext();
  const p = await ctx.newPage();
  p.on("pageerror", (e) => errors.push(String(e)));
  await p.goto(BASE + "#/lesson/2");
  await p.evaluate(() => navigator.serviceWorker.ready);
  await p.reload();
  await p.locator("main h1").waitFor();
  await ctx.setOffline(true);
  await p.reload();
  await p.locator("main h1:has-text('Lesson 2')").waitFor();
  await ctx.close();
});

await browser.close();
srv.close();
console.log(failed ? `\n${failed} FAILED` : "\nall browser tests passed");
process.exit(failed ? 1 : 0);

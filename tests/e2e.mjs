// Browser tests. Run: node tests/e2e.mjs   (needs Playwright + Chromium)
import { createRequire } from "node:module";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { serve } from "./serve.mjs";

const { chromium } = createRequire(import.meta.url)("playwright");
const srv = await serve();
const BASE = `http://127.0.0.1:${srv.address().port}/`;
const browser = await chromium.launch();
let failed = 0;
const errors = [];

async function newPage(opts = {}) {
  const ctx = await browser.newContext({ serviceWorkers: "block", reducedMotion: "reduce", ...opts });
  // Accounts off for most tests (the accounts test switches them on with a fake Firebase).
  await ctx.addInitScript(() => { globalThis.__N5_TEST__ = true; globalThis.__N5_FIREBASE__ = { apiKey: "", projectId: "" }; globalThis.__N5_APPCHECK__ = { siteKey: "", appId: "" }; });
  // Content Security Policy: any blocked script, style, font or request fails the test.
  await ctx.addInitScript(() => document.addEventListener("securitypolicyviolation", (e) => console.error(`CSP violation: ${e.violatedDirective} ${e.blockedURI}`)));
  const p = await ctx.newPage();
  p.on("request", (r) => { if (/fonts\.(googleapis|gstatic)\.com/.test(r.url())) errors.push(`third-party font request: ${r.url()}`); });
  p.on("pageerror", (e) => errors.push(`${p.url()}: ${e}`));
  p.on("console", (m) => { if (m.type() === "error") errors.push(`${p.url()}: ${m.text()}`); });
  p.on("dialog", (d) => d.accept());
  return p;
}
/** Waits (in Node) until fn() is truthy, e.g. for the fake cloud to receive a save. */
async function until(fn, ms = 30_000, what = "condition") {
  for (const end = Date.now() + ms; Date.now() < end; await new Promise((r) => setTimeout(r, 250))) if (fn()) return;
  throw new Error(`timed out waiting for ${what}`);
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
  if (process.env.ONLY && !name.includes(process.env.ONLY)) return; // e.g. ONLY=accounts node tests/e2e.mjs
  const start = errors.length;
  try {
    await fn();
    assert.deepEqual(errors.slice(start), [], `no console errors: ${errors.slice(start).join(" | ")}`);
    console.log(`ok - ${name}`);
  } catch (e) {
    failed++;
    console.log(`not ok - ${name}\n  ${String(e.stack || e).split("\n").slice(0, 14).join("\n  ")}`);
  }
}

async function checkControls(p) {
  const issues = await p.locator("button,.btn").evaluateAll(els=>{
    const ctx = document.createElement("canvas").getContext("2d",{willReadFrequently:true});
    const issues = [];
    for (const el of els) {
      if (["btn-primary","btn-secondary","btn-quiet"].filter(c=>el.classList.contains(c)).length!==1) issues.push(el.outerHTML.slice(0,120));
      const style = getComputedStyle(el);
      for (const key of ["color","backgroundColor","borderTopColor","outlineColor"]) {
        ctx.clearRect(0,0,1,1);
        ctx.fillStyle=style[key];
        ctx.fillRect(0,0,1,1);
        const [r,g,b,a]=ctx.getImageData(0,0,1,1).data;
        const max=Math.max(r,g,b), d=max-Math.min(r,g,b);
        if (!d || !a) continue;
        const hue=(360+60*(max===r ? (g-b)/d : max===g ? 2+(b-r)/d : 4+(r-g)/d))%360;
        if (hue>=190 && hue<=250) issues.push([el.className,key,style[key]]);
      }
    }
    return issues;
  });
  assert.deepEqual(issues,[],p.url()+" "+JSON.stringify(issues));
}

await t("owner UX: dashboard fit, navigation, palette, courses and diary", async () => {
  const p = await newPage();
  await go(p,"#/");
  for (const theme of ["light","dark"]) {
    for (const width of [1920,1366,1280,360]) {
      await p.setViewportSize({width,height:width===360 ? 740 : width===1366 ? 768 : 1080});
      const shot = async name=>{
        await p.evaluate(()=>document.fonts.ready);
        await checkControls(p);
        assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),name+" overflows at "+width);
        if (process.env.SHOT && [1920,360].includes(width)) await p.screenshot({path:process.env.SHOT+"/"+name+"-"+width+"-"+theme+".png",fullPage:true});
      };
      const home = async known=>{
        await p.evaluate(({theme,known})=>localStorage.setItem("n5-progress",JSON.stringify({v:1,settings:{theme,known}})),{theme,known});
        await p.goto(BASE+"#/");
        await p.reload();
      };
      await home(0);
      await p.waitForSelector(".welcome-card");
      assert.equal(await p.locator("main .card").count(),1);
      assert.equal(await p.locator(".welcome-card .btn").count(),2);
      await shot("home-new");
      await home(7);
      await p.waitForSelector(".suggest a");
      await shot("home-returning");
      const tops = await p.locator(".today-tile > h3").evaluateAll(nodes=>nodes.map(n=>n.getBoundingClientRect().top));
      assert.equal(tops.length,3);
      assert.ok(Math.max(...tops)-Math.min(...tops)<1);
      assert.match(await p.locator(".suggest strong").innerText(),/A new class · N5/);
      assert.equal(await p.locator(".streak-line").innerText(),"Start a streak today");
      assert.match(await p.locator(".next-study").innerText(),/Describing people and things/);
      assert.equal(await p.locator(".today-tile").count(),3);
      assert.equal(await p.locator(".learn-nav a:visible").count(),width===360 ? 5 : 6);
      assert.ok(await p.locator(".topbar a[href='#/search']").isVisible());
      assert.ok(await p.evaluate(()=>document.querySelector(".today-grid").getBoundingClientRect().bottom<=
        (innerWidth<1024 ? document.querySelector(".rail").getBoundingClientRect().top : innerHeight)),"Today clipped at "+width);
      const boxes = await p.locator("main .card").evaluateAll(els=>els.map(e=>e.getBoundingClientRect().toJSON()));
      assert.equal(boxes.length,4);
      for (const [i,a] of boxes.entries()) for (const b of boxes.slice(i+1)) {
        assert.ok(Math.max(a.left-b.right,b.left-a.right,a.top-b.bottom,b.top-a.bottom)>=12,JSON.stringify({width,theme,a,b}));
      }
      await p.click(".next-study a[href='#/courses']");
      await p.waitForSelector(".level-card.current.n5");
      assert.deepEqual(await p.locator(".level-card h2").allTextContents(),["Kana","N5","N4","N3","N2","N1"]);
      await shot("courses");
      await p.click(".learn-nav a[href='#/practice']");
      await p.waitForSelector(".tool-grid a");
      assert.equal(await p.locator(".tool-grid a").count(),13);
      await shot("practice");
      if (width===360) {
        const tools = p.locator(".tool-grid a");
        assert.equal(await tools.nth(0).evaluate(e=>e.offsetTop),await tools.nth(1).evaluate(e=>e.offsetTop));
        assert.ok(await tools.last().evaluate(e=>e.getBoundingClientRect().bottom<=innerHeight*2));
      }
      await p.click(".learn-nav a[href='#/progress']");
      await p.waitForSelector(".weekly-coach + .plan");
      await shot("progress");
    }
  }
  await p.click(".learn-nav a[href='#/practice']");
  await p.click(".tool[href='#/mock/listening']");
  await p.waitForSelector(".drill-group .drill");
  assert.equal(await p.locator(".drill-group").count(),1);
  await go(p,"#/n4/mock/drills");
  await p.waitForSelector(".drill-group .drill");
  assert.equal(await p.locator(".drill-group").count(),3);
  await p.click(".learn-nav a[href='#/practice']");
  await p.click(".tool[href='#/diary']");
  await p.waitForSelector(".learn-nav a[href='#/practice'][aria-current]");
  await p.waitForSelector(".entry-error");
  await checkControls(p);
  const save = p.getByRole("button",{name:"Save entry"});
  await p.locator(".entry-error").waitFor();
  assert.ok(await save.isDisabled());
  await p.getByLabel("Type romaji").uncheck();
  await p.fill("textarea","hello");
  assert.ok(await save.isDisabled());
  await p.fill("textarea","あ。い！う？え\nお。か");
  assert.match(await p.locator(".entry-error").innerText(),/5 sentences/);
  await p.fill("textarea","");
  await p.getByLabel("Type romaji").check();
  await p.locator("textarea").pressSequentially("konnichiha");
  assert.equal(await p.inputValue("textarea"),"こんにちは");
  await save.click();
  await p.waitForSelector(".diary-calendar button");
  await p.waitForSelector("main .card p:has-text('こんにちは')");
  await p.close();
});

await t("Home suggestions follow notebook, story, mission and drill priority", async () => {
  const p = await newPage();
  await go(p,"#/");
  const state = {v:1,settings:{known:12},mistakes:{sample:{last:Date.now()-90000000}}};
  async function check(href) {
    await p.evaluate(data=>localStorage.setItem("n5-progress",JSON.stringify(data)),state);
    await p.reload();
    await p.waitForSelector(".suggest a");
    assert.equal(await p.locator(".suggest a").getAttribute("href"),href);
  }
  await check("#/mistakes");
  state.mistakes = {};
  await check("#/read/n5-story-01");
  state.settings.known = 7;
  await check("#/missions/m01");
  state.talks = Object.fromEntries(JSON.parse(readFileSync("data/missions.json","utf8")).map(m=>[m.id,3]));
  await check("#/mock/drill/kreading");
  await p.close();
});

await t("home: level picker, then the N5 path: 25 lessons, 5 checkpoints, mock", async () => {
  const p = await newPage();
  await go(p, "#/courses");
  await p.waitForSelector(".level-card");
  assert.equal(await p.locator(".level-card").count(), 6, "kana, N5, N4 and N3–N1");
  assert.equal(await p.locator(".level-card.soon").count(), 2);
  await p.click(".level-card.n5 > .btn");
  await p.locator(".path").waitFor();
  assert.equal(await p.locator(".path .node").count(), 31);
  assert.match(await p.locator(".card.next").innerText(), /Lesson 1/);
  await p.close();
});

await t("robustness: a broken link shows Page not found", async () => {
  const p = await newPage();
  await p.goto(BASE + "#/%E0");
  await p.locator("main h1:has-text('Page not found')").waitFor();
  await p.close();
});

await t("accessibility: no serious or critical axe problems on the main pages, light and dark", async () => {
  const axeSrc = readFileSync(createRequire(import.meta.url).resolve("axe-core/axe.min.js"), "utf8");
  const p = await newPage();
  const found = [];
  for (const theme of ["light", "dark"]) {
    await p.goto(BASE + "#/");
    await p.evaluate((t) => localStorage.setItem("n5-progress", JSON.stringify({ v: 1, settings: { theme: t } })), theme);
    for (const hash of ["#/", "#/n5", "#/n4", "#/n3", "#/kana", "#/lesson/1", "#/lesson/1/vocab/1", "#/reviews", "#/mock", "#/mock/1", "#/progress", "#/progress/badges", "#/read", "#/kanji/part/亻", "#/lesson/14/kanji", "#/settings", "#/search"]) {
      await p.goto(BASE + hash); await p.reload();
      await p.locator("main h1").first().waitFor();
      await p.evaluate(axeSrc); // evaluated through DevTools, so the page's CSP isn't involved
      const v = await p.evaluate(async () => (await globalThis.axe.run(document)).violations
        .map((x) => ({ ...x, nodes: x.nodes.filter((n) => !n.target.join(" ").includes(".art")) })) // the decorative, aria-hidden watermark
        .filter((x) => x.nodes.length && ["serious", "critical"].includes(x.impact)).map((x) => `${x.id}: ${x.nodes.slice(0, 2).map((n) => n.target.join(" ")).join(", ")}`));
      found.push(...v.map((x) => `${theme} ${hash} ${x}`));
    }
  }
  assert.deepEqual(found, []);
  await p.close();
});
await t("daily goal: pass lesson steps, fill the ring and earn a badge", async () => {
  const p = await newPage();
  await p.setViewportSize({ width: 360, height: 780 });
  await go(p, "#/settings");
  await p.locator('label:has(input[name="goal"][value="20"])').click();
  await go(p, "#/lesson/1/goal");
  await p.click("text=Let's start");
  await p.click("text=Take the quiz");
  await answerAll(p, true);
  await go(p, "#/");
  await p.waitForSelector(".daily-goal .ring.full");
  assert.match(await p.locator(".daily-goal").innerText(), /20 of 20 XP/);
  await go(p, "#/progress");
  await p.click("text=Badges");
  await p.waitForSelector("li:has-text('First daily goal'):has-text('Earned')");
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

await t("reading: locks, paragraph translations, tap a word, finish and resume", async () => {
  const p = await newPage({ viewport: { width: 360, height: 760 } });
  await go(p, "#/read/n5-story-01");
  await p.getByText("Finish lesson 12 to unlock").waitFor();
  await p.evaluate(async () => (await import("./app/js/store.js")).setKnown(12));
  await go(p, "#/read");
  const story = p.locator('a[href="#/read/n5-story-01"]');
  await story.click();
  await p.locator(".story-block .w").first().click();
  await p.locator(".word-popup").waitFor();
  await p.keyboard.press("Escape");
  await p.locator(".reader summary").first().click();
  await p.locator(".reader details[open] p").waitFor();
  await p.locator(".reader audio").evaluate(a => { a.currentTime = 1; a.dispatchEvent(new Event("timeupdate")); });
  await p.locator(".narrating").first().waitFor();
  assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await p.getByText("Check your understanding").click();
  await answerAll(p);
  await p.getByText("Story read · 100%").waitFor();
  await p.getByText("Back to Reading").click();
  await p.reload();
  await story.getByText("Read · 100%").waitFor();
  await p.close();
});

await t("tap words: grammar popup, keyboard, reviews, settings and exam isolation", async () => {
  const p = await newPage({ viewport: { width: 360, height: 740 }, hasTouch: true });
  const grammar = "#/lesson/1/grammar/n5-l1-g1";
  await go(p, grammar);
  const word = p.locator('.examples button.w[data-id="n5-l1-v1"]').first();
  await word.tap();
  const dialog = p.getByRole("dialog", { name: "わたし" });
  await dialog.waitFor();
  assert.match(await dialog.innerText(), /I; me/);
  assert.match(await dialog.innerText(), /N5/);
  assert.equal(await dialog.getByRole("link", { name: "Lesson 1" }).getAttribute("href"), "#/lesson/1");
  assert.ok(await dialog.evaluate(d => d.scrollWidth <= d.clientWidth));
  const axe = readFileSync(createRequire(import.meta.url).resolve("axe-core/axe.min.js"), "utf8");
  await p.evaluate(axe);
  for (const theme of ["light", "dark"]) {
    await p.evaluate(value => { document.documentElement.dataset.theme = value; }, theme);
    // Changing theme can cancel a transition and replace it with another one.
    // Wait for the current animations, including replacements, before checking contrast.
    await p.waitForFunction(() => {
      const popup = document.querySelector(".word-popup[open]");
      return popup && popup.getAnimations({ subtree: true }).every(a => !a.pending && a.playState !== "running");
    });
    const issues = await p.evaluate(async () => (await globalThis.axe.run(document.querySelector(".word-popup")))
      .violations.filter(v => ["serious", "critical"].includes(v.impact)).map(v => v.id));
    assert.deepEqual(issues, []);
  }
  await dialog.getByRole("button", { name: "Add to my reviews" }).click();
  assert.ok(await dialog.getByText("In your reviews").isDisabled());
  await p.keyboard.press("Escape");
  await dialog.waitFor({ state: "hidden" });
  assert.ok(await word.evaluate(b => b === document.activeElement));
  await word.press("Enter");
  await dialog.getByText("In your reviews").waitFor();
  await p.touchscreen.tap(5, 5);
  await dialog.waitFor({ state: "hidden" });
  await p.reload();
  await word.click();
  await dialog.getByText("In your reviews").waitFor();
  assert.ok(await p.evaluate(() => JSON.parse(localStorage.getItem("n5-progress")).srs["v:n5-l1-v1"]));
  await p.keyboard.press("Escape");
  await p.getByText("Check yourself", { exact: false }).click();
  await p.locator(".q-card .choice").first().waitFor();
  assert.equal(await p.locator(".quiz button.w").count(), 0);
  await go(p, "#/lesson/4/test");
  await p.click("text=Start the test");
  await p.locator(".q-card .choice").first().waitFor();
  await p.evaluate(async () => (await import("./app/js/lookup.js")).enhance(document.querySelector("main")));
  assert.equal(await p.locator("main button.w").count(), 0);
  await go(p, "#/settings");
  await p.getByRole("switch", { name: "Tap words for meanings" }).click();
  await go(p, grammar);
  await p.locator(".examples li").first().waitFor();
  assert.equal(await p.locator("main button.w").count(), 0);
  await p.close();
});

await t("tap words: vocabulary card, reading, notebook and late chat replies", async () => {
  const p = await newPage();
  await p.addInitScript(() => {
    Object.defineProperty(window, "speechSynthesis", { value: {
      getVoices: () => [{ lang: "ja-JP" }], cancel() {},
      speak(u) { window.lastReading = u.text; u.onend(); },
    } });
    window.SpeechSynthesisUtterance = class { constructor(text) { this.text = text; } };
  });
  await go(p, "#/settings");
  await p.locator("#script-sel").selectOption("both");
  await go(p, "#/lesson/6/vocab/1");
  await p.locator('.word-head button.w[data-id="n5-l6-v1"]').click();
  const popup = p.locator("dialog.word-popup");
  await popup.getByText("食べる", { exact: true }).waitFor();
  await popup.getByText("たべる", { exact: true }).waitFor();
  await popup.locator("button.speak").click();
  assert.equal(await p.evaluate(() => window.lastReading), "たべる");
  await p.keyboard.press("Escape");
  await p.getByLabel("Hide meanings", { exact: false }).check();
  await p.locator(".word.hidden-meaning").first().waitFor();
  assert.equal(await p.locator(".word button.w").count(), 0);
  await p.getByLabel("Hide meanings", { exact: false }).uncheck();
  await p.locator('.word-head button.w[data-id="n5-l6-v1"]').click();
  await popup.getByText("Lesson 6").click();
  await p.waitForURL("**/#/lesson/6");
  await go(p, "#/kana/read/b1");
  await p.click("text=Start reading");
  await p.locator(".read-text button.w").first().click();
  await popup.waitFor();
  await p.keyboard.press("Escape");
  await p.evaluate(async () => {
    const store = await import("./app/js/store.js");
    store.noteAnswer({ type: "context", section: "vocab", prompt: "食べました", choices: ["A","B","C","D"],
      answer: 0, ref: { lesson: 6 } }, false);
  });
  await go(p, "#/mistakes");
  await p.locator('.m-prompt button.w[data-id="n5-l6-v1"]').click();
  await popup.getByText("食べる", { exact: true }).waitFor();
  await p.keyboard.press("Escape");
  await go(p, "#/chat/intro");
  await p.locator(".bubble.ai button.w").first().waitFor();
  await p.evaluate(() => {
    const line = document.createElement("p");
    document.querySelector(".chat-log").append(line);
  });
  await p.evaluate(() => { document.querySelector(".chat-log > p:last-child").textContent = "行かない"; });
  await p.locator('.chat-log button.w[data-id="n5-l5-v1"]').click();
  await popup.getByText("行く", { exact: true }).waitFor();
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

await t("kanji parts: follow a component from a memory story", async () => {
  const p = await newPage();
  await go(p, "#/lesson/14/kanji");
  const card = p.locator(".kanji-grid .card").filter({ hasText: "A traveler leans" });
  await card.locator(".part-link", { hasText: "亻" }).click();
  await p.waitForSelector("main h1:has-text('Kanji with 亻')");
  await p.waitForSelector(".kanji-grid .meaning");
  assert.ok(await p.locator(".kanji-grid .meaning").count() > 1);
  assert.match(await p.locator(".kanji-grid").innerText(), /Rest/);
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

await t("two lesson tests draw disjoint questions when enough are available", async () => {
  const p = await newPage();
  async function attempt() {
    await go(p, "#/lesson/4/test");
    await p.evaluate(() => {
      window.ids = new Set();
      new MutationObserver(() => {
        const id = document.querySelector(".quiz")?.dataset.questionId;
        if (id) window.ids.add(id);
      }).observe(document.body, { subtree: true, childList: true, attributes: true });
    });
    await p.click("text=Start the test");
    await answerAll(p, 1);
    return p.evaluate(() => [...window.ids]);
  }
  const first = await attempt();
  await go(p, "#/lesson/4");
  const second = await attempt();
  assert.equal(first.length, 20);
  assert.equal(second.length, 20);
  assert.ok(second.every((id) => !first.includes(id)));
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
  assert.match(await p.locator("main .chip").first().innerText(), /In progress/, "kanji test still needed");
  await go(p, "#/lesson/4/kanji-test");
  await p.click("text=Start the kanji test");
  await answerAll(p, true);
  assert.match(await p.locator(".results").innerText(), /Passed|mastered/);
  const st = await p.evaluate(() => JSON.parse(localStorage.getItem("n5-progress")));
  assert.ok(Object.keys(st.srs).some((k) => k.startsWith("k:")), "kanji added to reviews");
  await go(p, "#/lesson/4");
  assert.match(await p.locator("main").innerText(), /Passed|Mastered/);
  await p.close();
});

await t("kana course: learn, practise, unit test with typing, reviews", async () => {
  const p = await newPage();
  await go(p, "#/kana");
  await p.click("a.level-card[href='#/kana/h']");
  await p.locator("main h1:has-text('Hiragana')").waitFor();
  await p.click("text=Start unit 1: Vowels");
  await p.locator("main h1:has-text('Unit 1')").waitFor();
  assert.equal(await p.locator(".kana-card").count(), 5);
  await go(p, "#/kana/h/1/test");
  for (let n = 0; n < 40; n++) {
    await p.locator(".q-card").waitFor();
    const input = p.locator(".typed input:not([disabled])");
    if (await input.count()) {
      // romaji answers: accept the shown spelling, also check a wrong answer is refused once
      await input.fill(await input.getAttribute("data-answer"));
      await input.press("Enter");
    } else {
      await p.locator(".q-card .choice[data-correct]").click();
    }
    const next = p.locator(".quiz-nav .next");
    await next.waitFor();
    const label = await next.innerText();
    await next.click();
    if (/See results/.test(label)) break;
  }
  await p.locator(".results h2").waitFor();
  assert.match(await p.locator(".results").innerText(), /100%/);
  const st = await p.evaluate(() => JSON.parse(localStorage.getItem("n5-progress")));
  assert.ok(st.srs["n:あ"] && st.srs["n:お"], "vowels added to reviews");
  assert.ok(st.tests["kana-h1"].passed);
  await go(p, "#/kana/h");
  assert.match(await p.locator(".path .node").first().innerText(), /Passed/);
  assert.equal(await p.locator(".kc.known").count(), 5);
  // a typed answer that is wrong is marked wrong
  await go(p, "#/kana/h/2/test");
  for (let n = 0; n < 15; n++) {
    const input = p.locator(".typed input:not([disabled])");
    if (await input.count()) { await input.fill("zzz"); await p.click("button:has-text('Check')"); break; }
    await p.locator(".q-card .choice[data-correct]").click();
    await p.locator(".quiz-nav .next").click();
  }
  await p.locator(".feedback.bad").waitFor();
  assert.match(await p.locator(".feedback").innerText(), /The answer is/);
  await p.close();
});

await t("kana: fixed tests and reading speed", async () => {
  const p = await newPage();
  // the same test number gives the same questions
  await go(p, "#/kana/k/test/3");
  const first = async () => { await p.reload(); await p.locator("main h1").waitFor(); await p.click("text=Start test 3"); await p.locator(".q-card").waitFor(); return p.locator(".q-card").innerText(); };
  assert.equal(await first(), await first());
  await go(p, "#/kana/read");
  await p.click("a[href='#/kana/read/b1']");
  await p.click("text=Start reading");
  await p.waitForTimeout(1200);
  await p.click("text=Done ✓");
  assert.match(await p.locator(".results h2").innerText(), /\d+ kana per minute/);
  await go(p, "#/kana/read");
  assert.ok(await p.locator(".speed-chart span").count() >= 1);
  await p.close();
});

await t("reviews open tomorrow and expire at midnight without losing progress", async () => {
  const p = await newPage({timezoneId:"Asia/Kolkata"});
  await p.clock.setFixedTime(new Date("2027-01-08T23:59:50+05:30"));
  await go(p,"#/");
  await p.evaluate(async () => {
    const store = await import("./app/js/store.js");
    const old = Date.now()-30*86400000;
    for (let i=0;i<838;i++) store.get().srs["v:old-"+i] = {s:1,due:old,ok:0,bad:0};
    store.learnItems(["v:n5-l1-v1"]);
  });
  await go(p,"#/reviews");
  await p.getByText("Nothing to review right now.",{exact:true}).waitFor();
  for (const time of ["2027-01-09T00:00:00","2027-01-09T23:59:59"]) {
    await p.clock.setFixedTime(new Date(time+"+05:30"));
    await p.evaluate(()=>document.dispatchEvent(new Event("visibilitychange")));
    await p.locator(".review-hero").waitFor();
    assert.equal(await p.locator("#due-badge").innerText(),"1");
  }
  assert.match(await p.locator(".page-head").innerText(), /Only what you studied yesterday/);
  assert.equal(await p.locator(".review-hero .big-count").textContent(),"1item due");
  await p.clock.setFixedTime(new Date("2027-01-10T00:00:00+05:30"));
  await p.evaluate(()=>document.dispatchEvent(new Event("visibilitychange")));
  await p.getByText("Nothing to review right now.",{exact:true}).waitFor();
  assert.ok(await p.locator("#due-badge").isHidden());
  assert.ok(await p.evaluate(async ()=>(await import("./app/js/store.js")).get().srs["v:n5-l1-v1"]));
  await p.close();
});

await t("kana feedback wraps before Next at phone and desktop widths", async () => {
  const p = await newPage();
  await go(p, "#/lesson/27/grammar/n4-l27-g1");
  await p.click("text=Check yourself");
  await p.locator(".choice[data-correct]").first().click();
  const why = p.locator(".feedback .why");
  await why.waitFor();
  for (const width of [360,1920]) {
    await p.setViewportSize({width,height:800});
    assert.ok(await why.evaluate(e=>e.scrollWidth<=e.clientWidth));
    const a = await why.boundingBox(), b = await p.locator(".quiz-nav .next").boundingBox();
    assert.ok(a.x+a.width<=b.x+1 || a.y+a.height<=b.y+1);
  }
  await p.close();
});

await t("grammar review: new sentence, study link, demotion and promotion", async () => {
  const p = await newPage();
  await go(p, "#/");
  const key = "g:n5-l1-g1";
  await p.evaluate(key => localStorage.setItem("n5-progress", JSON.stringify({ v: 1,
    srs: { [key]: { s: 3, at: Date.now()-86400000, due: new Date().setHours(0,0,0,0), ok: 2, bad: 0 } } })), key);
  let previous;
  for (const correct of [false, true]) {
    await p.reload();
    await go(p, "#/reviews");
    await p.getByText("Start reviews", { exact: false }).first().click();
    const card = p.locator(".q-card");
    await card.waitFor();
    const text = await card.innerText();
    assert.ok(text.includes("（　）") && text !== previous);
    previous = text;
    await p.locator(correct ? ".choice[data-correct]" : ".choice:not([data-correct])").first().click();
    await p.locator('.feedback a[href="#/lesson/1/grammar/n5-l1-g1"]').waitFor();
    await p.locator(".feedback .why").waitFor();
    await p.locator(".quiz-nav .next").click();
    await p.locator(".results").waitFor();
    const stage = await p.evaluate(key => {
      const s = JSON.parse(localStorage.getItem("n5-progress"));
      const item = s.srs[key];
      if (item.due !== null) throw new Error("completed review still scheduled");
      item.at = Date.now()-86400000;
      item.due = new Date().setHours(0,0,0,0);
      localStorage.setItem("n5-progress", JSON.stringify(s));
      return item.s;
    }, key);
    assert.ok(correct ? stage > 1 : stage < 3);
  }
  await p.close();
});

await t("reviews: answers leave the queue and preserve stages", async () => {
  const p = await newPage();
  await go(p, "#/");
  await p.evaluate(() => {
    const s = { v: 1, settings: {}, lessons: {}, tests: {}, srs: {
      "v:n5-l1-v1": { s: 1, at: Date.now()-86400000, due: new Date().setHours(0,0,0,0), ok: 0, bad: 0 }, "k:日": { s: 3, at: Date.now()-86400000, due: new Date().setHours(0,0,0,0), ok: 2, bad: 0 }, "g:n5-l1-g1": { s: 5, at: Date.now()-86400000, due: new Date().setHours(0,0,0,0), ok: 4, bad: 0 },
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
  assert.equal(Object.values(st).filter(x=>x.due===null).length,3);
  assert.ok(st["v:n5-l2-v3"].due>Date.now());
  await p.close();
});

await t("checkpoint 1: all sections; listening has recorded audio and no script until the end", async () => {
  const p = await newPage();
  await go(p, "#/checkpoint/1");
  await p.click("text=Start the checkpoint");
  await p.locator(".timer").waitFor();
  // jump to the first listening question: a Play button, no script
  for (let k = 0; k < 80 && !(await p.locator(".listening").count()); k++) await p.click(".quiz-nav button:has-text('Next →')");
  assert.ok(await p.locator(".listening button:has-text('Play')").count() === 1, "play button");
  assert.equal(await p.locator(".script-box, .script").count(), 0, "no script before answering");
  await p.reload();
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

await t("N4 checkpoint 6: lessons 26-30 with its own reading and recorded listening", async () => {
  const p = await newPage();
  await go(p, "#/checkpoint/6");
  assert.match(await p.locator(".crumbs").first().innerText(), /N4/);
  await p.click("text=Start the checkpoint");
  await p.locator(".timer").waitFor();
  for (let k = 0; k < 80 && !(await p.locator(".listening").count()); k++) await p.click(".quiz-nav button:has-text('Next →')");
  assert.equal(await p.locator(".listening button:has-text('Play')").count(), 1, "play button");
  await p.reload();
  await p.click("text=Start the checkpoint");
  await p.locator(".timer").waitFor();
  await answerAll(p, true);
  const txt = await p.locator(".results").innerText();
  for (const s of ["Kanji", "Grammar", "Reading", "Listening"]) assert.match(txt, new RegExp(s));
  assert.match(txt, /lesson 31/i);
  const st = await p.evaluate(() => JSON.parse(localStorage.getItem("n5-progress")).tests);
  assert.equal(st.cp6.passed, true);
  for (const k of [7, 8, 9, 10]) {
    await go(p, `#/checkpoint/${k}`);
    await p.click("text=Start the checkpoint");
    await p.locator(".timer").waitFor();
    const total = Number((await p.locator(".count").innerText()).split("/")[1]);
    assert.equal(total, 39, `checkpoint ${k}: 5 kanji + 15 grammar + 10 reading + 9 listening`);
  }
  await p.close();
});

await t("JLPT mock exam: booklet with furigana, sections, official-style score report", async () => {
  const p = await newPage();
  await go(p, "#/mock");
  assert.equal(await p.locator(".path .node").count(), 6, "5 fixed exams + random");
  await p.click("a[href='#/mock/1']");
  await p.fill(".ticket input", "Test Candidate");
  await p.click("text=I'm ready");
  const counts = [];
  for (let s = 0; s < 3; s++) {
    await p.locator(".eq").first().waitFor();
    counts.push(await p.locator(".eq").count());
    const opts = p.locator(".opt[data-correct]");
    const n = await opts.count();
    // all right in sections 1–2; half right in listening
    for (let i = 0; i < n; i++) if (s < 2 || i % 2 === 0) await opts.nth(i).click();
    if (s === 0) {
      // no separate answer sheet; answers show in the booklet and the count
      assert.equal(await p.locator(".sheet").count(), 0);
      assert.equal(await p.locator(".opt.on").count(), n);
      assert.match(await p.locator(".exam-bar").innerText(), new RegExp(`${n}/${n} answered`));
      await p.locator(".eq .flag-btn").first().click();
      assert.equal(await p.locator(".flag-btn.on").count(), 1);
      // furigana over kanji, but not on the word whose reading is tested (もんだい1)
      const m1 = p.locator(".mondai").first();
      assert.equal(await m1.locator(".eq-prompt u ruby").count(), 0, "no furigana on the tested word");
      assert.ok(await m1.locator(".eq-prompt u").count() === 7, "tested word underlined");
      assert.ok(await p.locator(".mondai").nth(2).locator(".eq-prompt ruby").count() > 0, "furigana in もんだい3 sentences");
      // もんだい2: the kanji choices have no furigana
      assert.equal(await p.locator(".mondai").nth(1).locator(".opt ruby").count(), 0);
    }
    await p.click(".exam-bar button:has-text('Hand in')");
    if (s < 2) { await p.locator(".break h2").waitFor(); await p.click(`text=Start section ${s + 2}`); }
  }
  assert.deepEqual(counts, [21, 24, 24], "real N5 question counts");
  const txt = await p.locator(".report").innerText();
  assert.match(txt, /120 \/ 120/);
  assert.match(txt, /合格/);
  assert.match(txt, /Test Candidate/);
  assert.match(txt, /not an official JLPT result/, "the report says it is a practice estimate (register EX-02)");
  assert.match(txt, /文字・語彙\s*A/);
  const st = await p.evaluate(() => JSON.parse(localStorage.getItem("n5-progress")).tests["jlpt-n5-1"]);
  assert.equal(st.history.at(-1).lang, 120);
  assert.ok(st.history.at(-1).listen >= 25 && st.history.at(-1).listen <= 35, `listening about half: ${st.history.at(-1).listen}`);
  assert.equal(st.passed, true);
  // practise only the questions that were wrong (half of listening)
  const btnTxt = await p.locator("button:has-text('Practise your')").innerText();
  const wrong = Number(/(\d+) mistakes/.exec(btnTxt)[1]);
  assert.ok(wrong >= 8 && wrong <= 16, `wrong: ${wrong}`);
  await p.click("button:has-text('Practise your')");
  await p.locator(".eq").first().waitFor();
  assert.equal(await p.locator(".eq").count(), wrong, "only the missed questions");
  const again = p.locator(".opt[data-correct]");
  for (let i = 0; i < wrong; i++) await again.nth(i).click();
  await p.click(".exam-bar button:has-text('Hand in')");
  await p.locator(".result-hero").waitFor();
  assert.match(await p.locator(".result-hero").innerText(), new RegExp(`${wrong} / ${wrong} correct`));
  // the same exam number gives the same questions
  await p.reload();
  await p.locator("main h1").waitFor();
  await p.click("text=I'm ready");
  await p.locator(".eq").first().waitFor();
  const first = await p.locator(".eq").first().innerText();
  await p.reload();
  await p.locator("main h1").waitFor();
  await p.click("text=I'm ready");
  await p.locator(".eq").first().waitFor();
  assert.equal(await p.locator(".eq").first().innerText(), first);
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
  await p.locator("text=たべます").first().waitFor();
  await p.fill("input[type=search]", "食");
  await p.locator("h2:has-text('Kanji')").waitFor();
  await p.fill("input[type=search]", "zzzzqq");
  await p.locator("text=No results.").waitFor();
  await p.close();
});

await t("quiz results: the study link back to the same lesson page shows the words", async () => {
  const p = await newPage();
  await go(p, "#/lesson/1/vocab/1");
  await p.click("text=Take the quiz");
  await answerAll(p, false);
  const link = p.locator(".mistakes .study a.btn").first();
  assert.match(await link.innerText(), /Review lesson 1 words/);
  await link.click();
  await p.locator("ul.cards .card.word").first().waitFor();
  assert.equal(await p.locator(".results").count(), 0, "back on the word list");
  await p.close();
});

/** Answers one practice quiz whose end screen is custom: the first `right` questions correctly, the rest wrong. */
async function answerStage(p, right) {
  for (let n = 1; ; n++) {
    await p.locator(".q-card .choice").first().waitFor();
    if (n <= right) await p.locator(".q-card .choice[data-correct]").click();
    else await p.locator(".q-card .choice:not([data-correct])").first().click();
    const next = p.locator(".quiz-nav .next, .quiz-nav button:has-text('Next →')").first();
    const label = await next.innerText();
    await next.click();
    if (/See results/.test(label)) break;
  }
}

await t("mistake notebook: wrong answers are collected; two right answers clear them", async () => {
  const p = await newPage();
  await go(p, "#/lesson/1/vocab/1");
  await p.click("text=Take the quiz");
  await answerAll(p, false);
  const n = await p.evaluate(() => Object.keys(JSON.parse(localStorage.getItem("n5-progress")).mistakes || {}).length);
  assert.ok(n >= 3, `misses kept: ${n}`);
  await go(p, "#/reviews");
  await p.click("a.notebook-cta");
  await p.locator(".mistake-list .card.mistake").first().waitFor();
  assert.equal(await p.locator(".mistake-list .card.mistake").count(), n);
  assert.match(await p.locator(".mistake-list .card.mistake").first().innerText(), /Answer:/);
  for (const round of [1, 2]) {
    await p.click("button:has-text('Practise')");
    await answerStage(p, 99);
    await p.locator(".results h2").waitFor();
    if (round === 1) { assert.match(await p.locator(".results").innerText(), new RegExp(`${n} still in the notebook`)); await p.click("button:has-text('Practise again')"); }
  }
  assert.match(await p.locator(".results").innerText(), /notebook is empty/);
  await go(p, "#/");
  await go(p, "#/mistakes");
  await p.locator("main:has-text('No mistakes to practise')").waitFor();
  await p.close();
});

await t("import: local lookup, private quiz, saved text and personal reviews", async () => {
  const p = await newPage();
  await go(p,"#/import");
  const text = "わたしは学校へ行きます。ミラポンです。";
  await p.fill("textarea",text);
  await p.click("text=Find course words");
  await p.waitForSelector("main button.w");
  await p.waitForSelector("main button:has-text('Add to reviews')");
  assert.equal(await p.locator("text=Make AI practice").count(),0);
  await p.addInitScript(() => {
    globalThis.__N5_AI__ = () => ({ level_estimate:"N5",summary_en:"A new word",
      words:[{ surface:"ミラポン",dictionary_form:"ミラポン",reading:"ミラポン",meaning_en:"a nickname" }],
      questions:Array.from({length:5},(_,i)=>({q:"Question " + i,choices:["a","b","c","d"],answer:0,why:"From the passage"})) });
  });
  await p.reload();
  await p.fill("textarea",text);
  await p.click("button:has-text('Make AI practice')");
  await p.click("text=Save personal card");
  await answerAll(p);
  assert.match(await p.locator(".results").innerText(),/100%/);
  assert.ok(!await p.evaluate(t=>JSON.stringify(localStorage).includes(t),text));
  await p.click("button:has-text('Save passage')");
  await p.waitForSelector("text=Passage saved.");
  await p.evaluate(async () => {
    const s = await import("./app/js/store.js");
    const key = Object.keys(s.get().srs).find(k => k.startsWith("c:"));
    s.get().srs[key].at = Date.now()-86400000;
    s.get().srs[key].due = new Date().setHours(0,0,0,0); s.save();
  });
  await go(p,"#/reviews");
  await p.click("text=Start reviews");
  await p.waitForSelector(".q-card:has-text('ミラポン')");
  await answerAll(p);
  await go(p,"#/import");
  await p.waitForSelector("text=Saved passages");
  await p.close();
});

await t("weekly coach: anonymous AI plan once, checked tasks persist", async () => {
  const p = await newPage();
  await p.addInitScript(() => {
    globalThis.__N5_AI__ = ({ turns }) => {
      const { base } = JSON.parse(turns[0].text);
      localStorage.setItem("coach-calls", String(Number(localStorage.getItem("coach-calls"))+1));
      return { message:"Keep a gentle pace", tasks:base.tasks };
    };
  });
  await go(p,"#/progress");
  assert.equal(await p.locator(".weekly-coach input").count(),3);
  await p.click("text=Show all (5)");
  assert.equal(await p.locator(".weekly-coach input").count(),5);
  await p.click("text=Show less");
  await p.click("text=Personalize with AI");
  await p.waitForSelector("text=Keep a gentle pace");
  await p.locator(".weekly-coach input").first().check();
  await p.reload();
  await p.waitForSelector("text=Keep a gentle pace");
  assert.ok(await p.locator(".weekly-coach input").first().isChecked());
  assert.equal(await p.evaluate(()=>localStorage.getItem("coach-calls")),"1");
  await p.close();
});

await t("pronunciation: compare injected buffers with and without recognition", async () => {
  const p = await newPage();
  await p.addInitScript(() => {
    let count = 0;
    globalThis.__N5_RECORDING__ = line => {
      const tone = hz => ({ sampleRate: 8000, getChannelData: () =>
        Float32Array.from({ length: 8000 }, (_,i) => 0.6*Math.sin(2*Math.PI*hz*i/8000)) });
      return { sample: tone(220), reference: tone(110), heard: count++ ? "" : line.kana };
    };
  });
  await go(p,"#/lesson/1/speak");
  await p.click("text=Pronunciation score");
  for (const count of [3,2]) {
    await p.click("button:has-text('Record'):visible");
    await p.waitForSelector(".pitch-result mark");
    assert.equal(await p.locator(".pitch-result [role=progressbar]").count(),count);
    assert.ok(await p.locator(".pitch-result canvas").isVisible());
    assert.match(await p.locator(".pitch-result").innerText(),/Pitch.*%/);
  }
  await p.close();
});

await t("speaking practice: listen, say it, see the match; summary; works only with speech recognition", async () => {
  const p = await newPage();
  await p.addInitScript(() => { globalThis.__N5_LISTEN__ = () => (globalThis.__N5_SAY_WRONG__ ? "おはようございます" : document.querySelector(".speak-ja").textContent); });
  await go(p, "#/lesson/3");
  await p.click("a:has-text('Speaking practice')");
  await p.locator(".speak-card .speak-ja").waitFor();
  const total = Number((await p.locator(".speak-card .count").innerText()).match(/\/ (\d+)/)[1]);
  assert.ok(total >= 3);
  await p.click("button:has-text('Say it')");
  await p.locator(".speak-score.ok:has-text('100%')").waitFor();
  await p.click("button:has-text('Next sentence')");
  await p.evaluate(() => { globalThis.__N5_SAY_WRONG__ = true; });
  await p.click("button:has-text('Say it')");
  await p.locator(".speak-score.bad").waitFor();
  for (let i = 2; i < total; i++) await p.click("button:has-text('Skip')");
  await p.evaluate(() => { globalThis.__N5_SAY_WRONG__ = false; });
  await p.click("button:has-text('Say it')");
  await p.click("button:has-text('See results')");
  await p.locator(".speak-summary h2:has-text('Average match')").waitFor();
  assert.equal(await p.locator(".speak-list li").count(), total);
  await go(p, "#/lesson/3");
  assert.match(await p.locator("a.speak-card-link").innerText(), /\d+%/);
  await p.close();
  const q = await newPage();
  await q.addInitScript(() => { window.SpeechRecognition = undefined; window.webkitSpeechRecognition = undefined; }); // like Firefox
  await go(q, "#/lesson/3/speak");
  await q.locator("main .notice:has-text('speech recognition')").waitFor();
  await q.close();
});

await t("settings: script choice, export and import round-trip, reset", async () => {
  const p = await newPage({ acceptDownloads: true });
  await go(p, "#/lesson/1/vocab/1");
  await p.click("text=Take the quiz");
  await answerAll(p, true);
  await go(p, "#/settings");
  await p.selectOption("select[aria-describedby=script-help]", "kanji");
  const [dl] = await Promise.all([p.waitForEvent("download"), p.click("text=Export progress")]);
  const file = await dl.path();
  await p.click("text=Reset all progress");
  await go(p, "#/");
  assert.equal(await p.evaluate(() => Object.keys(JSON.parse(localStorage.getItem("n5-progress")).srs).length), 0);
  assert.equal(await p.evaluate(() => JSON.parse(localStorage.getItem("n5-progress")).settings.script), "kanji", "settings kept on reset");
  await go(p, "#/settings");
  await p.setInputFiles("input[type=file]", file);
  await p.waitForFunction(() => Object.keys(JSON.parse(localStorage.getItem("n5-progress")).srs).length > 0);
  await go(p, "#/lesson/3/grammar/n5-l3-g1");
  assert.equal(await p.locator(".examples .kana").count(), 0, "kana hidden");
  assert.match(await p.locator(".examples .ja").first().innerText(), /[\u4e00-\u9fff]/, "kanji shown");
  await p.close();
});

await t("kana mode (default): vocab, grammar and lesson test show no kanji", async () => {
  const p = await newPage();
  const KANJI = /[\u4e00-\u9fff]/;
  const jpText = () => p.$$eval("main [lang=ja]", (els) => els.filter((e) => !e.closest(".kanji-only")).map((e) => e.textContent).join(" "));
  await go(p, "#/lesson/6/vocab/1");
  assert.doesNotMatch(await jpText(), KANJI);
  await go(p, "#/lesson/6/grammar/n5-l6-g1");
  assert.doesNotMatch(await jpText(), KANJI);
  await go(p, "#/lesson/6/test");
  await p.click("text=Start the test");
  for (let i = 0; i < 5; i++) {
    await p.locator(".q-card .choice").first().waitFor();
    assert.doesNotMatch(await p.locator(".q-card").innerText(), KANJI);
    await p.locator(".q-card .choice[data-correct]").click();
    await p.locator(".quiz-nav button:has-text('Next →')").first().click();
  }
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
  for (const h of ["#/", "#/n5", "#/kana/h/1", "#/kana/k", "#/lesson/5/vocab/1", "#/lesson/5/grammar/n5-l5-g1", "#/lesson/5/kanji", "#/mock"]) {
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

await t("tablet layout has no horizontal scroll, including the new pages", async () => {
  const p = await newPage({ viewport: { width: 768, height: 1024 }, hasTouch: true });
  for (const h of ["#/", "#/n5", "#/progress", "#/settings", "#/search", "#/styleguide", "#/lesson/3", "#/kana"]) {
    await go(p, h);
    const over = await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    assert.ok(over <= 0, `${h} overflows by ${over}px`);
  }
  // phones and tablets get the bottom tab bar, not the sidebar
  assert.ok(await p.locator(".rail .site-nav a[href='#/progress']").isVisible());
  assert.equal(await p.locator(".site-nav a[href='#/settings']").isVisible(), false);
  await p.close();
});

await t("progress dashboard: empty state, then charts with tooltips and table views", async () => {
  const p = await newPage();
  await go(p, "#/progress");
  assert.match(await p.locator("main").innerText(), /Nothing here yet/);
  await p.evaluate(() => {
    const d = new Date(); const day = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    localStorage.setItem("n5-progress", JSON.stringify({ v: 1, settings: {}, tests: { cp1: { best: 84, passed: true, history: [] } },
      lessons: { 1: { done: { goal: true, test: true, ktest: true }, scores: { test: 95, ktest: 92 } }, 2: { done: { goal: true }, scores: {} } },
      srs: { "v:n5-l1-v1": { s: 1, at: Date.now()-86400000, due: new Date().setHours(0,0,0,0), ok: 0, bad: 0 }, "v:n5-l1-v2": { s: 9, due: null, ok: 8, bad: 0 } }, activity: { [day]: 12 } }));
  });
  await p.reload();
  await p.locator(".heat").waitFor();
  assert.equal(await p.locator(".heat .cell.l2.today").count(), 1, "today's 12 actions are level 2");
  assert.equal(await p.locator(".mastery a").count(), 25);
  assert.equal(await p.locator(".mastery a.mastered").count(), 1);
  assert.equal(await p.locator(".mastery a.started").count(), 1);
  assert.equal(await p.locator(".seg-bar > span").count(), 2, "new and mastered stages");
  await p.locator(".heat .cell.today").focus();
  assert.match(await p.locator(".viz-tip.on").innerText(), /12 study actions/);
  assert.equal(await p.locator("details.table-view").count(), 3);
  assert.match(await p.locator(".meters").innerText(), /84%/);
  await p.close();
});

await t("N4 mock exam: real N4 counts, usage questions, N4 pass mark, drills", async () => {
  const p = await newPage();
  await go(p, "#/n4/mock");
  assert.equal(await p.locator(".path .node").count(), 6, "5 fixed exams + random");
  assert.match(await p.locator("main").innerText(), /90 or more/);
  // mocks 2–5 build full-size exams with their own questions (reading and listening partly borrowed from the checkpoints)
  const firstQ = [];
  for (const m of [2, 5]) {
    await go(p, `#/n4/mock/${m}`);
    await p.click("text=I'm ready");
    await p.locator(".eq").first().waitFor();
    assert.equal(await p.locator(".eq").count(), 28, `mock ${m}: N4 vocabulary has 28 questions`);
    firstQ.push(await p.locator(".eq").first().innerText());
  }
  assert.notEqual(firstQ[0], firstQ[1], "different mocks ask different questions");
  await go(p, "#/n4/mock");
  await p.click("a[href='#/n4/mock/1']");
  assert.match(await p.locator(".ticket").innerText(), /N4/);
  await p.click("text=I'm ready");
  const counts = [];
  for (let s = 0; s < 3; s++) {
    await p.locator(".eq").first().waitFor();
    counts.push(await p.locator(".eq").count());
    if (s === 0) assert.equal(await p.locator(".mondai").count(), 5, "vocabulary has もんだい1–5 (5 = usage)");
    assert.equal(await p.locator(".exam ruby, .eq ruby, .passage ruby").count(), 0, "N4 booklet: kanji only, no furigana");
    assert.ok(s === 2 || /[一-鿿]/.test(await p.locator(".eq").first().innerText()), "N4 booklet uses kanji");
    const opts = p.locator(".opt[data-correct]");
    const n = await opts.count();
    for (let i = 0; i < n; i++) await opts.nth(i).click();
    await p.click(".exam-bar button:has-text('Hand in')");
    if (s < 2) { await p.locator(".break h2").waitFor(); await p.click(`text=Start section ${s + 2}`); }
  }
  assert.equal(counts[0], 28, "N4 vocabulary: 7 + 5 + 8 + 4 + 4");
  assert.ok(counts[1] >= 28 && counts[1] <= 30, `N4 grammar & reading: ${counts[1]}`);
  assert.equal(counts[2], 28, "N4 listening: 8 + 7 + 5 + 8");
  const txt = await p.locator(".report").innerText();
  assert.match(txt, /180 \/ 180/);
  assert.match(txt, /合格点 90/);
  assert.match(txt, /not an official JLPT result/);
  const st = await p.evaluate(() => JSON.parse(localStorage.getItem("n5-progress")).tests["jlpt-n4-1"]);
  assert.equal(st.passed, true);
  await go(p, "#/n4/mock/drill/usage");
  await p.click("text=Start the drill");
  await p.locator(".eq").first().waitFor();
  assert.equal(await p.locator(".eq").count(), 6);
  await p.close();
});

await t("listening pictures: every もんだい1 question in the N5 and N4 sets has a picture for each choice", async () => {
  const p = await newPage();
  await go(p, "#/");
  const missing = await p.evaluate(async () => {
    const P = await import("./app/js/pictures.js");
    const sets = { n5: ["mock-1", "mock-2", "mock-3", "mock-4", "mock-5", "checkpoint-1", "checkpoint-2", "checkpoint-3", "checkpoint-4", "checkpoint-5"], n4: ["mock-1", "checkpoint-6", "checkpoint-7", "checkpoint-8", "checkpoint-9", "checkpoint-10"] };
    const out = [];
    for (const [lv, files] of Object.entries(sets)) for (const f of files) {
      const d = await (await fetch(`data/${lv}/listening/${f}.json`)).json();
      for (const it of d.items.filter((i) => i.type === "task")) if (!P.choicePanel(it.choices.map((c) => c.ja ?? c), it.question?.ja || "")) out.push(it.id);
    }
    return out;
  });
  assert.deepEqual(missing, []);
  await p.close();
});

await t("leaving an exam by Home or Back brings the sidebar back", async () => {
  const p = await newPage();
  for (const how of ["home", "back"]) {
    await go(p, "#/n5");
    await go(p, "#/mock/1");
    await p.click("text=I'm ready");
    await p.locator(".eq").first().waitFor();
    assert.ok(await p.evaluate(() => document.body.classList.contains("in-exam")), "exam mode hides the sidebar");
    await p.evaluate(async () => (await import("./app/js/lookup.js")).enhance(document.querySelector("main")));
    assert.equal(await p.locator("body.in-exam button.w").count(), 0, "no dictionary controls during a mock");
    if (how === "home") await p.evaluate(() => { location.hash = "#/"; });
    else await p.goBack();
    await p.locator("main h1").first().waitFor();
    await p.waitForFunction(() => !document.body.classList.contains("in-exam"));
    if ((p.viewportSize()?.width ?? 1280) >= 1024) assert.ok(await p.locator(".rail").isVisible(), `sidebar is back after ${how}`);
  }
  await p.close();
});

await t("mock exam listening: one recorded audio for the whole section, no scripts, no per-question play buttons", async () => {
  const p = await newPage();
  // Record which audio files are fetched, and make playback finish at once.
  await p.context().addInitScript(() => {
    globalThis.__played = [];
    const f = window.fetch;
    window.fetch = (u, o) => { if (String(u).includes("audio/listening/")) globalThis.__played.push(String(u).split("/").pop()); return f(u, o); };
    HTMLMediaElement.prototype.play = function () { setTimeout(() => this.dispatchEvent(new Event("ended")), 5); return Promise.resolve(); };
  });
  await go(p, "#/mock/2");
  await p.click("text=I'm ready");
  for (let s = 0; s < 2; s++) {
    await p.locator(".eq").first().waitFor();
    await p.click(".exam-bar button:has-text('Hand in')");
    await p.click(`text=Start section ${s + 2}`);
  }
  await p.locator(".audio-deck").waitFor();
  assert.equal(await p.locator(".audio-deck").count(), 1, "one audio player for the section");
  assert.equal(await p.locator(".eq button:has-text('Play')").count(), 0, "no per-question play buttons");
  assert.equal(await p.locator(".listen-box, .script, .script-box").count(), 0, "no scripts during the test");
  // もんだい3–4 choices are heard, not printed
  assert.equal((await p.locator("#s3-4-0 .opt").first().innerText()).trim(), "①");
  // like the paper: an instruction box and a player for each もんだい, pictures for もんだい1–3, none for もんだい4
  assert.equal(await p.locator(".mondai .m-box").count(), 4);
  assert.equal(await p.locator(".m-player").count(), 4);
  for (const [k, n] of [[0, 7], [1, 6]]) assert.equal(await p.locator(".mondai").nth(k).locator(".pic-panel").count(), n, `a picture panel for every もんだい${k + 1} question`);
  assert.equal(await p.locator(".pic-panel").first().locator(".pic-cell-box svg").count(), 4, "2×2 numbered pictures");
  assert.equal(await p.locator(".mondai").nth(2).locator(".scene-box svg.scene").count(), 5, "a scene for each もんだい3 question");
  assert.equal(await p.locator(".mondai").nth(3).locator(".pic-panel, .scene-box").count(), 0, "もんだい4 has no pictures");
  // numbering starts again in each もんだい, and the navigator shows 7/6/5/6
  assert.equal((await p.locator("#s3-2-0 .eq-no").innerText()).trim(), "1");
  assert.deepEqual(await p.locator(".q-nav-m").evaluateAll((ms) => ms.map((m) => m.querySelectorAll("button").length)), [7, 6, 5, 6]);
  await p.locator("#s3-1-0 .opt").first().click();
  assert.equal(await p.locator(".q-nav-b button.done").count(), 1, "answered questions are filled in the navigator");
  // it starts by itself and moves through the questions in order
  await p.waitForFunction(() => globalThis.__played.includes("ban-1.mp3"), null, { timeout: 8000 });
  assert.equal(await p.evaluate(() => globalThis.__played[0]), "mondai-task.mp3");
  // mock 2 has its own conversations, not the checkpoints'
  const items = await p.evaluate(() => [...new Set(globalThis.__played.filter((f) => f.startsWith("n5-")))]);
  assert.equal(items.length, 24, "24 conversations");
  assert.ok(items.every((f) => f.startsWith("n5-mock2-")), `only mock 2's own: ${items.filter((f) => !f.startsWith("n5-mock2-"))}`);
  await p.locator(".eq.now#s3-1-0").waitFor();
  assert.match(await p.locator(".m-player[data-m='1']").innerText(), /1ばん/);
  // the files exist
  for (const f of ["mondai-task", "ban-1", "n5-mock1-l1", "n5-cp1-l1"]) {
    const r = await p.request.get(`${BASE}audio/listening/${f}.mp3`);
    assert.equal(r.status(), 200, f);
  }
  await p.close();
});

await t("mock exam: a refresh resumes where you left off; missing audio is announced; report a question", async () => {
  const p = await newPage();
  await p.context().addInitScript(() => { HTMLMediaElement.prototype.play = function () { setTimeout(() => this.dispatchEvent(new Event("ended")), 5); return Promise.resolve(); }; });
  await p.route("**/audio/listening/ban-2.mp3", (r) => r.fulfill({ status: 404, body: "" }));
  await go(p, "#/mock/3");
  await p.click("text=I'm ready");
  await p.locator(".eq").first().waitFor();
  const opts = p.locator(".opt[data-correct]");
  for (let i = 0; i < 3; i++) await opts.nth(i).click();
  const ids = await p.locator(".opt.on").evaluateAll((os) => os.map((o) => o.closest("[data-q]").dataset.q));
  await p.reload();
  await p.locator("text=Resume where you left off?").waitFor();
  assert.match(await p.locator(".resume").innerText(), /section 1 of 3 with 3 answers/);
  await p.click("button:has-text('Resume where you left off')");
  await p.locator(".eq").first().waitFor();
  assert.deepEqual(await p.locator(".opt.on").evaluateAll((os) => os.map((o) => o.closest("[data-q]").dataset.q)), ids, "answers kept");
  assert.match(await p.locator(".exam-bar").innerText(), /3\/\d+ answered/);
  // section 2 after a refresh on the break screen
  await p.click(".exam-bar button:has-text('Hand in')");
  await p.locator(".break h2").waitFor();
  await p.reload();
  await p.click("button:has-text('Resume where you left off')");
  await p.locator(".break h2:has-text('Section 1 handed in')").waitFor();
  await p.click("text=Start section 2");
  await p.locator(".eq").first().waitFor();
  await p.click(".exam-bar button:has-text('Hand in')");
  await p.click("text=Start section 3");
  // listening: a clip that didn't download is announced before the recording starts
  await p.locator("text=Some audio couldn't load").waitFor();
  await p.click("button:has-text('Start anyway')");
  await p.click(".exam-bar button:has-text('Hand in')");
  await p.locator(".report").waitFor();
  assert.equal(await p.evaluate(() => Object.keys(sessionStorage).filter((k) => k.startsWith("n5-exam-")).length), 0, "nothing left to resume after handing in");
  await p.locator("details.review-sec").first().evaluate((d) => { d.open = true; });
  const href = await p.locator(".report-q a").first().getAttribute("href");
  assert.match(href, /^https:\/\/github\.com\/jeshnavvelagapudi07\/n5\/issues\/new\?title=Problem\+in\+/);
  for (let i = errors.length - 1; i >= 0; i--) if (/status of 404/.test(errors[i])) errors.splice(i, 1);
  await p.close();
});

await t("exam goal: pick a JLPT date, see the countdown and pace; install row in settings", async () => {
  const p = await newPage();
  await go(p, "#/progress");
  const card = p.locator(".card.plan");
  await card.locator("button:has-text('JLPT N5')").click();
  await card.locator("text=When is your JLPT N5?").waitFor();
  await card.locator(".row button").first().click();
  await card.locator(".plan-count").waitFor();
  const days = Number(await card.locator(".plan-count .n").innerText());
  assert.ok(days > 0 && days < 400, `days left: ${days}`);
  assert.equal(await card.locator(".plan-body").isVisible(), false);
  await card.locator(".goal-strip button[aria-expanded=false]").click();
  assert.match(await card.innerText(), /Pace: (about \d+ lessons a day|1 lesson a day|1 lesson every \d+ days) \((\d+|less than 1) a week\)/);
  assert.match(await card.innerText(), /to JLPT N5 ·/i);
  // without the AI the plan is an even pace through the 25 lessons
  await card.locator(".study-plan").waitFor();
  assert.match(await card.innerText(), /This week: lessons? 1/);
  assert.match(await card.innerText(), /An even pace/);
  assert.match(await card.innerText(), /Prediction: Pass a lesson or two/, "without history there is no pace to predict from yet");
  const saved = await p.evaluate(() => JSON.parse(localStorage.getItem("n5-progress")).settings.examDate);
  assert.match(saved, /^\d{4}-\d{2}-\d{2}$/);
  // the setting shows the same date and can clear it
  await go(p, "#/settings");
  assert.equal(await p.inputValue("input[aria-label='JLPT exam date']"), saved);
  await p.fill("input[aria-label='JLPT exam date']", "");
  await p.locator("input[aria-label='JLPT exam date']").dispatchEvent("change");
  assert.ok(await p.locator(".set-row:has-text('Install the app')").isVisible());
  await go(p, "#/progress");
  await p.locator(".card.plan .plan-ico").waitFor();
  await p.close();
});

await t("exam goal: N4 with 12 lessons studied before; the AI plans once and the plan is kept until the goal changes", async () => {
  const p = await newPage();
  await p.context().addInitScript(() => {
    globalThis.__aiCalls = [];
    globalThis.__N5_AI__ = async ({ system, turns, schema }) => {
      const text = turns[0].text;
      globalThis.__aiCalls.push(text);
      const left = [...text.matchAll(/^- (\d+):/gm)].map((m) => Number(m[1]));
      const weeks = [];
      for (let i = 0; i < left.length; i += 3) weeks.push({ lessons: left.slice(i, i + 3), focus: `Focus ${weeks.length + 1}` });
      return { prediction: "At your pace you would finish by May 1: on track.", summary: "You are off to a strong start.", weeks, mocks: "Two mock exams a week.", tips: ["Keep reviews short."] };
    };
  });
  // lessons studied elsewhere are set in Settings (the goal card asks only for the level and the date)
  await go(p, "#/settings");
  await p.locator("select[aria-label='Lessons studied before']").selectOption("12");
  await go(p, "#/progress");
  const card = p.locator(".card.plan");
  assert.equal(await card.locator("select").count(), 0, "no 'studied before' question on the goal card");
  await card.locator("button:has-text('JLPT N4')").click();
  await card.locator(".row button").first().click();
  await card.locator(".goal-strip button[aria-expanded=false]").click();
  await card.locator(".study-plan").waitFor();
  const txt = await card.innerText();
  assert.match(txt, /to JLPT N4 ·/i);
  assert.match(txt, /the 38 left/, "50 lessons for N4, less the 12 studied before");
  assert.match(txt, /Prediction: At your pace you would finish by May 1: on track\./);
  assert.match(txt, /You are off to a strong start\./);
  assert.match(txt, /This week: lessons 13–15 · Focus 1/);
  assert.match(txt, /Planned by AI/);
  const asked = await p.evaluate(() => globalThis.__aiCalls);
  assert.equal(asked.length, 1);
  assert.match(asked[0], /Pace so far on this site: 0 lessons passed/, "the AI gets the learner's own pace");
  assert.match(asked[0], /studied before joining: up to lesson 12/);
  assert.match(asked[0], /^- 13: /m, "the AI gets the lessons left");
  assert.doesNotMatch(asked[0], /^- 12: /m, "and not the ones studied before");
  // lessons 1–12 count as studied before, and the next lesson is 13
  await go(p, "#/n5");
  assert.equal(await p.locator(".node.skipped").count(), 12);
  assert.match(await p.locator(".node.skipped").first().innerText(), /Studied before/);
  assert.match(await p.locator(".card.next").innerText(), /Lesson 13/);
  // a reload keeps the plan without asking the AI again
  await go(p, "#/progress");
  await p.reload();
  await p.locator("main h1").first().waitFor();
  await card.locator(".goal-strip button[aria-expanded=false]").click();
  await card.locator(".study-plan").waitFor();
  assert.equal(await p.evaluate(() => globalThis.__aiCalls.length), 0, "the plan is reused (calls counted since reload)");
  // asking for a new plan asks again; so does changing the goal
  await card.locator("button:has-text('Make a new plan')").click();
  await p.waitForFunction(() => globalThis.__aiCalls.length === 1);
  await card.locator("button:has-text('Make a new plan')").waitFor();
  await card.locator("button:has-text('Change goal')").click();
  await card.locator(".row button").nth(1).click();
  await card.locator(".goal-strip button[aria-expanded=false]").click();
  await card.locator(".study-plan").waitFor();
  await p.waitForFunction(() => globalThis.__aiCalls.length === 2);
  // an answer that drops a lesson isn't used: the even pace is
  await p.evaluate(() => { globalThis.__N5_AI__ = async () => ({ summary: "x", weeks: [{ lessons: [13], focus: "" }], mocks: "", tips: [] }); });
  await card.locator("button:has-text('Make a new plan')").click();
  await card.locator("text=An even pace").waitFor();
  await p.close();
});

await t("drills: every もんだい type builds; a drill is scored with explanations", async () => {
  const p = await newPage();
  await go(p, "#/mock");
  assert.equal(await p.locator(".card.drill").count(), 14, "one drill per もんだい type");
  const expect = { kreading: 10, ortho: 10, context: 10, paraphrase: 6, grammar: 12, order: 6, task: 7, point: 6, expression: 5, response: 6 };
  for (const kind of ["kreading", "ortho", "context", "paraphrase", "grammar", "order", "text-grammar", "short", "mid", "info", "task", "point", "expression", "response"]) {
    await go(p, `#/mock/drill/${kind}`);
    await p.click("text=Start the drill");
    await p.locator(".eq").first().waitFor();
    const n = await p.locator(".eq").count();
    if (expect[kind]) assert.equal(n, expect[kind], `${kind}: ${n} questions`);
    else assert.ok(n >= 4, `${kind}: ${n} questions`); // reading: questions per passage vary
    assert.equal(await p.locator(".mondai").count(), 1);
  }
  // answer the last one (response) right and hand in
  const opts = p.locator(".opt[data-correct]");
  for (let i = 0; i < await opts.count(); i++) await opts.nth(i).click();
  await p.click(".exam-bar button:has-text('Hand in')");
  await p.locator(".result-hero").waitFor();
  assert.match(await p.locator(".result-hero").innerText(), /6 \/ 6 correct/);
  assert.ok(await p.locator(".review-sec[open] .why").count() > 0, "explanations shown");
  assert.equal(await p.evaluate(() => JSON.parse(localStorage.getItem("n5-progress")).drills.response), 100);
  await p.click("text=Another set");
  await p.locator("text=Start the drill").waitFor();
  await p.close();
});

await t("stroke order: kanji and kana cards draw the strokes in order", async () => {
  const p = await newPage();
  await go(p, "#/lesson/5/kanji");
  const card = p.locator(".card.kanji").first();
  const n = Number(/(\d+) stroke/.exec(await card.locator(".sub").first().innerText())[1]);
  await card.locator(".so-btn").click();
  await card.locator(".so-svg").waitFor();
  assert.equal(await card.locator(".so-ink path").count(), n, "one path per stroke");
  assert.equal(await card.locator(".so-nums text").count(), n, "numbered");
  await go(p, "#/kana/h/1");
  await p.locator(".kana-card .so-btn").first().click();
  assert.equal(await p.locator(".kana-card .so-ink path").count(), 3, "あ has 3 strokes");
  await p.close();
});

await t("theme: settings switch to dark, style guide renders", async () => {
  const p = await newPage();
  await go(p, "#/settings");
  await p.locator(".seg-opt:has-text('Dark')").click();
  await p.waitForFunction(() => document.documentElement.dataset.theme === "dark");
  assert.equal(await p.evaluate(() => JSON.parse(localStorage.getItem("n5-progress")).settings.theme), "dark");
  await p.reload();
  assert.equal(await p.evaluate(() => document.documentElement.dataset.theme), "dark", "theme applied before first paint");
  await go(p, "#/styleguide");
  assert.ok(await p.locator(".sg-swatch").count() >= 8);
  await p.click("text=Show a toast");
  await p.locator(".toast").waitFor();
  await p.close();
});

/** A browser context with accounts switched on, talking to a fake Firebase. */
function fakeFirebase({ autoVerify = true } = {}) {
  const appcheck = { exchanges: [], firestore: [], urls: [] };
  const admin = { uid: null, stats: null };
  const users = {}, docs = {}, flaky = { gets: 0 }, writes = { n: 0 }, reminds = {}, calls = [], codes = {}, google = { email: "gina@example.com", name: "Gina" };
  const cors = { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "*" };
  const json = (route, status, body) => route.fulfill({ status, headers: { ...cors, "content-type": "application/json" }, body: JSON.stringify(body) });
  const session = (u) => ({ localId: u.uid, email: u.email, displayName: u.name, idToken: `tok-${u.uid}`, refreshToken: "r", expiresIn: "3600" });
  const fail = (route, message) => json(route, 400, { error: { message } });
  async function handle(route) {
    const req = route.request(), url = new URL(req.url());
    if (req.method() === "OPTIONS") return route.fulfill({ status: 204, headers: cors });
    const body = req.postData() ? JSON.parse(req.postData()) : {};
    if (url.host === "identitytoolkit.googleapis.com") {
      const op = url.pathname.split(":").pop();
      if (op === "signUp") {
        if (users[body.email]) return fail(route, "EMAIL_EXISTS");
        const u = users[body.email] = { uid: `u${Object.keys(users).length + 1}`, email: body.email, password: body.password, name: "", createdAt: Date.now() };
        return json(route, 200, session(u));
      }
      if (op === "signInWithPassword") {
        const u = users[body.email];
        return u && u.password === body.password ? json(route, 200, session(u)) : fail(route, "INVALID_LOGIN_CREDENTIALS");
      }
      calls.push({ op, ...body });
      const byToken = (t) => Object.values(users).find((u) => `tok-${u.uid}` === t);
      if (op === "update") {
        if (body.oobCode) {
          const c = codes[body.oobCode];
          if (!c) return fail(route, "INVALID_OOB_CODE");
          delete codes[body.oobCode];
          if (c.type === "VERIFY_EMAIL") users[c.email].verified = true;
          return json(route, 200, { email: c.email });
        }
        const u = byToken(body.idToken);
        if (!u) return fail(route, "INVALID_ID_TOKEN");
        if (body.displayName !== undefined) u.name = body.displayName;
        if (body.password) { u.password = body.password; return json(route, 200, session(u)); }
        return json(route, 200, {});
      }
      if (op === "sendOobCode") {
        const code = `code${Object.keys(codes).length + 1}`;
        const email = body.email || byToken(body.idToken)?.email;
        codes[code] = { type: body.requestType, email, newEmail: body.newEmail };
        if (autoVerify && body.requestType === "VERIFY_EMAIL") users[email].verified = true; // as if they clicked it at once
        return json(route, 200, { email });
      }
      if (op === "lookup") {
        const u = byToken(body.idToken);
        return json(route, 200, { users: [{ email: u.email, emailVerified: !!u.verified, createdAt: String(u.createdAt || 0), providerUserInfo: [...(u.password ? [{ providerId: "password" }] : []), ...(u.google ? [{ providerId: "google.com" }] : [])] }] });
      }
      if (op === "resetPassword") {
        const c = codes[body.oobCode];
        if (!c || c.type !== "PASSWORD_RESET") return fail(route, "INVALID_OOB_CODE");
        if (body.newPassword) { users[c.email].password = body.newPassword; delete codes[body.oobCode]; }
        return json(route, 200, { email: c.email, requestType: "PASSWORD_RESET" });
      }
      if (op === "signInWithIdp") {
        const g = JSON.parse(Buffer.from(new URLSearchParams(body.postBody).get("id_token").split(".")[1], "base64url").toString());
        if (body.idToken) { const u = byToken(body.idToken); u.google = true; return json(route, 200, session(u)); }
        const u = users[g.email];
        if (u && !u.google) return json(route, 200, { needConfirmation: true, email: g.email });
        if (u) return json(route, 200, session(u));
        const n = users[g.email] = { uid: `u${Object.keys(users).length + 1}`, email: g.email, name: g.name, google: true, verified: true };
        return json(route, 200, { ...session(n), displayName: g.name, isNewUser: true });
      }
      if (op === "delete") {
        const email = Object.keys(users).find((e) => `tok-${users[e].uid}` === body.idToken);
        if (!email) return fail(route, "INVALID_ID_TOKEN");
        delete users[email];
        return json(route, 200, {});
      }
    }
    if (url.host === "firebaseappcheck.googleapis.com") {
      appcheck.exchanges.push(body.recaptchaV3Token ?? body.recaptchaEnterpriseToken);
      appcheck.urls.push(url.pathname.split(":").pop());
      if (appcheck.fail) return json(route, 400, { error: { code: 400, message: "App not registered", status: "FAILED_PRECONDITION" } });
      return json(route, 200, { token: "ac-token-1", ttl: "3600s" });
    }
    if (url.host === "firestore.googleapis.com") appcheck.firestore.push(req.headers()["x-firebase-appcheck"] || null);
    if (url.host === "firestore.googleapis.com" && url.pathname.endsWith(":commit")) {
      // Like Firestore: a write with a precondition fails if the document has changed (or exists) since.
      const w = body.writes[0];
      const uid = w.update.name.split("/").pop();
      if (w.update.name.includes("/remind/")) {
        if (req.headers().authorization !== `Bearer tok-${uid}`) return json(route, 403, { error: { status: "PERMISSION_DENIED" } });
        const plain = (v) => ("booleanValue" in v ? v.booleanValue : "integerValue" in v ? Number(v.integerValue) : "mapValue" in v ? Object.fromEntries(Object.entries(v.mapValue.fields || {}).map(([k, x]) => [k, plain(x)])) : v.stringValue);
        const r = reminds[uid] ||= { subs: {} };
        for (const path of w.updateMask.fieldPaths) {
          const [top, sub] = path.split(".");
          if (sub) { const v = w.update.fields[top]?.mapValue?.fields?.[sub]; if (v) r.subs[sub] = plain(v); else delete r.subs[sub]; }
          else r[top] = plain(w.update.fields[top]);
        }
        return json(route, 200, { writeResults: [{ updateTime: new Date().toISOString() }] });
      }
      if (req.headers().authorization !== `Bearer tok-${uid}`) return json(route, 403, { error: { status: "PERMISSION_DENIED", message: "Missing or insufficient permissions." } });
      const cur = docs[uid];
      // Like the rules: one save every 10 seconds per learner (checked before the version).
      if (cur?.atMs && Date.now() - cur.atMs < 10_000) return json(route, 403, { error: { status: "PERMISSION_DENIED", message: "Missing or insufficient permissions." } });
      if (w.currentDocument?.exists === false && cur) return json(route, 409, { error: { status: "ALREADY_EXISTS", message: "Document already exists" } });
      if (w.currentDocument?.updateTime && (!cur || cur.updateTime !== w.currentDocument.updateTime)) return json(route, 400, { error: { status: "FAILED_PRECONDITION", message: "the stored version does not match the required base version" } });
      writes.n++;
      const updateTime = new Date(Date.now() + writes.n).toISOString();
      docs[uid] = { name: w.update.name, fields: { ...w.update.fields, ...(w.updateTransforms ? { at: { timestampValue: updateTime } } : {}) }, updateTime };
      Object.defineProperty(docs[uid], "atMs", { value: Date.now(), enumerable: false });
      return json(route, 200, { writeResults: [{ updateTime }], commitTime: updateTime });
    }
    if (url.host === "firestore.googleapis.com" && url.pathname.endsWith(":batchGet")) {
      const name = body.documents[0], uid = name.split("/").pop();
      if (!name.includes("/admins/") || req.headers().authorization !== `Bearer tok-${uid}`) return json(route, 403, { error: { status: "PERMISSION_DENIED" } });
      return json(route, 200, [admin.uid === uid ? { found: { name, fields: {} } } : { missing: name }]);
    }
    if (url.host === "firestore.googleapis.com" && url.pathname.endsWith("/admin/stats")) {
      if (!admin.uid || req.headers().authorization !== `Bearer tok-${admin.uid}`) return json(route, 403, { error: { status: "PERMISSION_DENIED", message: "Missing or insufficient permissions." } });
      return admin.stats ? json(route, 200, { fields: { json: { stringValue: JSON.stringify(admin.stats) } } }) : json(route, 404, { error: { status: "NOT_FOUND" } });
    }
    if (url.host === "firestore.googleapis.com" && url.pathname.includes("/remind/")) {
      const uid = decodeURIComponent(url.pathname.split("/").pop());
      if (req.method() === "DELETE") { delete reminds[uid]; return json(route, 200, {}); }
    }
    if (url.host === "firestore.googleapis.com") {
      const uid = decodeURIComponent(url.pathname.split("/").pop());
      if (req.headers().authorization !== `Bearer tok-${uid}`) return json(route, 403, { error: { message: "PERMISSION_DENIED" } });
      if (req.method() === "GET" && flaky.gets > 0) { flaky.gets--; return json(route, 503, { error: { message: "UNAVAILABLE" } }); }
      if (req.method() === "GET") return docs[uid] ? json(route, 200, docs[uid]) : json(route, 404, { error: { message: "NOT_FOUND" } });
      if (req.method() === "DELETE") { delete docs[uid]; return json(route, 200, {}); }
    }
    return json(route, 404, { error: { message: "unexpected " + req.url() } });
  }
  return {
    docs, flaky, users, writes, reminds, calls, codes, google, appcheck, admin,
    progress: (uid) => docs[uid] && JSON.parse(docs[uid].fields.progress.stringValue),
    async page() {
      const p = await newPage();
      await p.context().addInitScript(() => { globalThis.__N5_FIREBASE__ = { apiKey: "test-key", projectId: "demo" }; });
      await p.context().addInitScript(() => { globalThis.__N5_GOOGLE__ = "test-client.apps.googleusercontent.com"; });
      await p.context().route(/googleapis\.com/, handle);
      // Google's sign-in page: sends the learner straight back with an ID token for the fake Google account.
      await p.context().route(/accounts\.google\.com/, (route) => {
        const q = new URL(route.request().url()).searchParams;
        const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
        const tok = `${b64({ alg: "RS256" })}.${b64({ email: google.email, name: google.name, nonce: q.get("nonce"), aud: q.get("client_id") })}.sig`;
        return route.fulfill({ status: 302, headers: { location: `${q.get("redirect_uri")}#id_token=${tok}&state=${q.get("state")}` } });
      });
      return p;
    },
  };
}

await t("progress: the Words, Kanji and Grammar tiles open lists of what you've learned; top bar has a Dictionary and no Mock tab", async () => {
  const p = await newPage();
  await go(p, "#/");
  assert.equal(await p.locator(".site-nav a[data-mock]").count(), 0);
  assert.ok(await p.locator(".topbar a[aria-label=Dictionary]").isVisible());
  await p.evaluate(async () => { const s = await import("./app/js/store.js"); s.learnItems(["v:n5-l1-v1", "v:n5-l2-v1", "k:人", "g:n5-l1-g1"]); });
  await go(p, "#/progress");
  await p.click("a.stat-link[href='#/progress/words']");
  await p.locator("main h1:has-text(\"Words you've learned\")").waitFor();
  assert.equal(await p.locator(".learned-group").count(), 2, "grouped by lesson");
  assert.match(await p.locator(".learned-group").first().innerText(), /Lesson 1[\s\S]*I; me[\s\S]*New/);
  await p.fill("#learned-filter", "zzzz");
  await p.locator("main :text('Nothing matches.')").waitFor();
  await go(p, "#/progress/kanji");
  await p.locator(".learned-row .learned-ja:has-text('人')").waitFor();
  await go(p, "#/progress/grammar");
  await p.locator(".learned-row[href='#/lesson/1/grammar/n5-l1-g1']").waitFor();
  await go(p, "#/search");
  await p.locator("main h1:text-is('Dictionary')").waitFor();
  await p.close();
});

await t("placement test: stages of 5 lessons, stops at the first stage not passed, sets the starting lesson", async () => {
  const p = await newPage();
  await go(p, "#/");
  await p.click("a.placement-cta");
  await p.locator("main h1:has-text('Placement test')").waitFor();
  await p.click("button:has-text('Start the test')");
  assert.match(await p.locator(".quiz-title").innerText(), /stage 1 of 15 \(lessons 1–5\)/);
  assert.equal(await p.locator(".q-card .choice:has-text(\"I don't know\")").count(), 1, "an I-don't-know choice");
  await answerStage(p, 5);
  await p.locator(".placement-step h2:has-text('Stage 1: 5 of 5')").waitFor();
  await p.click("button:has-text('Next stage')");
  await p.locator(".quiz-title:has-text('lessons 6–10')").waitFor();
  await answerStage(p, 3);
  await p.locator(".placement-result h2:has-text('Start at lesson 6')").waitFor();
  await p.click(".placement-apply");
  await p.waitForFunction(() => location.hash === "#/lesson/6");
  const s = await p.evaluate(() => JSON.parse(localStorage.getItem("n5-progress")).settings);
  assert.equal(s.known, 5);
  assert.equal(s.examLevel, "n5");
  await go(p, "#/");
  assert.equal(await p.locator("a.placement-cta").count(), 0, "no invitation once placed");
  await p.close();
});

/** Draws stroke i of the writing pad with the mouse: along the model stroke, or backwards. */
async function drawStroke(p, i, { reverse = false, offset = 0 } = {}) {
  const pts = await p.evaluate(([i, reverse, offset]) => {
    const path = document.querySelectorAll(".wp-model path")[i];
    const m = path.ownerSVGElement.getScreenCTM();
    const n = 12, L = path.getTotalLength();
    const out = Array.from({ length: n }, (_, k) => { const q = path.getPointAtLength((L * k) / (n - 1)); return [q.x * m.a + m.e, (q.y + offset) * m.d + m.f]; });
    return reverse ? out.reverse() : out;
  }, [i, reverse, offset]);
  await p.mouse.move(...pts[0]);
  await p.mouse.down();
  for (const q of pts.slice(1)) await p.mouse.move(...q, { steps: 2 });
  await p.mouse.up();
}

await t("writing practice: strokes are checked for direction and shape; summary and reviews", async () => {
  const p = await newPage();
  await go(p, "#/lesson/1/kanji");
  assert.equal(await p.locator("a:has-text('Practise writing')").getAttribute("href"), "#/lesson/1/write");
  await go(p, "#/kana/h/1");
  await p.click("a:has-text('Practise writing')");
  await p.locator(".write-head .write-char:has-text('あ')").waitFor();
  await drawStroke(p, 0, { reverse: true }); // あ's first stroke is a long horizontal line
  assert.match(await p.locator(".wp-msg").innerText(), /wrong direction/);
  await drawStroke(p, 0, { offset: 40 });
  assert.match(await p.locator(".wp-msg").innerText(), /highlighted stroke/);
  assert.equal(await p.locator(".wp-hint path").count(), 1, "the hint shows after two misses");
  const n = await p.locator(".wp-model path").count();
  for (let i = 0; i < n; i++) await drawStroke(p, i);
  await p.locator(".wp-msg:has-text('Done')").waitFor();
  assert.equal(await p.locator(".wp-ink path").count(), n);
  assert.equal(await p.locator(".wp-ink path.missed").count(), 0);
  const total = Number((await p.locator(".write-head .count").innerText()).split("/")[1]);
  await p.click("button:has-text('Next character')");
  for (let c = 2; c < total; c++) await p.click("button:has-text('Skip')");
  const m = await p.locator(".wp-model path").count();
  for (let i = 0; i < m; i++) await drawStroke(p, i);
  await p.click("button:has-text('See results')");
  await p.locator(".write-summary h2").waitFor();
  assert.equal(await p.locator(".write-list li.ok").count(), 1, "あ took 3 tries on stroke 1, so only the last one counts as well written");
  assert.equal(await p.locator(".write-list li.skip").count(), total - 2);
  await p.close();
});

await t("admin: only the admin sees the dashboard; totals, charts with table views, item names", async () => {
  const { summarize } = await import("../tools/admin-stats-logic.mjs");
  const fb = fakeFirebase();
  const p = await fb.page();
  await p.goto(BASE + "#/signup");
  await p.click("button:has-text('Continue with email')");
  await p.fill("#f-email", "owner@example.com");
  await p.fill("#f-password", "pass word 42");
  await p.click("button:has-text('Sign up')");
  await p.locator(".dashboard").waitFor();
  await go(p, "#/admin");
  await p.locator("main .notice:has-text('for the site owner')").waitFor();
  fb.admin.uid = "u1";
  await p.reload();
  await p.locator("main .notice:has-text('No totals yet')").waitFor();
  const now = Date.now(), today = new Date(now).toISOString().slice(0, 10);
  const learner = (bad) => ({ state: { settings: { examLevel: "n5" }, lessons: { 1: { done: { a: 1 }, scores: { test: 90, ktest: 80 } }, 2: { done: { a: 1 }, scores: {} } }, activity: { [today]: 2 }, streak: { last: today, count: 3 }, tests: { "jlpt-n5-1": { best: 120, passed: true, history: [{}] } }, srs: { "v:n5-l1-v1": { s: 1, ok: 1, bad } } }, bytes: 2000 });
  fb.admin.stats = summarize({ now, users: [{ created: now, lastSignIn: now, verified: true, providers: ["password"] }], progress: [learner(3), learner(4), learner(5)], remind: [] });
  await p.reload();
  await p.locator(".kpis .stat").first().waitFor();
  const kpis = await p.locator(".kpis").innerText();
  assert.match(kpis, /Accounts\s*1/);
  assert.match(kpis, /Active today\s*3/);
  assert.equal(await p.locator(".lessons-cols .col").count(), 75);
  assert.equal(await p.locator(".lessons-cols .col").first().getAttribute("aria-label"), "Lesson 1: 3 started, 3 passed");
  await p.locator(".lessons-cols .col").nth(1).hover();
  await p.locator(".viz-tip.on:has-text('Lesson 2')").waitFor();
  await p.locator("td.item-name:has-text('Word: わたし')").waitFor();
  assert.match(await p.locator("table.num-table").first().innerText(), /N5 mock 1\s+3\s+3\s+100%\s+120\/180/);
  assert.ok(await p.locator("details.table-view").count() >= 4, "table views under the charts");
  assert.doesNotMatch(await p.locator("main").innerText(), /owner@example/);
  if (process.env.SHOT) for (const th of ["light", "dark"]) { await p.evaluate((x) => document.documentElement.setAttribute("data-theme", x), th); await p.waitForTimeout(900); await p.screenshot({ path: `${process.env.SHOT}/admin-${th}.png`, fullPage: true }); }
  for (let i = errors.length - 1; i >= 0; i--) if (/status of (403|404)/.test(errors[i])) errors.splice(i, 1);
  await p.close();
});

/** A fake GitHub API for the content editor: serves the repository's files from disk and records commits. */
async function fakeGitHub(p, key) {
  const { createHash } = await import("node:crypto");
  const files = new Map(), commits = [];
  const sha = (t) => createHash("sha1").update(t).digest("hex");
  const text = (path) => files.has(path) ? files.get(path) : readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
  const walk = (dir) => readdirSync(new URL(`../${dir}`, import.meta.url), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(`${dir}/${e.name}`) : [`${dir}/${e.name}`]));
  let head = "c0", pending = null;
  const cors = { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "*" };
  await p.context().route(/api\.github\.com/, (route) => {
    const req = route.request(), url = new URL(req.url());
    const json = (status, body) => route.fulfill({ status, headers: { ...cors, "content-type": "application/json" }, body: JSON.stringify(body) });
    if (req.method() === "OPTIONS") return route.fulfill({ status: 204, headers: cors });
    if (req.headers().authorization !== `Bearer ${key}`) return json(401, { message: "Bad credentials" });
    const path = url.pathname.replace(/^\/repos\/jeshnavvelagapudi07\/n5/, "");
    const body = req.postData() ? JSON.parse(req.postData()) : {};
    if (path === "/git/ref/heads/main") return json(200, { object: { sha: head } });
    if (path === "/git/trees/main") return json(200, { tree: walk("data").map((x) => ({ path: x, type: "blob" })) });
    if (path.startsWith("/contents/")) {
      const f = decodeURIComponent(path.slice(10));
      if (f === "tools/sentences") return json(200, readdirSync(new URL("../tools/sentences", import.meta.url)).map((name) => ({ name, type: "file" })));
      const t = text(f);
      return json(200, { content: Buffer.from(t).toString("base64"), sha: sha(t) });
    }
    if (path.startsWith("/git/commits/")) return json(200, { tree: { sha: "t0" } });
    if (path === "/git/trees") { pending = body.tree; return json(201, { sha: "t1" }); }
    if (path === "/git/commits") { commits.push({ message: body.message, files: pending }); return json(201, { sha: `c${commits.length}` }); }
    if (path === "/git/refs/heads/main") { for (const f of commits.at(-1).files) files.set(f.path, f.content); head = body.sha; return json(200, {}); }
    return json(404, { message: "Not Found" });
  });
  return { commits, files };
}

/** Signs up as the site's admin (marked in admins/{uid}) and waits for the admin pages. */
async function adminLogin(fb) {
  fb.admin.uid = "u1";
  const p = await fb.page();
  await p.goto(BASE + "#/signup");
  await p.click("button:has-text('Continue with email')");
  await p.fill("#f-email", "owner@example.com");
  await p.fill("#f-password", "pass word 42");
  await p.click("button:has-text('Sign up')");
  await p.waitForFunction(() => location.hash === "#/admin");
  return p;
}

await t("admin mode: the admin account sees only admin pages, also after a reload; preview the site; a learner doesn't", async () => {
  const fb = fakeFirebase();
  const p = await adminLogin(fb);
  await p.locator("main h1:has-text('Admin')").waitFor();
  assert.ok(await p.locator(".admin-nav a[href='#/admin/content']").first().isVisible());
  assert.equal(await p.locator(".learn-nav a[href='#/reviews']").first().isVisible(), false, "no learner menu");
  await p.reload();
  await p.locator("main h1:has-text('Admin')").waitFor();
  assert.equal(await p.evaluate(() => location.hash), "#/admin", "still the admin page after a reload");
  await p.goto(BASE + "#/lesson/1");
  await p.waitForFunction(() => location.hash === "#/admin");
  await p.reload();
  await p.locator("main h1:has-text('Admin')").waitFor();
  assert.equal(await p.locator(".learn-nav a[href='#/reviews']").first().isVisible(), false);
  // Preview the site as a learner (this tab only), then back.
  await p.locator(".admin-nav a[href='#/admin/preview']").first().click();
  await p.locator(".dashboard").waitFor();
  await p.locator("main .admin-banner").waitFor();
  assert.ok(await p.locator(".learn-nav a[href='#/reviews']").first().isVisible());
  await p.click("main .admin-banner a:has-text('Back to admin')");
  await p.locator("main h1:has-text('Admin')").waitFor();
  await p.goto(BASE + "#/");
  await p.waitForFunction(() => location.hash === "#/admin");
  // Logging out forgets it; a learner on the same device gets the learner site.
  await p.goto(BASE + "#/account");
  await p.click("main button:has-text('Log out')");
  await p.locator("#f-email").waitFor();
  assert.equal(await p.evaluate(() => localStorage.getItem("n5-admin")), null);
  await p.goto(BASE + "#/signup");
  await p.click("button:has-text('Continue with email')");
  await p.fill("#f-email", "learner@example.com");
  await p.fill("#f-password", "pass word 43");
  await p.click("button:has-text('Sign up')");
  await p.locator(".dashboard").waitFor();
  assert.equal(await p.locator(".admin-nav").first().isVisible(), false);
  assert.ok(await p.locator(".learn-nav a[href='#/reviews']").first().isVisible());
  for (let i = errors.length - 1; i >= 0; i--) if (/status of (403|404)/.test(errors[i])) errors.splice(i, 1);
  await p.close();
});

await t("admin content editor: GitHub key, find text, edit a word, publish only the changed line; sentence questions update their source", async () => {
  const fb = fakeFirebase();
  const p = await adminLogin(fb);
  const KEY = "github_pat_TESTTESTTESTTESTTESTTEST123";
  const gh = await fakeGitHub(p, KEY);
  await p.locator(".admin-nav a[href='#/admin/content']").first().click();
  await p.locator("#gh-key").fill("hello");
  await p.click("button:has-text('Save key')");
  await p.locator(".ce-key:has-text(\"doesn't look like a GitHub key\")").waitFor();
  await p.locator("#gh-key").fill(KEY);
  await p.click("button:has-text('Save key')");
  await p.locator(".ce-key:has-text('Connected to GitHub')").first().waitFor();
  await p.locator("table.ce-lessons a[href='#/admin/content/n5~vocab~lesson-01.json']").waitFor();
  if (process.env.SHOT) await p.screenshot({ path: `${process.env.SHOT}/content-home.png`, fullPage: false });
  // Find text anywhere, then open the match.
  await p.fill("#ce-find", "I; me");
  await p.click("button:has-text('Find')");
  await p.locator(".ce-hits a[href*='n5~vocab~lesson-01.json']").first().click();
  await p.locator(".ce-rec[open][data-id='n5-l1-v1']").waitFor();
  assert.equal(await p.locator(".ce-rec[open] .ce-field.locked input").first().inputValue(), "n5-l1-v1", "ids can't be changed");
  const meaning = p.locator(".ce-rec[open] .ce-field:has(label:text-is('Meaning')) input");
  assert.equal(await meaning.inputValue(), "I; me");
  await meaning.fill("I; me (polite)");
  await p.locator(".ce-savebar:has-text('1 change')").waitFor();
  if (process.env.SHOT) { await p.screenshot({ path: `${process.env.SHOT}/content-edit.png`, fullPage: false }); await p.setViewportSize({ width: 390, height: 800 }); await p.screenshot({ path: `${process.env.SHOT}/content-edit-phone.png` }); await p.setViewportSize({ width: 1280, height: 720 }); }
  await p.click(".ce-savebar button:has-text('Review and publish')");
  assert.match(await p.locator(".ce-changes").innerText(), /n5-l1-v1 › meaning: “I; me” → “I; me \(polite\)”/);
  await p.click(".ce-review button:has-text('Publish')");
  await p.locator(".ce-review:has-text('Published.')").waitFor();
  assert.equal(gh.commits.length, 1);
  const [f] = gh.commits[0].files;
  assert.equal(f.path, "data/n5/vocab/lesson-01.json");
  const before = readFileSync(new URL("../data/n5/vocab/lesson-01.json", import.meta.url), "utf8").split("\n"), after = f.content.split("\n");
  assert.equal(after.length, before.length);
  assert.deepEqual(after.map((l, i) => (l === before[i] ? null : l)).filter(Boolean), ['   "meaning": "I; me (polite)",'], "only the edited line changed");
  assert.match(gh.commits[0].message, /admin content editor/);
  // A test question: a broken one can't be published.
  await p.goto(BASE + "#/admin/content/n5~tests~lesson-01.json");
  await p.locator(".ce-rec").first().locator("summary").click();
  const first = p.locator(".ce-rec[open] .ce-choice input[type=text]");
  await first.nth(1).fill(await first.nth(0).inputValue());
  await p.click(".ce-savebar button:has-text('Review and publish')");
  await p.locator(".ce-review .notice:has-text('two choices are the same')").waitFor();
  assert.ok(await p.locator(".ce-review button:has-text('Publish')").isDisabled());
  // Sentence questions: the JSON and its source line in tools/sentences change together.
  await p.click(".ce-savebar button:has-text('Undo all')");
  await p.goto(BASE + "#/admin/content/n5~sentences~lesson-01.json");
  await p.locator(".ce-rec").first().locator("summary").click();
  await p.locator(".ce-rec[open] .ce-field:has(label:text-is('En')) input").fill("Nice to meet you. I am Tanaka.");
  await p.click(".ce-savebar button:has-text('Review and publish')");
  await p.click(".ce-review button:has-text('Publish')");
  await p.locator(".ce-review:has-text('Published.')").waitFor();
  const paths = gh.commits[1].files.map((x) => x.path).sort();
  assert.deepEqual(paths, ["data/n5/sentences/lesson-01.json", "tools/sentences/l01-05.txt"]);
  const txt = gh.commits[1].files.find((x) => x.path.endsWith(".txt")).content;
  assert.match(txt, /^n5-l1-v1\|はじめまして。（　）は たなかです。どうぞ よろしく。\|わたし\|だれ\|なんさい\|いいえ\|Nice to meet you\. I am Tanaka\.$/m);
  assert.equal(txt.split("\n").length, readFileSync(new URL("../tools/sentences/l01-05.txt", import.meta.url), "utf8").split("\n").length);
  for (let i = errors.length - 1; i >= 0; i--) if (/status of (403|404)/.test(errors[i])) errors.splice(i, 1);
  await p.close();
});

await t("accounts: App Check: cloud saves carry a token from reCAPTCHA, loaded only once someone logs in", async () => {
  const fb = fakeFirebase();
  const p = await fb.page();
  await p.context().addInitScript(() => { globalThis.__N5_APPCHECK__ = { siteKey: "site-key", appId: "1:2:web:3" }; });
  let loads = 0;
  await p.context().route(/www\.google\.com\/recaptcha\/api\.js/, (r) => { loads++; return r.fulfill({ contentType: "text/javascript",
    body: "window.grecaptcha = { ready: (f) => f(), execute: (k, o) => Promise.resolve('rc-' + k + '-' + o.action) };" }); });
  await p.goto(BASE + "#/signup");
  await p.locator("main h1:has-text('Create your account')").waitFor();
  assert.equal(loads, 0, "not loaded for someone who isn't logged in");
  await p.click("button:has-text('Continue with email')");
  await p.fill("#f-email", "ace@example.com");
  await p.fill("#f-password", "pass word 42");
  await p.click("button:has-text('Sign up')");
  await p.locator(".dashboard").waitFor();
  await until(() => fb.docs.u1, 20_000, "a cloud save");
  assert.equal(loads, 1);
  assert.deepEqual(fb.appcheck.exchanges, ["rc-site-key-appcheck"], "one exchange, then the token is reused");
  assert.equal(fb.appcheck.urls[0], "exchangeRecaptchaV3Token");
  // the token is kept in the browser: a new page load doesn't cost another check
  await p.reload();
  await p.locator(".dashboard").waitFor();
  await until(() => fb.appcheck.firestore.length >= 3, 20_000, "a cloud read after reload");
  assert.equal(fb.appcheck.exchanges.length, 1, "no second exchange after a reload");
  assert.ok(fb.appcheck.firestore.length >= 2 && fb.appcheck.firestore.every((h) => h === "ac-token-1"), `every Firestore request has the token: ${fb.appcheck.firestore}`);
  for (let i = errors.length - 1; i >= 0; i--) if (/status of 404/.test(errors[i])) errors.splice(i, 1); // a new account has no cloud copy yet
  await p.close();
});

await t("accounts: App Check with a Fraud Defense (reCAPTCHA Enterprise) key", async () => {
  const fb = fakeFirebase();
  const p = await fb.page();
  await p.context().addInitScript(() => { globalThis.__N5_APPCHECK__ = { siteKey: "ent-key", appId: "1:2:web:3", provider: "enterprise" }; });
  await p.context().route(/www\.google\.com\/recaptcha\/enterprise\.js/, (r) => r.fulfill({ contentType: "text/javascript",
    body: "window.grecaptcha = { enterprise: { ready: (f) => f(), execute: (k) => Promise.resolve('ent-' + k) } };" }));
  await p.goto(BASE + "#/signup");
  await p.click("button:has-text('Continue with email')");
  await p.fill("#f-email", "eve@example.com");
  await p.fill("#f-password", "pass word 42");
  await p.click("button:has-text('Sign up')");
  await p.locator(".dashboard").waitFor();
  await until(() => fb.docs.u1, 20_000, "a cloud save");
  assert.deepEqual([fb.appcheck.urls[0], fb.appcheck.exchanges[0]], ["exchangeRecaptchaEnterpriseToken", "ent-ent-key"]);
  assert.ok(fb.appcheck.firestore.every((h) => h === "ac-token-1"));
  await go(p, "#/settings");
  await p.click(".settings-group button:has-text('Check')");
  await p.locator(".appcheck-state:has-text('Working')").waitFor();
  assert.equal(fb.appcheck.exchanges.length, 2, "Check gets a fresh token");
  for (let i = errors.length - 1; i >= 0; i--) if (/status of 404/.test(errors[i])) errors.splice(i, 1);
  await p.close();
});

await t("accounts: App Check not set up in Firebase yet: saves still work, and it isn't retried on every save", async () => {
  const fb = fakeFirebase();
  fb.appcheck.fail = true;
  const p = await fb.page();
  await p.context().addInitScript(() => { globalThis.__N5_APPCHECK__ = { siteKey: "site-key", appId: "1:2:web:3" }; });
  await p.context().route(/www\.google\.com\/recaptcha\/api\.js/, (r) => r.fulfill({ contentType: "text/javascript",
    body: "window.grecaptcha = { ready: (f) => f(), execute: () => Promise.resolve('rc') };" }));
  await p.goto(BASE + "#/signup");
  await p.click("button:has-text('Continue with email')");
  await p.fill("#f-email", "ann@example.com");
  await p.fill("#f-password", "pass word 42");
  await p.click("button:has-text('Sign up')");
  await p.locator(".dashboard").waitFor();
  await until(() => fb.docs.u1, 20_000, "a cloud save");
  assert.equal(fb.appcheck.exchanges.length, 1, "one try, then a 10-minute pause");
  assert.ok(fb.appcheck.firestore.every((h) => h === null), "requests go without a token");
  await go(p, "#/settings");
  await p.click(".settings-group button:has-text('Check')");
  await p.locator(".appcheck-state:has-text('App not registered')").waitFor();
  assert.equal(fb.appcheck.exchanges.length, 2, "Check skips the 10-minute pause");
  for (let i = errors.length - 1; i >= 0; i--) if (/status of (400|404)/.test(errors[i])) errors.splice(i, 1);
  await p.close();
});

await t("startup: a pending upload does not hold up Home on login or reload", async () => {
  const fb = fakeFirebase();
  const p = await fb.page();
  fb.users["aki@example.com"] = {uid:"u1",email:"aki@example.com",password:"correct horse",name:"Aki",verified:true};
  fb.docs.u1 = {fields:{}};
  await p.goto(BASE + "#/login");
  await p.fill("#f-email", "aki@example.com");
  await p.fill("#f-password", "correct horse");
  await p.evaluate(() => localStorage.setItem("n5-lastpush:u1", String(Date.now())));
  await p.click("button:has-text('Log in')");
  for (const reload of [false,true]) {
    if (reload) await p.reload();
    await p.locator(".dashboard .card").waitFor({timeout:5000});
    assert.equal(await p.locator("#sync-dot").getAttribute("data-status"), "saving");
  }
  await p.close();
});

await t("accounts: login required, sign up keeps guest progress, saves to the cloud", async () => {
  const fb = fakeFirebase();
  const p = await fb.page();
  await p.goto(BASE + "#/");
  // progress made before accounts existed on this device
  await p.evaluate(() => localStorage.setItem("n5-progress", JSON.stringify({ v: 1, settings: {}, lessons: { 1: { done: { goal: 1 }, scores: {} } }, tests: {}, srs: { "v:n5-l1-v1": { s: 1, at: Date.now()-86400000, due: new Date().setHours(0,0,0,0), ok: 1, bad: 0 } } })));
  await go(p, "#/lesson/2");
  assert.equal(await p.locator("main h1").innerText(), "Log in");
  assert.ok(!(await p.locator(".site-nav.learn-nav").isVisible()), "nav hidden when logged out");
  await p.click("text=Create an account");
  await p.locator("main h1:has-text('Create your account')").waitFor();
  await p.click("button:has-text('Continue with email')");
  await p.fill("#f-name", "Aki");
  await p.fill("#f-email", "aki@example.com");
  await p.fill("#f-password", "short");
  await p.click("button:has-text('Sign up')");
  await p.locator(".form-msg.error:has-text('8 characters')").waitFor();
  await p.fill("#f-password", "correct horse");
  await p.click("button:has-text('Sign up')");
  await p.locator("main h1:has-text('Lesson 2')").waitFor(); // back where they were going
  assert.match(await p.locator("#account-link").innerText(), /Aki/);
  await p.waitForFunction(() => document.getElementById("sync-dot").dataset.status === "saved");
  assert.ok(fb.progress("u1").srs["v:n5-l1-v1"], "guest progress moved into the account");
  assert.equal(await p.evaluate(() => localStorage.getItem("n5-progress")), null, "guest copy removed");
  // new progress is saved to the cloud a few seconds later
  await go(p, "#/lesson/2/vocab/1");
  await p.click("text=Take the quiz");
  await answerAll(p, true);
  await p.waitForFunction(() => document.getElementById("sync-dot").dataset.status === "saved" && JSON.parse(localStorage.getItem("n5-progress:u1")).lessons[2]);
  await until(() => fb.progress("u1")?.lessons[2], 15_000, "lesson 2 progress in the cloud");
  const cloudWords = Object.keys(fb.progress("u1").srs).length;
  assert.ok(cloudWords > 1);
  // log out: back to the login page, this device's copy removed
  await go(p, "#/account");
  assert.match(await p.locator("main").innerText(), /aki@example\.com/);
  await p.click("main button:has-text('Log out')");
  await p.locator("main h1:has-text('Log in')").waitFor();
  assert.equal(await p.evaluate(() => localStorage.getItem("n5-progress:u1")), null);
  await p.fill("#f-email", "aki@example.com");
  await p.fill("#f-password", "wrong password");
  await p.click("main button:has-text('Log in')");
  await p.locator(".form-msg.error:has-text('wrong')").waitFor();
  await p.close();

  // another device: logging in brings the progress back
  const q = await fb.page();
  await go(q, "#/");
  await q.fill("#f-email", "aki@example.com");
  await q.fill("#f-password", "correct horse");
  await q.click("main button:has-text('Log in')");
  await q.locator(".dashboard").waitFor();
  assert.equal(await q.evaluate(() => Object.keys(JSON.parse(localStorage.getItem("n5-progress:u1")).srs).length), cloudWords);
  await go(q, "#/lesson/2");
  assert.match(await q.locator("main .chip").first().innerText(), /In progress/);
  // a second user on the same browser sees none of it
  await go(q, "#/account");
  await q.click("main button:has-text('Log out')");
  await q.locator("main h1:has-text('Log in')").waitFor();
  await q.click("text=Create an account");
  await q.locator("main h1:has-text('Create your account')").waitFor();
  await q.click("button:has-text('Continue with email')");
  await q.fill("#f-email", "ben@example.com");
  await q.fill("#f-password", "another pass");
  await q.click("button:has-text('Sign up')");
  await q.locator(".dashboard").waitFor();
  assert.equal(await q.evaluate(() => Object.keys(JSON.parse(localStorage.getItem("n5-progress:u2") || '{"srs":{}}').srs).length), 0);
  // a brand-new user's empty cloud copy (404) and the wrong password (400) are expected network errors
  for (let i = errors.length - 1; i >= 0; i--) if (/Failed to load resource.*status of (400|404)/.test(errors[i])) errors.splice(i, 1);
  await q.close();
});

await t("accounts: logging out or deleting the account leaves nothing personal for the next person in this browser", async () => {
  const fb = fakeFirebase();
  const p = await fb.page();
  const personal = () => p.evaluate(() => ({
    key: localStorage.getItem("n5-ai-key"), cache: localStorage.getItem("n5-ai-cache"), session: localStorage.getItem("n5-session"),
    talk: Object.keys(sessionStorage).filter((k) => k.startsWith("n5-talk-") || k.startsWith("n5-chat-")),
    password: JSON.stringify({ ...localStorage }).includes("pass word 42") || JSON.stringify({ ...sessionStorage }).includes("pass word 42"),
    used: localStorage.getItem("n5-ai-use"),
  }));
  const signUp = async (email) => {
    await go(p, "#/signup");
    await p.locator("main h1:has-text('Create your account')").waitFor();
    await p.click("button:has-text('Continue with email')");
    await p.fill("#f-email", email);
    await p.fill("#f-password", "pass word 42");
    await p.click("button:has-text('Sign up')");
    await p.locator(".dashboard").waitFor();
    // what a learner leaves behind while using the site: their own Gemini key, cached answers, a Talk conversation
    await p.evaluate(() => {
      localStorage.setItem("n5-ai-key", JSON.stringify("AIzaPersonalKeyOfThisLearner1234567"));
      localStorage.setItem("n5-ai-cache", JSON.stringify({ q1: "explanation" }));
      localStorage.setItem("n5-ai-use", JSON.stringify({ day: new Date().toISOString().slice(0, 10), n: 3 }));
      sessionStorage.setItem("n5-talk-lesson-6", JSON.stringify({ msgs: [{ who: "me", text: "わたしは アキです。とうきょうに すんで います。" }] }));
      sessionStorage.setItem("n5-chat-en", "1");
    });
    assert.equal((await personal()).password, false, "the password is never stored in the browser");
  };
  await p.goto(BASE + "#/");
  await signUp("cam@example.com");
  await go(p, "#/account");
  await p.click("main button:has-text('Log out')");
  await p.locator("main h1:has-text('Log in')").waitFor();
  let left = await personal();
  assert.equal(left.key, null, "own Gemini key removed on logout");
  assert.equal(left.cache, null, "cached AI answers removed on logout");
  assert.deepEqual(left.talk, [], "Talk conversations removed on logout");
  assert.equal(left.session, null, "session tokens removed on logout");
  assert.ok(left.used, "the browser's daily AI count stays (it limits the browser, not the person)");
  // deleting the account clears the same things
  await signUp("dee@example.com");
  await go(p, "#/account");
  await p.fill("input[aria-label^='Type your password']", "pass word 42");
  await p.click("main button:has-text('Delete my account')"); // newPage() accepts the confirm dialog
  await p.locator("main h1:has-text('Create your account')").waitFor();
  left = await personal();
  assert.equal(left.key, null, "own Gemini key removed on delete");
  assert.deepEqual(left.talk, [], "Talk conversations removed on delete");
  assert.equal(left.session, null);
  for (let i = errors.length - 1; i >= 0; i--) if (/Failed to load resource.*status of (400|404)/.test(errors[i])) errors.splice(i, 1);
  await p.close();
});

await t("accounts: review answers are batched into at most one cloud save a minute; a finished step saves at once", async () => {
  const fb = fakeFirebase();
  const p = await fb.page();
  let writes = 0;
  p.on("request", (r) => { if (r.url().includes("firestore.googleapis.com") && r.url().endsWith(":commit")) writes++; });
  await p.goto(BASE + "#/signup");
  await p.locator("main h1:has-text('Create your account')").waitFor();
  await p.click("button:has-text('Continue with email')");
  await p.fill("#f-email", "eve@example.com");
  await p.fill("#f-password", "pass word 42");
  await p.click("button:has-text('Sign up')");
  await p.locator(".dashboard").waitFor();
  await p.waitForFunction(() => document.getElementById("sync-dot").dataset.status === "saved");
  // a finished step is a milestone: in the cloud within seconds
  await go(p, "#/lesson/1/vocab/1");
  await p.click("text=Take the quiz");
  await answerAll(p, true);
  await p.waitForFunction(() => document.getElementById("sync-dot").dataset.status === "saved");
  await until(() => fb.progress("u1")?.lessons[1], 15_000, "finished step saved at once");
  // reviews at a normal pace: no cloud write per answer
  // Both synced copies must describe yesterday's lesson. A newer cloud
  // timestamp would correctly supersede a backdated local record.
  const studied = fb.progress("u1");
  for (const item of Object.values(studied.srs)) {
    item.at = Date.now() - 86400000;
    item.due = new Date().setHours(0,0,0,0);
  }
  fb.docs.u1.fields.progress.stringValue = JSON.stringify(studied);
  await p.evaluate(data=>localStorage.setItem("n5-progress:u1", JSON.stringify(data)),studied);
  await p.reload();
  await go(p, "#/reviews");
  await p.click("text=Start reviews");
  const before = writes;
  for (let i = 0; i < 6; i++) {
    await p.locator(".q-card .choice").first().waitFor();
    await p.waitForTimeout(3000);
    await p.locator(".q-card .choice[data-correct]").click();
    await p.locator(".quiz-nav .next, .quiz-nav button:has-text('Next →')").first().click();
  }
  assert.ok(writes - before <= 1, `6 review answers over ~20 s caused ${writes - before} cloud writes`);
  for (let i = errors.length - 1; i >= 0; i--) if (/Failed to load resource.*status of (400|404)/.test(errors[i])) errors.splice(i, 1);
  await p.close();
});

await t("accounts: continue with Google; an existing password account is never taken over by Google", async () => {
  const fb = fakeFirebase();
  const p = await fb.page();
  await p.goto(BASE + "#/login");
  await p.locator("main h1:has-text('Log in')").waitFor();
  await p.click("button:has-text('Continue with Google')");
  await p.locator(".dashboard").waitFor();
  assert.match(await p.locator("main h1").innerText(), /Gina/, "signed up with the Google name");
  assert.equal(fb.users["gina@example.com"].google, true);
  assert.ok(!(await p.evaluate(() => location.hash.includes("id_token"))), "the token is cleaned from the address");
  await go(p, "#/account");
  await p.click("main button:has-text('Log out')");
  await p.locator("main h1:has-text('Log in')").waitFor();
  // a password account with the same email as a Google account: Google can't sign in to it…
  await p.click("text=Create an account");
  await p.locator("main h1:has-text('Create your account')").waitFor();
  await p.click("button:has-text('Continue with email')");
  await p.fill("#f-email", "kim@example.com");
  await p.fill("#f-password", "pass word 42");
  await p.click("button:has-text('Sign up')");
  await p.locator(".dashboard").waitFor();
  await go(p, "#/account");
  await p.click("main button:has-text('Log out')");
  await p.locator("main h1:has-text('Log in')").waitFor();
  fb.google.email = "kim@example.com"; fb.google.name = "Kim";
  await p.click("button:has-text('Continue with Google')");
  await p.locator(".auth-google .form-msg.error:has-text('already have an account')").waitFor();
  assert.ok(!fb.users["kim@example.com"].google, "not linked automatically");
  // …until the owner logs in with the password and connects Google
  await p.fill("#f-email", "kim@example.com");
  await p.fill("#f-password", "pass word 42");
  await p.click("main button:has-text('Log in')");
  await p.locator(".dashboard").waitFor({ timeout: 8000 }).catch(async (e) => { throw new Error(`${e.message}\n${await p.locator("main").innerText()}\n${p.url()}`); });
  await go(p, "#/account");
  await p.click("button:has-text('Connect Google')");
  await p.locator("text=You can log in with Google").waitFor();
  assert.equal(fb.users["kim@example.com"].google, true);
  for (let i = errors.length - 1; i >= 0; i--) if (/Failed to load resource.*status of (400|404)/.test(errors[i])) errors.splice(i, 1);
  await p.close();
});

await t("accounts: confirm email, reset password by link, change name, email and password; deleting needs the password", async () => {
  const fb = fakeFirebase({ autoVerify: false });
  const p = await fb.page();
  await p.goto(BASE + "#/signup");
  await p.locator("main h1:has-text('Create your account')").waitFor();
  assert.equal(await p.locator("#f-email").isVisible(), false, "the email form opens after choosing email");
  await p.click("button:has-text('Continue with email')");
  await p.fill("#f-email", "lee@example.com");
  await p.fill("#f-password", "pass word 42");
  await p.click("button:has-text('Sign up')");
  // a new email account confirms its address before going on
  await p.locator("main h1:has-text('Confirm your email')").waitFor();
  assert.match(await p.locator("main").innerText(), /lee@example\.com/);
  assert.ok(fb.calls.some((c) => c.op === "sendOobCode" && c.requestType === "VERIFY_EMAIL"), "a confirm-email email");
  await go(p, "#/n5");
  await p.locator("main h1:has-text('Confirm your email')").waitFor(); // can't skip it
  await p.click("button:has-text(\"I've confirmed it\")");
  await p.locator("text=Not confirmed yet").waitFor();
  await p.click("button:has-text('Send the link again')");
  await p.locator("text=Only the newest link works").waitFor();
  assert.ok(await p.locator("button:has-text('Send the link again')").isDisabled(), "a wait before sending again");
  // the newest link in the email, pasted (Firebase's own page can't use it: the API key only works on this site)
  const verify = Object.keys(fb.codes).filter((k) => fb.codes[k].type === "VERIFY_EMAIL").pop();
  await p.fill("input[aria-label='Paste the link from the email']", "https://example.com/nothing");
  await p.click("button:has-text('Use this link')");
  await p.locator("text=isn't the link from the email").waitFor();
  await p.fill("input[aria-label='Paste the link from the email']", `https://n5-japanese-38ab9.firebaseapp.com/__/auth/action?mode=verifyEmail&oobCode=${verify}&apiKey=x&lang=en`);
  await p.click("button:has-text('Use this link')");
  await p.locator("main h1:has-text('Email confirmed')").waitFor();
  await p.click("button:has-text('Continue')");
  await p.locator(".dashboard").waitFor();
  // the same link opened again (a second click, or a mail scanner got there first): no scary error
  await p.goto(`${BASE}?mode=verifyEmail&oobCode=${verify}`);
  await p.locator("main h1:has-text('Email confirmed')").waitFor();
  assert.match(await p.locator("main").innerText(), /already confirmed/);
  await go(p, "#/account");
  assert.equal(await p.locator("text=isn't confirmed yet").count(), 0, "no banner on the Account page");
  // name, email, password
  await p.fill("input[aria-label='Name']", "Lee");
  await p.click("button:has-text('Save name')");
  await p.locator("text=Name saved.").waitFor();
  assert.equal(fb.users["lee@example.com"].name, "Lee");
  await p.fill("input[aria-label='New email address']", "lee.new@example.com");
  await p.click("button:has-text('Change email')");
  await p.locator("text=We sent a link to lee.new@example.com").waitFor();
  assert.ok(fb.calls.some((c) => c.requestType === "VERIFY_AND_CHANGE_EMAIL" && c.newEmail === "lee.new@example.com"));
  await p.fill("input[aria-label^='New password']", "new pass 123");
  await p.click("button:has-text('Change password')");
  await p.locator("text=Password changed.").waitFor();
  assert.equal(fb.users["lee@example.com"].password, "new pass 123");
  // forgot password: the emailed link opens our own page
  await p.click("button:has-text('Email me a reset link')");
  await until(() => Object.values(fb.codes).some((c) => c.type === "PASSWORD_RESET"), 5000, "a reset email");
  const reset = Object.keys(fb.codes).find((k) => fb.codes[k].type === "PASSWORD_RESET");
  await p.goto(`${BASE}?mode=resetPassword&oobCode=${reset}&apiKey=x`);
  await p.locator("main h1:has-text('Choose a new password')").waitFor();
  assert.match(await p.locator("main").innerText(), /lee@example\.com/);
  await p.fill("#f-password", "reset pass 456");
  await p.click("button:has-text('Save new password')");
  await p.locator("text=Your password is changed").waitFor();
  assert.equal(fb.users["lee@example.com"].password, "reset pass 456");
  // deleting: a wrong password changes nothing; the right one deletes the account and its progress
  await go(p, "#/account");
  await p.fill("input[aria-label^='Type your password']", "wrong");
  await p.click("main button:has-text('Delete my account')");
  await p.locator(".form-msg.error:has-text('wrong')").waitFor();
  assert.ok(fb.users["lee@example.com"] && fb.docs.u1, "nothing deleted after a wrong password");
  await p.fill("input[aria-label^='Type your password']", "reset pass 456");
  await p.click("main button:has-text('Delete my account')");
  await p.locator("main h1:has-text('Create your account')").waitFor();
  assert.ok(!fb.users["lee@example.com"] && !fb.docs.u1, "account and progress deleted");
  for (let i = errors.length - 1; i >= 0; i--) if (/Failed to load resource.*status of (400|404)/.test(errors[i])) errors.splice(i, 1);
  await p.close();
});

await t("accounts: logging in asks before adding this device's guest progress to the account", async () => {
  const fb = fakeFirebase();
  fb.users["max@example.com"] = { uid: "u9", email: "max@example.com", password: "pass word 42", name: "" };
  const p = await fb.page();
  await p.goto(BASE + "#/login");
  await p.evaluate(() => localStorage.setItem("n5-progress", JSON.stringify({ v: 1, settings: {}, lessons: { 3: { done: { goal: 1 }, scores: {} } }, tests: {}, srs: {} })));
  p.removeAllListeners("dialog");
  let asked = "";
  p.on("dialog", (d) => { asked = d.message(); d.dismiss(); });
  await p.fill("#f-email", "max@example.com");
  await p.fill("#f-password", "pass word 42");
  await p.click("main button:has-text('Log in')");
  await p.locator(".dashboard").waitFor();
  assert.match(asked, /Add the progress made on this device without an account to max@example\.com\?/);
  assert.ok(!(await p.evaluate(() => JSON.parse(localStorage.getItem("n5-progress:u9")).lessons[3])), "declined: not added");
  assert.ok(await p.evaluate(() => JSON.parse(localStorage.getItem("n5-progress")).lessons[3]), "and the guest copy is kept on the device");
  for (let i = errors.length - 1; i >= 0; i--) if (/Failed to load resource.*status of (400|404)/.test(errors[i])) errors.splice(i, 1);
  await p.close();
});


await t("weekly league: opt in, see top 30 and own rank, leave", async () => {
  const fb = fakeFirebase();
  const p = await fb.page();
  let player = null, requests = 0;
  await p.route("**/league/**", async route => {
    const req = route.request();
    const reply = (json, status = 200) => route.fulfill({ status, json, headers: { "Access-Control-Allow-Origin": "*" } });
    requests++;
    if (req.url().endsWith(":runQuery")) {
      assert.equal(req.postDataJSON().structuredQuery.limit, 30);
      return reply(Array.from({ length: 30 }, (_, i) => ({ document: { name: "players/o" + i,
        fields: { name: { stringValue: "Learner-" + (20000000 + i) }, xp: { integerValue: String(200 - i) } } } })));
    }
    if (req.url().endsWith(":runAggregationQuery")) return reply([{ result: { aggregateFields: { ahead: { integerValue: "44" } } } }]);
    assert.match(req.url(), /players\/u1$/);
    if (req.method() === "DELETE") { player = null; return reply({}); }
    if (req.method() === "PATCH") player = req.postDataJSON().fields;
    return player ? reply({ fields: player }) : reply({ error: { status: "NOT_FOUND" } }, 404);
  });
  await p.goto(BASE + "#/signup");
  await p.click("button:has-text('Continue with email')");
  await p.fill("#f-email", "rae@example.com");
  await p.fill("#f-password", "pass word 42");
  await p.click("button:has-text('Sign up')");
  await p.locator(".dashboard").waitFor();
  await go(p, "#/settings");
  const toggle = p.getByRole("switch", { name: "Weekly league" });
  assert.equal(await toggle.isChecked(), false);
  assert.equal(requests, 0);
  await toggle.click();
  await p.waitForSelector("text=Joined as");
  assert.deepEqual(Object.keys(player).sort(), ["name", "xp"]);
  assert.match(player.name.stringValue, /^Learner-[0-9]{8}$/);
  await go(p, "#/progress/league");
  await p.waitForSelector("text=Your rank #45");
  assert.equal(await p.locator("main ol.cards > li").count(), 30);
  await go(p, "#/settings");
  await toggle.click();
  await p.waitForSelector("text=You left the league");
  assert.equal(player, null);
  // The initial GETs of new progress and league records return 404.
  assert.equal(errors.filter(e => /Failed to load resource.*status of 404/.test(e)).length, 2);
  for (let i = errors.length - 1; i >= 0; i--) if (/Failed to load resource.*status of 404/.test(errors[i])) errors.splice(i, 1);
  await p.close();
});
await t("accounts: streak reminders by email at a chosen time; studying updates the record; deleting the account removes it", async () => {
  const fb = fakeFirebase();
  const p = await fb.page();
  await p.context().addInitScript(() => { globalThis.__N5_VAPID__ = ""; }); // as before the owner set the key
  await p.goto(BASE + "#/signup");
  await p.locator("main h1:has-text('Create your account')").waitFor();
  await p.click("button:has-text('Continue with email')");
  await p.fill("#f-email", "rae@example.com");
  await p.fill("#f-password", "pass word 42");
  await p.click("button:has-text('Sign up')");
  await p.locator(".dashboard").waitFor();
  await go(p, "#/settings");
  await p.locator("#reminders").waitFor();
  assert.ok(await p.locator("input[aria-label='Notifications on this device']").isDisabled(), "push needs the site's key first");
  // with the site's key (as on the live site), the switch can be used where the browser supports push
  const q = await newPage();
  await q.goto(BASE + "#/");
  const live = await q.evaluate(async () => (await import("./app/js/config.js")).VAPID_PUBLIC_KEY);
  assert.equal(live.length, 87, "the live site has a public key (87 characters)");
  await q.close();
  await p.selectOption("select[aria-label='Reminder time']", "20:00");
  await p.check("input[aria-label='Email reminders']");
  await until(() => fb.reminds.u1?.email === true, 30_000, "the reminder record");
  const hour = await p.evaluate(() => new Date(new Date().setHours(20, 0, 0, 0)).getUTCHours());
  const r = fb.reminds.u1;
  assert.equal(r.utcHour, hour, "the hour is saved in UTC");
  assert.equal(r.push, false);
  assert.ok(r.tz && typeof r.streak === "number");
  // studying today updates the last study day the sender checks
  await p.evaluate(async () => (await import("./app/js/store.js")).addXP("review", 40)); // 10 XP short of today’s goal
  await go(p, "#/lesson/1/vocab/1");
  await p.click("text=Take the quiz");
  await answerAll(p, true);
  const today = await p.evaluate(() => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; });
  await until(() => fb.reminds.u1?.lastDay === today && fb.reminds.u1.streak === 1, 30_000, "lastDay updated");
  await go(p, "#/account");
  await p.fill("input[aria-label^='Type your password']", "pass word 42");
  await p.click("main button:has-text('Delete my account')");
  await p.locator("main h1:has-text('Create your account')").waitFor();
  assert.equal(fb.reminds.u1, undefined, "reminder record deleted with the account");
  for (let i = errors.length - 1; i >= 0; i--) if (/Failed to load resource.*status of (400|403|404)/.test(errors[i])) errors.splice(i, 1);
  await p.close();
});

await t("accounts: two devices open at once keep both devices' progress", async () => {
  const fb = fakeFirebase();
  const p = await fb.page();
  await p.goto(BASE + "#/signup");
  await p.locator("main h1:has-text('Create your account')").waitFor();
  await p.click("button:has-text('Continue with email')");
  await p.fill("#f-email", "gus@example.com");
  await p.fill("#f-password", "pass word 42");
  await p.click("button:has-text('Sign up')");
  await p.locator(".dashboard").waitFor();
  await p.waitForFunction(() => document.getElementById("sync-dot").dataset.status === "saved");
  // a second device logs in while the first stays open
  const q = await fb.page();
  await q.goto(BASE + "#/login");
  await q.locator("main h1:has-text('Log in')").waitFor();
  await q.fill("#f-email", "gus@example.com");
  await q.fill("#f-password", "pass word 42");
  await q.click("main button:has-text('Log in')");
  await q.locator(".dashboard").waitFor();
  await q.waitForFunction(() => document.getElementById("sync-dot").dataset.status === "saved");
  // each device finishes a different lesson step; neither has seen the other's
  for (const [dev, n] of [[p, 1], [q, 2]]) {
    await go(dev, `#/lesson/${n}/vocab/1`);
    await dev.click("text=Take the quiz");
    await answerAll(dev, true);
  }
  // the later save loses the race, merges the cloud copy and saves again
  await until(() => fb.progress("u1")?.lessons[1] && fb.progress("u1")?.lessons[2], 60_000, "both lessons in the cloud");
  // and both devices have both after a reload
  for (const dev of [p, q]) {
    await go(dev, "#/");
    await dev.reload();
    await dev.locator(".dashboard").waitFor();
    await dev.waitForFunction(() => { const s = JSON.parse(localStorage.getItem("n5-progress:u1")); return s.lessons[1] && s.lessons[2]; }, null, { timeout: 15_000 });
  }
  // the losing device's refused saves (403 within 10 s of the other's, 400 conflict) show as console errors
  for (let i = errors.length - 1; i >= 0; i--) if (/Failed to load resource.*status of (400|403|404|409)/.test(errors[i])) errors.splice(i, 1);
  await p.close(); await q.close();
});

await t("accounts: a device that couldn't read the cloud never overwrites newer cloud progress", async () => {
  const fb = fakeFirebase();
  const p = await fb.page();
  await p.goto(BASE + "#/signup");
  await p.locator("main h1:has-text('Create your account')").waitFor();
  await p.click("button:has-text('Continue with email')");
  await p.fill("#f-email", "fay@example.com");
  await p.fill("#f-password", "pass word 42");
  await p.click("button:has-text('Sign up')");
  await p.locator(".dashboard").waitFor();
  await go(p, "#/lesson/1/vocab/1");
  await p.click("text=Take the quiz");
  await answerAll(p, true);
  await until(() => fb.progress("u1")?.lessons[1], 15_000, "lesson 1 saved from the first device");
  await p.close();
  // a second device, already logged in with an old local copy, opens while the cloud read fails
  const q = await fb.page();
  await q.context().addInitScript(() => {
    if (localStorage.getItem("n5-session")) return;
    localStorage.setItem("n5-session", JSON.stringify({ uid: "u1", email: "fay@example.com", name: "", idToken: "tok-u1", refreshToken: "r", expires: Date.now() + 36e5 }));
    localStorage.setItem("n5-progress:u1", JSON.stringify({ v: 1, created: 1, updated: 1, settings: {}, lessons: {}, srs: {}, tests: {}, activity: {}, streak: { last: null, count: 0 } }));
  });
  fb.flaky.gets = 1;
  await q.goto(BASE + "#/account");
  await q.waitForFunction(() => ["error", "offline"].includes(document.getElementById("sync-dot").dataset.status));
  await q.click("main button:has-text('Save now')");
  await q.waitForFunction(() => document.getElementById("sync-dot").dataset.status === "saved");
  assert.ok(fb.progress("u1").lessons[1], "the cloud still has lesson 1 after the second device saved");
  assert.ok(await q.evaluate(() => JSON.parse(localStorage.getItem("n5-progress:u1")).lessons[1]), "and the second device got it");
  for (let i = errors.length - 1; i >= 0; i--) if (/Failed to load resource.*status of (400|404|503)/.test(errors[i])) errors.splice(i, 1);
  await q.close();
});

await t("diary: feedback, grammar, correction notebook and calendar", async () => {
  const p = await newPage();
  await p.addInitScript(() => {
    globalThis.__N5_AI__ = ({ turns }) => ({ corrected_ja: turns[0].text.replace("だす","です"), praise_en: "Well done", score_0_100: 85,
      sentences: [{ original: "ミナだす。", corrected: "ミナです。", ok: false, notes_en: "Polite form", grammar_id: "n5-l1-g1" },
        { original: "ねます。", corrected: "ねます。", ok: true, notes_en: "Good", grammar_id: "invalid" }] });
  });
  await go(p, "#/diary");
  await p.fill("textarea","ミナだす。おちゃをのみます。ねます。");
  await p.click("text=Check and save");
  await p.waitForSelector(".diary-pair ins");
  await p.waitForSelector('.diary-calendar button');
  assert.equal(await p.locator('main a[href*="/grammar/"]').count(),1);
  await p.locator('main a[href$="/grammar/n5-l1-g1"]').waitFor();
  await p.reload();
  await p.waitForSelector(".diary-calendar button");
  const s = await p.evaluate(() => JSON.parse(localStorage.getItem("n5-progress")));
  assert.equal(Object.keys(s.diary).length,1);
  assert.equal(Object.keys(s.mistakes).length,1);
  assert.equal(Object.values(s.xp)[0],10);
  await p.close();
});

await t("missions: sample offline, live goals, correction, notebook and completion", async () => {
  const p = await newPage();
  await go(p, "#/missions/m01");
  await p.locator("details[open] .bubble").first().waitFor();
  assert.equal(await p.locator(".chat-form").count(), 0);
  await p.evaluate(() => {
    let turn = 0;
    globalThis.__N5_AI__ = () => ({ reply_ja: "はい。", reply_kana: "はい。", goals_met: [++turn],
      correction: turn === 1 ? { original: "ミナだす", better: "ミナです", why_en: "Use desu" } : null });
  });
  await go(p, "#/missions");
  await p.click('a[href="#/missions/m01"]');
  await p.fill(".chat-form input", "ミナだす");
  await p.click("text=Send");
  await p.waitForSelector(".bubble:has-text('Use desu')");
  assert.equal(await p.locator("main li.done").count(), 1);
  await p.fill(".chat-form input", "おくにはどちらですか。");
  await p.click("text=Send");
  await p.waitForSelector("text=Mission complete");
  assert.match(await p.locator("main").innerText(), /2\/2 goals · \+10 XP/);
  assert.equal(await p.evaluate(() => Object.keys(JSON.parse(localStorage.getItem("n5-progress")).mistakes).length), 1);
  await p.close();
});

await t("AI: explain a wrong answer, ask about grammar, talk in Japanese, settings (fake model)", async () => {
  const p = await newPage();
  await p.context().addInitScript(() => {
    globalThis.__aiCalls = [];
    globalThis.__N5_AI__ = async ({ system, turns, schema }) => {
      globalThis.__aiCalls.push({ system, turns, schema: !!schema });
      if (typeof turns === "string") turns = [{ role: "user", text: turns }];
      if (globalThis.__aiFail) throw { kind: globalThis.__aiFail };
      const last = turns[turns.length - 1].text;
      if (schema?.properties?.stars) return { stars: 2, summary: "Nice chat.", good: ["You answered in Japanese."], fixes: [{ said: "がっこうを いきます", better: "がっこうへ いきます", why: "Use へ with いきます." }], words: [{ ja: "がっこう", en: "school" }] };
      if (schema) return { ja: "そうですか 。 いい ですね 。", kana: "そうですか。いいですね。", en: "I see. Nice.", fix: last.includes("を いきます") ? "がっこうへ いきます" : "", note: last.includes("を いきます") ? "Use へ or に with いきます." : "", coach: last === "HELP" ? "Try: わたしは がくせいです (watashi wa gakusei desu)." : "", hints: ["はい、そうです", "いいえ"], goals_done: turns.filter((x) => x.role === "user").length >= 3 ? [1] : [] };
      return `**Because** of the particle.\n\n- point one\n- point two`;
    };
  });
  // a wrong answer in practice mode: "Explain with AI" shows the answer, a follow-up works
  await go(p, "#/lesson/3/grammar/n5-l3-g1");
  await p.click("text=Check yourself");
  await p.locator(".q-card .choice:not([data-correct])").first().click();
  await p.click(".feedback .ai-btn");
  await p.locator(".feedback .ai-a strong:has-text('Because')").waitFor();
  assert.equal(await p.locator(".feedback .ai-a li").count(), 2, "lists are formatted");
  const ctx = await p.evaluate(() => globalThis.__aiCalls[0].turns[0].text);
  assert.match(ctx, /Correct answer: \d\. \S/, "the AI is told the correct answer");
  assert.match(ctx, /Learner chose: /, "and what the learner chose");
  await p.fill(".feedback .ai-ask input", "One more example?");
  await p.click(".feedback .ai-ask button");
  await p.locator(".feedback .ai-q:has-text('One more example?')").waitFor();
  await p.waitForFunction(() => document.querySelectorAll(".feedback .ai-a").length === 2);
  // the grammar page's ask box
  await go(p, "#/lesson/3/grammar/n5-l3-g2");
  await p.fill(".ai-panel input", "Why?");
  await p.click(".ai-panel button[type=submit]");
  await p.locator(".ai-panel .ai-a").waitFor();
  // Talk: a reply, a correction, ideas, and a friendly message when the free limit is reached
  await go(p, "#/chat");
  await p.locator(".topic").nth(6).waitFor(); // the topics appear after the page loads
  assert.equal(await p.locator(".topic").count(), 7);
  await p.click(".topic:has-text('Your weekend')");
  await p.locator("main h1:has-text('Your weekend')").waitFor();
  await p.fill(".chat-form input", "がっこうを いきます");
  await p.click(".chat-form .send");
  await p.locator(".bubble.ai").nth(1).waitFor();
  assert.equal((await p.locator(".bubble.ai").nth(1).locator(".ja").innerText()).trim(), "そうですか。いいですね。", "spaces around punctuation are tidied");
  await p.locator(".bubble.me .fix:has-text('がっこうへ いきます')").waitFor();
  await p.click(".hint-chip >> nth=0");
  assert.equal(await p.inputValue(".chat-form input"), "はい、そうです");
  await p.evaluate(() => { globalThis.__aiFail = "quota"; });
  await p.click(".chat-form .send");
  await p.locator(".chat-status .ai-err:has-text('today')").waitFor();
  assert.equal(await p.inputValue(".chat-form input"), "はい、そうです", "the message is kept to send again");
  assert.equal(await p.locator(".bubble.me").count(), 1);
  await p.reload(); await p.locator("main h1").waitFor();
  assert.equal(await p.locator(".bubble").count(), 3, "the conversation survives a reload");
  await p.click("text=Start again");
  assert.equal(await p.locator(".bubble").count(), 1);
  // Talk with Sora about a lesson: Sora opens, goals tick, Help, the mic, then a feedback report with stars
  await p.evaluate(() => { globalThis.__aiFail = null; globalThis.__N5_LISTEN__ = () => "わたしは がくせいです"; });
  await go(p, "#/lesson/3");
  await p.click(".talk-card");
  await p.locator("main h1:has-text('Talk with Sora')").waitFor();
  await p.locator(".bubble.ai").first().waitFor();
  assert.equal(await p.locator(".bubble.me").count(), 0, "Sora's opener prompt is hidden");
  assert.ok(await p.locator(".goals li").count() >= 2, "the mission has goals");
  await p.click(".help-btn");
  await p.locator(".bubble.ai .coach:has-text('Try:')").waitFor();
  await p.click(".chat-form .mic");
  await p.locator(".bubble.me:has-text('がくせいです')").waitFor();
  await p.waitForFunction(() => document.querySelectorAll(".bubble.ai").length === 3);
  await p.locator(".goals li.done").first().waitFor();
  await p.click(".finish-btn");
  await p.locator(".report .stars").waitFor();
  assert.equal(await p.locator(".report .stars .on").count(), 2);
  await go(p, "#/lesson/3");
  await p.locator(".talk-card:has-text('★★☆')").waitFor();
  // Settings: a personal key is checked, saved only in this browser, and removable
  await go(p, "#/settings");
  await p.fill(".ai-key", "nope");
  await p.click(".set-row button:has-text('Save')");
  assert.equal(await p.evaluate(() => localStorage.getItem("n5-ai-key")), null);
  await p.fill(".ai-key", "AIzaSyTESTTESTTESTTESTTESTTESTTEST12");
  await p.click(".set-row button:has-text('Save')");
  await p.locator(".ai-state:has-text('your own Gemini key')").waitFor();
  assert.ok(!(await p.evaluate(() => Object.keys(localStorage).filter((k) => k !== "n5-ai-key").map((k) => localStorage.getItem(k)).join(""))).includes("AIzaSyTEST"), "the key is kept apart from progress");
  await p.click(".set-row button:has-text('Remove')");
  assert.equal(await p.evaluate(() => localStorage.getItem("n5-ai-key")), null);
  await p.context().close();
});

await t("AI: no buttons when no AI is set up", async () => {
  const p = await newPage();
  await go(p, "#/lesson/3/grammar/n5-l3-g1");
  assert.equal(await p.locator(".ai-panel").count(), 0);
  await p.click("text=Check yourself");
  await p.locator(".q-card .choice:not([data-correct])").first().click();
  assert.equal(await p.locator(".ai-btn").count(), 0);
  await p.context().close();
});

await t("N4: the line, a lesson, its words and grammar", async () => {
  const p = await newPage();
  await go(p, "#/courses");
  await p.waitForSelector(".level-card");
  await p.click(".level-card.n4 > .btn");
  await p.locator("main h1:has-text('JLPT N4')").waitFor();
  const n4cps = readdirSync("data/n4/reading").filter((f) => f.startsWith("checkpoint-")).length;
  assert.equal(await p.locator(".path .node").count(), 25 + n4cps + 1, "25 N4 lessons, the checkpoints and the mock exam");
  await p.click(".path .node >> nth=0");
  await p.locator("main h1:has-text('Lesson 26')").waitFor();
  await go(p, "#/lesson/26/vocab/1");
  await p.locator(".cards .word").nth(7).waitFor();
  await p.click("text=Take the quiz");
  await p.locator(".q-card").waitFor();
  await go(p, "#/lesson/27/grammar/n4-l27-g1");
  await p.locator(".examples li").first().waitFor();
  await go(p, "#/lesson/50/grammar/n4-l50-g4");
  await p.locator(".examples li").first().waitFor();
  await p.click("text=Check yourself");
  await answerAll(p, true);
  const st = await p.evaluate(() => JSON.parse(localStorage.getItem("n5-progress")));
  assert.ok(st.lessons[50].done["g:n4-l50-g4"], "N4 grammar step done");
  await go(p, "#/lesson/26/test");
  await p.click("text=Start the test");
  await p.locator(".q-card").waitFor();
  await go(p, "#/lesson/26/kanji");
  await p.locator(".kanji-grid .card").first().waitFor(); // the page loads kanji parts first
  assert.equal(await p.locator(".kanji-grid .card").count(), 8);
  await go(p, "#/lesson/26/kanji-test");
  await p.click("text=Start the kanji test");
  await p.locator(".q-card").waitFor();
  await go(p, "#/search?q=graduate");
  await p.locator("main :text('lesson 31')").first().waitFor();
  assert.equal(await p.locator(".site-nav a[data-mock]").count(), 0, "no Mock tab: mock exams open from each course");
  await p.context().close();
});

await t("N3: all 25 lessons, grammar, writing, review and mock navigation", async () => {
  const p = await newPage();
  await go(p, "#/courses");
  await p.waitForSelector(".level-card");
  await p.click(".level-card.n3 > .btn");
  await p.locator("main h1:has-text('JLPT N3')").waitFor();
  assert.equal(await p.locator(".path .node:not(.test)").count(), 25);
  for (let n = 51; n <= 75; n++) {
    await go(p, `#/lesson/${n}`);
    await p.locator(`main a[href='#/lesson/${n}/grammar/n3-l${n}-g6']`).first().waitFor();
  }
  await go(p, "#/lesson/51/vocab/1");
  await p.locator(".cards .word").nth(7).waitFor();
  await p.click("text=Take the quiz");
  await answerAll(p);
  await go(p, "#/lesson/51/grammar/n3-l51-g1");
  await p.locator(".examples li").nth(2).waitFor();
  await p.click("text=Check yourself");
  await answerAll(p);
  const st = await p.evaluate(() => JSON.parse(localStorage.getItem("n5-progress")));
  assert.ok(st.lessons[51].done["g:n3-l51-g1"]);
  assert.ok(Object.keys(st.srs).some((k) => k.startsWith("v:n3-l51-")));
  await go(p, "#/lesson/75/write");
  await p.locator(".write-char").waitFor();
  await go(p, "#/lesson/75/kanji-test");
  await p.click("text=Start the kanji test");
  await p.locator(".q-card").waitFor();
  await p.context().close();
});

await t("offline: the service worker serves pages visited before", async () => {
  const ctx = await browser.newContext();
  await ctx.addInitScript(() => { globalThis.__N5_FIREBASE__ = { apiKey: "", projectId: "" }; });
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

// Speaking practice (#/lesson/:n/speak): shadowing with the lesson's example sentences. Listen to the
// sentence, say it into the microphone, and see how close it was (shadow.js). Works where the browser
// has Japanese speech recognition (Chrome, Edge, Safari); elsewhere the page says so.
import { h, page, crumbs, btnLink, btn, notice, link } from "../ui.js";
import * as D from "../data.js";
import * as tts from "../tts.js";
import * as voice from "../voice.js";
import * as store from "../store.js";
import { shadowScore, verdict } from "../shadow.js";
import { rng, shuffle } from "../util.js";

const PER_SESSION = 8;

export async function speak({ n }) {
  const l = await D.lesson(n);
  const points = await D.grammar(l.id);
  const all = points.flatMap((g) => (g.examples || []).filter((e) => e.ja && e.kana).map((e) => ({ ...e, pattern: g.pattern })));
  const cr = crumbs(["#/", "Home"], [`#/lesson/${l.id}`, `Lesson ${l.id}`], "Speaking");
  const title = `Lesson ${l.id} · Speaking practice`;
  const pitch = btnLink("#/lesson/" + l.id + "/pronunciation", "Pronunciation score", "ghost");
  if (!all.length) return page(title, cr, pitch, notice("info", "This lesson has no example sentences to practise yet."));
  if (!voice.supported()) {
    return page(title, cr, pitch, notice("info", "Speaking practice needs speech recognition, which this browser doesn't have. Try Chrome or Edge on a computer or Android, or Safari on iPhone. ",
      "You can still practise out loud: open the ", link(`#/lesson/${l.id}`, "lesson"), " and repeat the examples after the audio."));
  }
  const sentences = shuffle(all, rng()).slice(0, PER_SESSION);
  const root = h("div", { class: "speak" });
  const scores = [];
  const show = (i) => {
    const s = sentences[i];
    const heard = h("p", { class: "heard", lang: "ja", "aria-live": "polite" });
    const result = h("div", { class: "speak-result", role: "status" });
    let tries = 0;
    const mic = btn("Say it", async () => {
      tts.stop();
      mic.disabled = true; mic.classList.add("listening");
      heard.textContent = "Listening…";
      try {
        const text = await voice.listen((part) => { heard.textContent = part; });
        heard.textContent = text ? `You said: ${text}` : "Nothing heard. Press Say it and speak a little louder.";
        if (text) {
          tries++;
          const sc = shadowScore(text, s.ja, s.kana);
          scores[i] = Math.max(scores[i] ?? 0, sc);
          const v = verdict(sc);
          result.replaceChildren(h("p", { class: `speak-score ${v.tone}` }, h("strong", {}, `${sc}%`), " ", v.text));
          next.disabled = false;
        }
      } catch (e) {
        heard.textContent = e.message;
      } finally { mic.disabled = false; mic.classList.remove("listening"); }
    }, "primary lg", "mic");
    const listen = btn("Listen", () => tts.say(s.ja), "lg", "volume-2");
    const slow = btn("Slowly", () => tts.saySlow(s.ja), "ghost", "audio-lines");
    const next = btn(i + 1 < sentences.length ? "Next sentence →" : "See results →", () => (i + 1 < sentences.length ? show(i + 1) : summary()), "ghost");
    next.disabled = true;
    root.replaceChildren(
      h("div", { class: "card speak-card" },
        h("p", { class: "count sub" }, `${i + 1} / ${sentences.length} · ${s.pattern}`),
        h("p", { class: "speak-ja", lang: "ja" }, s.ja),
        h("p", { class: "speak-kana sub", lang: "ja" }, s.kana),
        h("p", { class: "speak-en" }, s.en),
        h("div", { class: "row" }, listen, slow, mic),
        heard, result),
      h("div", { class: "row" }, next, i + 1 < sentences.length ? btn("Skip", () => show(i + 1), "ghost") : null),
      tries === 0 ? h("p", { class: "sub" }, "Tip: listen first, then say the whole sentence at the same speed. Your browser's speech service turns your voice into text; nothing is recorded by this site.") : null);
    if (tts.available()) tts.say(s.ja);
  };
  const summary = () => {
    const done = scores.filter((x) => x != null);
    const avg = done.length ? Math.round(done.reduce((a, b) => a + b, 0) / done.length) : 0;
    if (done.length) store.recordDrill(`speak-${l.id}`, avg);
    root.replaceChildren(h("div", { class: "card results speak-summary" },
      h("h2", { tabindex: "-1" }, done.length ? `Average match: ${avg}%` : "No sentences spoken"),
      h("ul", { class: "speak-list" }, sentences.map((s, i) => h("li", {}, h("span", { lang: "ja" }, s.ja), " ", h("strong", {}, scores[i] != null ? `${scores[i]}%` : "—")))),
      h("div", { class: "row" }, btn("Practise again", () => { scores.length = 0; show(0); }, "primary"),
        link(`#/lesson/${l.id}`, `Back to lesson ${l.id}`))));
    root.querySelector("h2").focus();
  };
  show(0);
  return page(title, cr, pitch, h("p", {}, "Shadowing: listen to each sentence, then say it the same way. You'll see how close it was."), root);
}

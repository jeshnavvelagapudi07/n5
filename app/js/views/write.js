// Writing practice pages: a lesson's kanji (#/lesson/:n/write) or a kana unit (#/kana/:s/:u/write).
// One character at a time on a writing pad (handwriting.js); at the end a summary, and characters
// already in the learner's reviews get a review answer (right if 70%+ of the strokes were right first time).
import { h, page, crumbs, btn, btnLink, notice } from "../ui.js";
import { writePad, loadStrokes } from "../handwriting.js";
import * as D from "../data.js";
import * as K from "../kanacourse.js";
import * as store from "../store.js";

const PASS = 0.7;

function session(chars, all, { key, back, backText }) {
  const root = h("div", { class: "write" });
  const results = [];
  let outline = true;
  const show = (i) => {
    const ch = chars[i];
    const pad = writePad(ch, all[ch], {
      outline,
      onDone: (r) => {
        results[i] = r;
        next.disabled = false;
        next.focus();
      },
    });
    pad.querySelector(".wp-outline input").addEventListener("change", (e) => { outline = e.target.checked; });
    const next = btn(i + 1 < chars.length ? "Next character →" : "See results →", () => (i + 1 < chars.length ? show(i + 1) : summary()), "primary");
    next.disabled = true;
    root.replaceChildren(
      h("div", { class: "write-head" },
        h("span", { class: "count" }, `${i + 1} / ${chars.length}`),
        h("span", { class: "write-char", lang: "ja" }, ch),
        h("span", { class: "sub" }, `${all[ch].p.length} stroke${all[ch].p.length > 1 ? "s" : ""}`)),
      pad,
      h("div", { class: "row write-nav" }, next,
        i + 1 < chars.length ? btn("Skip", () => show(i + 1), "ghost") : null));
  };
  const summary = () => {
    const done = results.filter(Boolean);
    for (const r of done) {
      const k = key(r.char);
      if (store.get().srs[k]) store.review(k, r.firstTry / r.strokes >= PASS);
    }
    const good = done.filter((r) => r.firstTry / r.strokes >= PASS).length;
    root.replaceChildren(h("div", { class: "card write-summary" },
      h("h2", { tabindex: "-1" }, `${good} of ${chars.length} written well`),
      h("p", { class: "sub" }, "Well = at least 70% of the strokes right first time, in the right order and direction."),
      h("ul", { class: "write-list" }, chars.map((ch, i) => {
        const r = results[i];
        const ok = r && r.firstTry / r.strokes >= PASS;
        return h("li", { class: ok ? "ok" : r ? "bad" : "skip" }, h("span", { lang: "ja", class: "write-char" }, ch),
          h("span", { class: "sub" }, r ? `${r.firstTry}/${r.strokes}` : "skipped"));
      })),
      h("div", { class: "row" },
        btn("Write them again", () => { results.length = 0; show(0); }, "primary"),
        btn("Only the ones to work on", () => {
          const again = chars.filter((ch, i) => !(results[i] && results[i].firstTry / results[i].strokes >= PASS));
          if (again.length) { chars = again; results.length = 0; show(0); }
        }, "ghost"),
        btnLink(back, backText, "ghost"))));
    root.querySelector("h2").focus();
  };
  show(0);
  return root;
}

const intro = () => h("p", {}, "Write each character on the pad with your finger, a pen or the mouse, stroke by stroke. Each stroke is checked for place, shape, direction and order.");

export async function lessonWrite({ n }) {
  const l = await D.lesson(n);
  const all = await loadStrokes();
  const chars = (l?.kanji || []).filter((c) => all[c]);
  const cr = crumbs(["#/", "Home"], [`#/lesson/${l.id}`, `Lesson ${l.id}`], [`#/lesson/${l.id}/kanji`, "Kanji"], "Writing");
  if (!chars.length) return page(`Lesson ${l.id} · Writing`, cr, notice("info", "This lesson has no new kanji to write."));
  return page(`Lesson ${l.id} · Write the kanji`, cr, intro(),
    session(chars, all, { key: (c) => `k:${c}`, back: `#/lesson/${l.id}/kanji`, backText: "Back to the kanji" }));
}

export async function kanaWrite({ s, u }) {
  const unit = K.SCRIPTS[s]?.units.find((x) => x.id === Number(u));
  const all = await loadStrokes();
  const chars = [...new Set((unit?.chars || []).flatMap((k) => [...k]))].filter((c) => all[c]);
  const name = s === "k" ? "Katakana" : "Hiragana";
  const cr = crumbs(["#/", "Home"], ["#/kana", "Kana"], [`#/kana/${s}`, name], [`#/kana/${s}/${u}`, `Unit ${u}`], "Writing");
  if (!chars.length) return page("Writing", cr, notice("info", "This unit has no new characters to write."));
  return page(`${name} unit ${u} · Writing`, cr, intro(),
    session(chars, all, { key: (c) => `n:${c}`, back: `#/kana/${s}/${u}`, backText: "Back to the unit" }));
}

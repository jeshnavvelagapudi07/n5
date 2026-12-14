import { h, fill, page, crumbs, link, speakBtn, icon, empty } from "../ui.js";
import * as D from "../data.js";
import { shortMeaning, display } from "../gen.js";
import { T, kanaOnly } from "../kana.js";

const norm = (s) => (s || "").toLowerCase().normalize("NFKC")
  .replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60)).replace(/\s+/g, " ").trim();

export async function search() {
  const [words, grammar, kanji] = await Promise.all([D.vocabRange(1, D.LAST_LESSON), D.grammarRange(1, D.LAST_LESSON), D.kanjiAll()]);
  const idx = {
    words: words.map((w) => ({ w, t: norm([w.kanji, w.kana, w.romaji, w.meaning].join(" | ")) })),
    grammar: grammar.map((g) => ({ g, t: norm([g.pattern, g.title, g.formation].join(" | ")) })),
    kanji: kanji.map((k) => ({ k, t: norm([k.char, k.meanings.join(" "), k.on.join(" "), k.kun.join(" ")].join(" | ")) })),
  };
  const out = h("div", { "aria-live": "polite" });
  const input = h("input", { type: "search", placeholder: "Look up: たべます, tabemasu, eat, 食, は…", "aria-label": "Look up words, grammar and kanji", autofocus: true });
  let timer;
  const q0 = new URLSearchParams(location.hash.split("?")[1] || "").get("q") || "";
  input.value = q0;
  input.addEventListener("input", () => { clearTimeout(timer); timer = setTimeout(run, 120); });

  function run() {
    const q = norm(input.value);
    if (!q) {
      out.replaceChildren(h("p", { class: "sub" }, `Look up any of ${words.length.toLocaleString("en")} words, ${grammar.length} grammar points and ${kanji.length} kanji. Try:`),
        h("div", { class: "row" }, ["たべます", "eat", "日", "て-form", "Friday"].map((t) => h("button", { type: "button", class: "btn btn-soft soft btn-sm small", lang: /[ぁ-ん一-鿿]/.test(t) ? "ja" : null, onclick: () => { input.value = t; run(); input.focus(); } }, t))));
      return;
    }
    const exactFirst = (arr, get) => arr.filter((x) => x.t.includes(q)).sort((a, b) => score(get(a)) - score(get(b)));
    const score = (fields) => (fields.some((f) => norm(f) === q) ? 0 : fields.some((f) => norm(f).startsWith(q)) ? 1 : 2);
    const kw = exactFirst(idx.kanji, (x) => [x.k.char, ...x.k.meanings]).slice(0, 12);
    const gw = exactFirst(idx.grammar, (x) => [x.g.pattern, x.g.title]).slice(0, 15);
    const ww = exactFirst(idx.words, (x) => [x.w.kanji || "", x.w.kana, x.w.romaji, ...x.w.meaning.split("; ")]).slice(0, 40);
    fill(out,
      !kw.length && !gw.length && !ww.length ? empty({ title: "No results.", text: "Try the dictionary form, romaji, or a shorter English word.", art: "icon", ico: "search" }) : null,
      kw.length ? [h("h2", {}, `Kanji (${kw.length})`), h("ul", { class: "results-list" }, kw.map(({ k }) => h("li", {},
        link(`#/lesson/${k.lesson}/kanji`, k.char, "ja big-link"), " ", k.meanings.join(", "), h("span", { class: "sub" }, ` · lesson ${k.lesson}`))))] : null,
      gw.length ? [h("h2", {}, `Grammar (${gw.length})`), h("ul", { class: "results-list" }, gw.map(({ g }) => {
        const n = Number(/-l(\d+)-/.exec(g.id)[1]);
        return h("li", {}, link(`#/lesson/${n}/grammar/${g.id}`, T(g.pattern), "ja"), " — ", T(g.title), h("span", { class: "sub" }, ` · lesson ${n}`));
      }))] : null,
      ww.length ? [h("h2", {}, `Words (${ww.length}${ww.length === 40 ? "+" : ""})`), h("ul", { class: "results-list" }, ww.map(({ w }) => h("li", {},
        link(`#/lesson/${w.lesson}/vocab/${w.part}`, display(w), "ja"), w.kanji && !kanaOnly() ? h("span", { lang: "ja", class: "kana" }, ` ${w.kana}`) : null, " ", speakBtn(w.kana), " ",
        shortMeaning(w.meaning), h("span", { class: "sub" }, ` · lesson ${w.lesson}`))))] : null);
  }
  run();
  return page("Dictionary", crumbs(["#/", "Home"], "Dictionary"), h("div", { class: "search-box" }, icon("search", { size: 22 }), input), out);
}

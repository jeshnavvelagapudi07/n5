import { attachTyping } from "../romaji.js";
import { h, page, toast, btn, link, crumbs } from "../ui.js";
import * as store from "../store.js";
import * as ai from "../ai.js";
import * as D from "../data.js";
import { today } from "../util.js";
import { getMode } from "../kana.js";
import { object, array, string, integer, keepCorrection } from "../feedback.js";

const schema = object({ corrected_ja: string, praise_en: string, score_0_100: integer,
  sentences: array(object({ original: string, corrected: string, ok: { type: "BOOLEAN" },
    notes_en: string, grammar_id: string }, ["grammar_id"])) });

export const validGrammar = (id, points) => points.find(p => p.id === id)?.id || null;
const words = s => typeof Intl.Segmenter === "function"
  ? Array.from(new Intl.Segmenter("ja", { granularity: "word" }).segment(s), t => t.segment) : Array.from(s);

// Longest common subsequence keeps repeated words in their original order.
export function diff(before, after) {
  const a = words(before), b = words(after);
  const table = Array.from({ length: a.length + 1 }, () => new Uint16Array(b.length + 1));
  for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) {
    table[i][j] = a[i] === b[j] ? table[i+1][j+1] + 1 : Math.max(table[i+1][j], table[i][j+1]);
  }
  const left = [], right = [];
  let i = 0, j = 0;
  while (i < a.length || j < b.length) {
    if (a[i] === b[j]) { left.push([a[i++], false]); right.push([b[j++], false]); }
    else if (i < a.length && (j === b.length || table[i+1][j] >= table[i][j+1])) left.push([a[i++], true]);
    else right.push([b[j++], true]);
  }
  return [left, right];
}

function calendar() {
  const month = h("input", { type: "month", "aria-label": "Diary month", value: today().slice(0,7), onchange: draw });
  const days = h("div");
  function draw() {
    const entries = Object.entries(store.get().diary).filter(([id]) => id.startsWith(month.value));
    const [year, m] = month.value.split("-").map(Number);
    const grid = h("div", { class: "diary-calendar" });
    grid.append(...["Su","Mo","Tu","We","Th","Fr","Sa"].map(d => h("span", {}, d)));
    for (let i = 0; i < new Date(year,m-1,1).getDay(); i++) grid.append(h("span"));
    const list = h("div");
    for (let i = 1; i <= new Date(year,m,0).getDate(); i++) {
      const date = month.value + "-" + String(i).padStart(2,"0");
      const items = entries.filter(([id]) => id.startsWith(date));
      const open = () => list.replaceChildren(h("h3", {}, date), ...items.map(([,text]) => h("p", { lang: "ja" }, text)));
      grid.append(items.length ? h("button", { type: "button", onclick: open, "aria-label": date + " entries" }, String(i)) : h("span", {}, String(i)));
      if (items.length) open();
    }
    days.replaceChildren(grid, list);
  }
  draw();
  return h("section", { class: "card" }, h("h2", {}, "Diary calendar"), month, days);
}

export async function diary() {
  const bank = await D.json("diary-prompts.json", ".");
  const settings = store.settings();
  const last = Math.max(settings.known, ...Object.keys(store.get().lessons).map(Number).filter(Number.isFinite));
  const level = settings.examLevel || D.levelOf(last || 1);
  const prompt = bank[level][Math.floor(Date.parse(today()) / 86400000) % 20];
  const input = h("textarea", { rows: 6, maxlength: 400, class: "practice-text", lang: "ja", "aria-label": "Diary entry" });
  const status = h("p", { role: "status" }), result = h("div"), history = h("div", {}, calendar());
  const save = btn("Save entry", () => submit(false), "ghost");
  const check = ai.available() ? btn("Check and save", () => submit(true), "primary") : null;
  const typing = h("input",{type:"checkbox",checked:true});
  const kata = h("input",{type:"checkbox"});
  typing.onchange = () => { kata.disabled = !typing.checked; };
  attachTyping(input,typing,kata);
  const error = h("p",{role:"alert",class:"entry-error"});
  function validate() {
    const value = input.value;
    const count = value.split(/[。！？\n]+/u).filter(s=>s.trim()).length;
    error.textContent = !/[ぁ-ゖァ-ヺ一-鿿]/u.test(value)
      ? "Write in Japanese (hiragana, katakana or kanji). Turn on romaji typing to type with English letters."
      : count > 5 ? "Up to 5 sentences, please." : "";
    save.disabled = !!error.textContent;
    if (check) check.disabled = save.disabled;
    return !save.disabled;
  }
  input.addEventListener("input", () => { status.textContent = ""; validate(); });
  validate();
  async function submit(useAI) {
    const text = input.value.trim();
    if (!validate()) return;
    input.disabled = save.disabled = true;
    if (check) check.disabled = true;
    result.replaceChildren();
    status.textContent = "Saving…";
    try {
      if (useAI) {
        const limit = D.LEVELS[level].last;
        const points = await D.grammarRange(1, limit);
        const ids = points.filter(p => p.id.startsWith(level)).slice(-25).map(p => p.id + " " + p.pattern);
        const r = await ai.ask({ schema, system: "Correct this Japanese diary without changing meaning. Keep original verbatim. Short English notes. Use only " +
          level + " grammar and vocabulary. Script: " + getMode() + ". Optional grammar_id only from " + ids.join(", "),
          turns: text, maxTokens: 3000 });
        if (!result.isConnected) return;
        if (!r?.sentences?.length || !r.corrected_ja || r.sentences.some(s => !s.original || !s.corrected)) throw new Error("Please try checking again.");
        const pair = diff(text, r.corrected_ja.slice(0,800));
        result.append(h("h2", {}, "Feedback · " + Math.max(0,Math.min(100,r.score_0_100)) + "/100"), h("p", {}, r.praise_en),
          h("div", { class: "diary-pair" }, pair.map((parts,i) => h("div", { class: "card" },
            h("strong", {}, i ? "Suggested" : "Original"), h("p", { lang: "ja" }, parts.map(([w,changed]) => changed ? h(i ? "ins" : "del", {}, w) : w))))));
        for (const s of r.sentences) {
          const id = validGrammar(s.grammar_id, points), lesson = id && Number(id.split("-")[1].slice(1));
          result.append(h("p", {}, s.notes_en, " ", id ? link("#/lesson/" + lesson + "/grammar/" + id, "Study this grammar") : null));
          if (!s.ok) keepCorrection(s.original, s.corrected, s.notes_en, id ? { lesson, grammar: [id] } : null);
        }
      }
      store.saveDiary(text);
      history.replaceChildren(calendar()); input.value = "";
      status.textContent = "Saved · +10 XP"; toast("Diary entry saved · +10 XP");
    } catch (err) { status.textContent = err.message; }
    finally { input.disabled = false; validate(); }
  }
  return page("Diary", crumbs(["#/", "Home"], "Diary"),
    h("div", { class: "card" }, h("p", { class: "eyebrow" }, level.toUpperCase() + " · Today"), h("h2", {}, prompt),
      h("p", {}, "Write 1–5 sentences in Japanese. Up to 400 characters. Your latest 200 entries are saved."),
      h("div",{class:"row"},h("label",{},typing," Type romaji → kana"),h("label",{},kata," Katakana")),
      input, error, check ? h("p", { class: "sub" }, "Your text is sent to Google's Gemini to be checked.") : null,
      h("div", { class: "row" }, save, check), status), result, history);
}

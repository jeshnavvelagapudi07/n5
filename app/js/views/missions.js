import { h, page, btn, btnLink, crumbs, jp, notFound } from "../ui.js";
import * as ai from "../ai.js";
import * as D from "../data.js";
import * as store from "../store.js";
import * as voice from "../voice.js";
import { avatar } from "../tutor.js";
import { object, array, string, integer, keepCorrection } from "../feedback.js";

const missions = () => D.json("missions.json", ".");
const schema = object({ reply_ja: string, reply_kana: string, goals_met: array(integer),
  correction: object({ original: string, better: string, why_en: string }) }, ["correction"]);
export const validGoals = (ids, count) => [...new Set(ids.filter(i => Number.isInteger(i) && i >= 1 && i <= count))];

export async function list() {
  const all = await missions();
  return page("Practice missions", crumbs(["#/chat", "Talk"], "Missions"),
    h("p", {}, "Choose a scene at your level. Each mission includes a sample conversation."),
    ...Object.keys(D.LEVELS).map(lv => h("section", {}, h("h2", {}, lv.toUpperCase()),
      h("div", { class: "drills topics" }, all.filter(m => m.level === lv).map(m =>
        h("a", { class: "card drill topic", href: "#/missions/" + m.id },
          h("strong", {}, m.title), h("span", {}, m.scene_en),
          h("span", { class: "sub" }, store.talkStars(m.id) === 3 ? "Completed" : "After lesson " + m.after)))))));
}

function bubble(me, text, kana = text) {
  return h("li", { class: "bubble " + (me ? "me" : "ai") }, me ? null : avatar(32),
    h("div", { class: "body" }, h("strong", { class: "sub" }, me ? "You" : "Partner"), jp(text, kana, { speak: kana })));
}

export async function play({ id }) {
  const m = (await missions()).find(x => x.id === id);
  if (!m) throw notFound("Unknown mission");
  const words = await Promise.all(m.useful.map(k => D.byKey("v:" + k)));
  const done = new Set(), fixes = [], history = [];
  const goals = h("ul", { class: "cards", "aria-live": "polite" });
  function draw() {
    goals.replaceChildren(...m.goals.map((g, i) => h("li", { class: done.has(i+1) ? "done" : "" },
      (done.has(i+1) ? "✓ Done · " : "○ ") + g)));
  }
  draw();
  const active = h("div");
  const root = page(m.title, crumbs(["#/chat", "Talk"], ["#/missions", "Missions"], m.title),
    h("p", {}, m.scene_en), goals,
    h("details", {}, h("summary", {}, "Useful words"), words.map(w => jp((w.kanji || w.kana) + " · " + w.meaning, w.kana + " · " + w.meaning))),
    h("details", { open: !ai.available() }, h("summary", {}, "Sample dialogue"),
      h("ol", { class: "chat-log" }, m.dialogue.map((line,i) => bubble(i % 2, line)))), active);
  if (!ai.available()) return root;
  function start() {
    done.clear(); fixes.length = history.length = 0; draw();
    const log = h("ol", { class: "chat-log", "aria-live": "polite" }, bubble(false, m.opening_ja));
    const input = h("input", { class: "answer-input", maxlength: 300, lang: "ja", "aria-label": "Your reply" });
    const status = h("p", { role: "status" });
    const mic = voice.supported() ? btn("Speak", async () => {
      try { input.value = (await voice.listen(t => { input.value = t; })).slice(0,300); }
      catch (e) { status.textContent = e.message; }
    }, "ghost small") : null;
    const send = h("button", { class: "btn primary", type: "submit" }, "Send");
    const end = btn("End mission", finish, "ghost");
    const form = h("form", { class: "chat-form", onsubmit: submit }, mic, input, send);
    active.replaceChildren(h("p", { class: "sub" }, "Your replies in this mission are sent to Google's Gemini. Corrections go to your notebook."), log, status, form, end);
    function finish() {
      const complete = done.size === m.goals.length;
      const reward = complete && store.talkStars(id) !== 3;
      if (complete) store.recordTalk(id, 3);
      if (reward) store.addXP("mission");
      const title = h("h2", { tabindex: "-1" }, complete ? "Mission complete" : "Mission summary");
      active.replaceChildren(title, h("p", {}, done.size + "/" + m.goals.length + " goals · +" + (reward ? 10 : 0) + " XP"),
        ...fixes, btn("Try again", () => { start(); active.querySelector("input").focus(); }, "primary"), btnLink("#/missions", "All missions"));
      title.focus();
    }
    async function submit(e) {
      e.preventDefault();
      const text = input.value.trim();
      if (!text || send.disabled) return;
      send.disabled = end.disabled = input.disabled = true;
      if (mic) mic.disabled = true;
      status.textContent = "Waiting for a reply…";
      const turn = { role: "user", text };
      try {
        const result = await ai.ask({ system: "Stay in role as " + m.role_ai + ". " + m.scene_en +
          " Your opening was " + m.opening_ja + ". Short " + m.level + " Japanese only through lesson " + m.after +
          ". English only if asked. reply_kana is the same in kana. Return earned goal numbers starting at 1. Only correct actual errors in the last reply, using kana. Goals: " +
          JSON.stringify(m.goals) + ". Already met: " + [...done], turns: [...history, turn], schema });
        if (!active.isConnected) return;
        if (!result?.reply_ja || !result.reply_kana || !Array.isArray(result.goals_met)) throw new Error("Try sending that again.");
        for (const i of validGoals(result.goals_met, m.goals.length)) done.add(i);
        history.push(turn, { role: "model", text: result.reply_ja });
        log.append(bubble(true, text), bubble(false, result.reply_ja, result.reply_kana));
        const c = result.correction;
        if (c?.better && c.original && c.original !== c.better) {
          keepCorrection(c.original, c.better, c.why_en);
          const fix = h("p", { class: "card" }, c.original + " → " + c.better + " · " + c.why_en);
          log.lastChild.append(fix); fixes.push(fix);
        }
        draw(); input.value = ""; status.textContent = "";
        if (done.size === m.goals.length || history.length >= 30) finish();
      } catch (err) { status.textContent = err.message; }
      finally {
        send.disabled = end.disabled = input.disabled = false;
        if (mic) mic.disabled = false;
        if (input.isConnected) input.focus();
      }
    }
  }
  start();
  return root;
}

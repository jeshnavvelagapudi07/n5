// Sora: the site's AI conversation tutor. One conversation engine for lesson talks and free topics.
// Ideas taken from language apps: short missions with goals for beginners (Duolingo Roleplay / Video Call),
// a few things to work on at the end (Speak), help in English when stuck, speaking and listening.
import { h, btn, jp, switchEl, icon } from "./ui.js";
import * as ai from "./ai.js";
import * as tts from "./tts.js";
import * as voice from "./voice.js";
import * as store from "./store.js";
import { aiError } from "./aiui.js";

export const SORA = {
  name: "Sora",
  ja: "そら",
  about: "a cheerful 22-year-old university student in Tokyo who loves trains, ramen and drawing, and helps beginners practise Japanese",
};

/** Sora's picture: a small sky with a cloud (original drawing). */
export function avatar(size = 40) {
  const ns = "http://www.w3.org/2000/svg";
  const el = (tag, attrs, ...kids) => { const e = document.createElementNS(ns, tag); for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v); e.append(...kids); return e; };
  return el("svg", { viewBox: "0 0 40 40", width: size, height: size, class: "sora-av", "aria-hidden": "true" },
    el("defs", {}, el("linearGradient", { id: "sora-sky", x1: 0, y1: 0, x2: 0, y2: 1 }, el("stop", { offset: 0, "stop-color": "#6fa8ff" }), el("stop", { offset: 1, "stop-color": "#bcd8ff" }))),
    el("circle", { cx: 20, cy: 20, r: 20, fill: "url(#sora-sky)" }),
    el("path", { d: "M9 26c-2.6 0-4.4-1.9-4.4-4.2S6.5 17.6 9 17.6c.6-3.6 3.6-6.2 7.3-6.2 3 0 5.6 1.7 6.7 4.3.6-.2 1.2-.3 1.8-.3 3.1 0 5.5 2.3 5.6 5.3 2.1.3 3.6 2 3.6 4 0 2.3-1.9 4.1-4.2 4.1z", fill: "#fff" }),
    el("circle", { cx: 15.5, cy: 21, r: 1.3, fill: "#2c3e66" }), el("circle", { cx: 23.5, cy: 21, r: 1.3, fill: "#2c3e66" }),
    el("path", { d: "M17 24.3c1.6 1.4 3.6 1.4 5.2 0", stroke: "#2c3e66", "stroke-width": 1.3, fill: "none", "stroke-linecap": "round" }),
    el("circle", { cx: 13.2, cy: 23.6, r: 1.4, fill: "#ffb3c1", opacity: .8 }), el("circle", { cx: 25.8, cy: 23.6, r: 1.4, fill: "#ffb3c1", opacity: .8 }));
}

const TURN = {
  type: "OBJECT",
  properties: {
    ja: { type: "STRING", description: "Your reply in Japanese. Put a space after each word with its particles, as in beginner textbooks: わたしは がくせいです。" },
    kana: { type: "STRING", description: "The same reply with kanji written in hiragana. Words normally written in katakana (ラーメン, コーヒー, names) stay in katakana. Same spaces." },
    en: { type: "STRING", description: "A natural English translation of your reply." },
    fix: { type: "STRING", description: "Only about the learner's LAST message (never an earlier one): if it is ungrammatical, a corrected version of that same sentence in kana with spaces. A correct sentence is never 'fixed' because you expected a different tense or meaning. Otherwise empty." },
    note: { type: "STRING", description: "If fix is not empty, one short English sentence explaining it. Otherwise empty." },
    coach: { type: "STRING", description: "Usually empty. If the learner asked for help or wrote in English: a short English explanation and a suggested Japanese answer (kana, with romaji in brackets)." },
    hints: { type: "ARRAY", items: { type: "STRING" }, description: "Two short things the learner could say next, in kana with spaces." },
    goals_done: { type: "ARRAY", items: { type: "INTEGER" }, description: "Numbers of the mission goals the learner has completed so far in the whole conversation (empty if none or no goals)." },
  },
  required: ["ja", "kana", "en", "fix", "note", "coach", "hints", "goals_done"],
};

const REPORT = {
  type: "OBJECT",
  properties: {
    stars: { type: "INTEGER", description: "1, 2 or 3: how well the learner did for their level (3 = goals met with few mistakes)." },
    summary: { type: "STRING", description: "One or two encouraging English sentences about the conversation." },
    good: { type: "ARRAY", items: { type: "STRING" }, description: "Up to two things the learner did well (English, short)." },
    fixes: { type: "ARRAY", description: "Up to three most useful corrections, from the learner's own messages.",
      items: { type: "OBJECT", properties: { said: { type: "STRING" }, better: { type: "STRING" }, why: { type: "STRING" } }, required: ["said", "better", "why"] } },
    words: { type: "ARRAY", description: "Up to four useful Japanese words or phrases from the conversation to remember.",
      items: { type: "OBJECT", properties: { ja: { type: "STRING" }, en: { type: "STRING" } }, required: ["ja", "en"] } },
  },
  required: ["stars", "summary", "good", "fixes", "words"],
};

/** Rules every conversation shares; `scene` says who Sora is playing and what is practised. */
export function systemPrompt(scene, goals) {
  return `You are ${SORA.name} (${SORA.ja}), ${SORA.about}.
${scene}
Your Japanese must be perfectly natural and grammatical: the learner copies what you say. Re-read each sentence before answering (e.g. テニスを しませんか, never テニスを ませんか). Write foreign words, sports and country names in katakana (インド, テニス), never hiragana.
Speak simple polite Japanese (です／ます) at the learner's level: at most two short sentences per reply, usually ending with one easy question.
Stay consistent with what you said before. Don't call the learner あなた; ask naturally (おなまえは？, おしごとは？). Keep everything friendly and suitable for all ages.
The learner may type in kana, kanji or romaji; romaji, missing kanji, hiragana for a katakana word or missing punctuation is never a mistake. Any tense that makes sense is correct (しました about last weekend is fine).
Fill "fix" only for real mistakes (particle, verb form, wrong word, word order); otherwise fix and note must be empty strings.
If the learner writes HELP, or asks something in English, keep the Japanese reply short and simple and put an English explanation plus a suggested answer in "coach".
${goals?.length ? `The learner's mission has these goals. Steer the conversation so they can reach them, one at a time:\n${goals.map((g, i) => `${i + 1}. ${g}`).join("\n")}\nIn goals_done list every goal number the learner has already achieved in the conversation. Be strict: a goal counts only when the learner's OWN messages clearly did it (e.g. for an introduction: they actually said their name and at least one more detail). Your own words, HELP or a one-word answer don't count.` : "There are no mission goals: goals_done is always empty."}`;
}

/** On logout: drop every Talk conversation kept in this tab. */
export function forgetTalks() {
  try { Object.keys(sessionStorage).filter((k) => k.startsWith("n5-talk-") || k.startsWith("n5-chat-")).forEach((k) => sessionStorage.removeItem(k)); } catch {}
}

const tidy = (s) => String(s || "").replace(/[ 　]+/g, " ").replace(/ ?([、。！？!?」』）]) ?/g, "$1").replace(/([「『（]) /g, "$1").trim();
export { tidy };

/** A particle straight before a verb ending means the verb went missing: テニスを ませんか. */
export const broken = (s) => /[をにへでがと][\s　]+(ます|ません|ましょう|ました)/u.test(String(s || ""));

/**
 * A conversation with Sora.
 * @param {object} o
 * @param {string} o.key         where the conversation is kept in this tab (sessionStorage) and its stars are saved
 * @param {string} o.scene       who Sora plays and what is practised (goes into the system prompt)
 * @param {object} [o.first]     Sora's fixed first line {ja, kana, en}; without it Sora opens (one AI request)
 * @param {string[]} [o.goals]   mission goals (English) shown as a checklist
 * @param {number} [o.maxTurns]  learner messages per conversation
 */
export function conversation({ key, scene, first = null, goals = [], maxTurns = 12 }) {
  const SKEY = `n5-talk-${key}`;
  const saved = (() => { try { return JSON.parse(sessionStorage.getItem(SKEY)); } catch { return null; } })();
  let msgs = saved?.msgs || (first ? [{ from: "ai", ...first, hints: [] }] : []);
  let done = new Set(saved?.done || []);
  let report = saved?.report || null;
  let busy = false;
  const pref = (k, d) => (sessionStorage.getItem(k) ?? d) === "1";
  let showEn = pref("n5-chat-en", "0");
  let speakOn = pref("n5-talk-voice", "1");
  const system = systemPrompt(scene, goals);
  const persist = () => { try { sessionStorage.setItem(SKEY, JSON.stringify({ msgs, done: [...done], report })); } catch {} };

  const log = h("ol", { class: "chat-log", "aria-live": "polite" });
  const goalList = goals.length ? h("ol", { class: "goals" }) : null;
  const input = h("input", { type: "text", class: "answer-input", lang: "ja", maxlength: "120", autocomplete: "off", "aria-label": "Your message in Japanese", placeholder: "にほんごで どうぞ…" });
  const sendBtn = h("button", { type: "submit", class: "btn btn-primary send" }, icon("send", { size: 18 }), h("span", {}, "Send"));
  const mic = voice.supported() ? h("button", { type: "button", class: "btn mic", "aria-label": "Speak your answer", title: "Speak (Japanese)", onclick: () => talk() }, icon("mic", { size: 20 })) : null;
  const status = h("div", { class: "chat-status" });
  const hints = h("div", { class: "chat-hints" });
  const form = h("form", { class: "chat-form", onsubmit: (e) => { e.preventDefault(); send(input.value); } }, mic, input, sendBtn);
  const helpBtn = btn("Help", () => send("HELP", "Help, please 🙋"), "ghost small help-btn", "message-circle-question-mark");
  const finishBtn = btn("Finish & get feedback", () => finish(), "small finish-btn", "sparkles");
  const tools = h("div", { class: "row talk-actions" }, helpBtn, finishBtn);
  const reportBox = h("div", { class: "talk-report" });

  const turns = () => msgs.filter((m) => m.from === "me" && !m.hidden).length;
  const bubble = (m) => m.from === "ai"
    ? h("li", { class: "bubble ai" }, h("div", { class: "who" }, avatar(32)),
        h("div", { class: "body" }, jp(m.ja, m.kana, { speak: null }),
          h("div", { class: "b-tools" }, h("button", { type: "button", class: "icon-btn speak", "aria-label": `Listen: ${m.kana}`, onclick: () => tts.sayAs(m.kana, "F") }, icon("volume-2", { size: 18 }))),
          showEn && m.en ? h("p", { class: "en" }, m.en) : null,
          m.coach ? h("div", { class: "coach" }, icon("sparkles", { size: 14 }), h("span", {}, m.coach)) : null))
    : h("li", { class: "bubble me" }, h("div", { class: "body" }, h("p", { lang: "ja", class: "ja" }, m.shown || m.text),
        m.fix ? h("div", { class: "fix" }, h("p", {}, icon("sparkles", { size: 14 }), " Better: ", h("span", { lang: "ja" }, m.fix)), m.note ? h("p", { class: "sub" }, m.note) : null) : null));

  function draw() {
    log.replaceChildren(...msgs.filter((m) => !m.hidden).map(bubble));
    goalList?.replaceChildren(...goals.map((g, i) => h("li", { class: done.has(i + 1) ? "done" : "" },
      h("span", { class: "tick", "aria-hidden": "true" }, done.has(i + 1) ? icon("check", { size: 14 }) : String(i + 1)), h("span", {}, g),
      done.has(i + 1) ? h("span", { class: "visually-hidden" }, " (done)") : null)));
    const last = msgs[msgs.length - 1];
    hints.replaceChildren(...(!report && last?.from === "ai" && last.hints?.length ? [h("span", { class: "sub" }, "Ideas:"), ...last.hints.slice(0, 3).map((x) =>
      h("button", { type: "button", class: "chip hint-chip", lang: "ja", onclick: () => { input.value = x; input.focus(); } }, x))] : []));
    const over = turns() >= maxTurns || !!report;
    form.hidden = over;
    helpBtn.hidden = over;
    finishBtn.disabled = busy || turns() < 2;
    finishBtn.hidden = !!report;
    if (report) reportBox.replaceChildren(reportView(report));
    else if (turns() >= maxTurns) status.replaceChildren(h("p", { class: "notice ok" }, icon("party-popper", { size: 20 }), h("span", {}, "That's the end of this conversation. Get your feedback!")));
    else if (goals.length && done.size >= goals.length && !status.querySelector(".ai-err")) status.replaceChildren(h("p", { class: "notice ok mission-done" }, icon("party-popper", { size: 20 }), h("span", {}, "Mission complete! Keep chatting, or finish to get your feedback.")));
  }

  async function ask(conv) {
    return ai.ask({ system, turns: conv, schema: TURN, temperature: 0.6, maxTokens: 2500, thinking: "medium" });
  }
  const convOf = () => msgs.map((m) => ({ role: m.from === "ai" ? "model" : "user", text: m.from === "ai" ? m.ja : m.text }));

  async function reply() {
    const wait = h("li", { class: "bubble ai wait" }, h("div", { class: "who" }, avatar(32)), h("div", { class: "body" }, h("span", { class: "dots", "aria-label": "Sora is typing" }, h("i"), h("i"), h("i"))));
    log.append(wait);
    status.replaceChildren();
    wait.scrollIntoView?.({ block: "nearest", behavior: "smooth" });
    let r = await ask(convOf());
    // the small model sometimes drops a verb (テニスを ませんか): ask once more, pointing at the slip
    if (r?.ja && broken(r.ja)) {
      try {
        const again = await ask([...convOf(), { role: "model", text: r.ja }, { role: "user", text: `(Note from the app, not the learner: your reply "${r.ja}" is missing a verb before ます／ません／ましょう. Reply again with the corrected sentence.)` }]);
        if (again?.ja && !broken(again.ja)) r = again;
      } catch {}
    }
    if (!r?.ja) throw new ai.AIError("empty", "The AI gave an empty answer. Try again.");
    const me = msgs[msgs.length - 1];
    if (me?.from === "me" && !me.hidden && r.fix && r.note && r.fix.replace(/\s/g, "") !== me.text.replace(/\s/g, "")) { me.fix = tidy(r.fix); me.note = r.note; }
    for (const g of r.goals_done || []) if (g >= 1 && g <= goals.length) done.add(g);
    const m = { from: "ai", ja: tidy(r.ja), kana: tidy(r.kana || r.ja), en: r.en || "", coach: r.coach || "", hints: Array.isArray(r.hints) ? r.hints.map(tidy) : [] };
    msgs.push(m);
    persist();
    draw();
    if (speakOn) tts.sayAs(m.kana, "F");
  }

  async function send(text, shown = null) {
    text = String(text).trim();
    if (!text || busy) return;
    busy = true; sendBtn.disabled = true; if (!shown) input.value = "";
    msgs.push({ from: "me", text, ...(shown ? { shown } : {}) });
    draw();
    try { await reply(); }
    catch (err) {
      msgs.pop();
      if (!shown) input.value = text;
      draw();
      status.replaceChildren(aiError(err));
    } finally {
      busy = false; sendBtn.disabled = false; draw();
      input.focus({ preventScroll: true });
    }
  }

  async function talk() {
    if (busy) return;
    if (voice.listening()) { voice.stop(); return; }
    mic.classList.add("on"); status.replaceChildren(h("p", { class: "sub listening" }, icon("mic", { size: 16 }), " Listening… speak in Japanese"));
    try {
      const heard = await voice.listen((t) => { input.value = t; });
      mic.classList.remove("on"); status.replaceChildren();
      if (heard) send(heard);
    } catch (err) {
      mic.classList.remove("on");
      status.replaceChildren(h("p", { class: "notice error" }, icon("circle-x", { size: 20 }), h("span", {}, err.message)));
    }
  }

  async function finish() {
    if (busy || turns() < 2) return;
    busy = true; draw();
    status.replaceChildren(h("p", { class: "ai-wait" }, h("span", { class: "dots", "aria-hidden": "true" }, h("i"), h("i"), h("i")), " Sora is writing your feedback…"));
    try {
      const transcript = msgs.filter((m) => !m.hidden).map((m) => `${m.from === "ai" ? "Sora" : "Learner"}: ${m.from === "ai" ? m.ja : m.text}`).join("\n");
      const r = await ai.ask({ system: `You are ${SORA.name}, a kind Japanese tutor. Give short, encouraging feedback in English to a learner (JLPT N5–N3 level) about their part of this conversation. Only use the learner's own messages for corrections; HELP is not a mistake. List in fixes ONLY sentences that are ungrammatical or use a wrong word; never list a correct sentence, a tense choice that makes sense, or an off-topic answer. If there were no real mistakes, fixes is empty. Stars: 3 = goals reached with few mistakes, 2 = good try, 1 = very short or many mistakes.`,
        turns: `${goals.length ? `Mission goals:\n${goals.map((g, i) => `${i + 1}. ${g}${done.has(i + 1) ? " (done)" : ""}`).join("\n")}\n\n` : ""}Conversation:\n${transcript}`,
        schema: REPORT, temperature: 0.3, maxTokens: 2500, thinking: "medium" });
      const same = (a, b) => String(a || "").replace(/[\s。、！？!?]/g, "") === String(b || "").replace(/[\s。、！？!?]/g, "");
      report = { ...r, fixes: (r.fixes || []).filter((f) => f.better && !same(f.said, f.better)), stars: Math.max(1, Math.min(3, Number(r.stars) || 1)) };
      store.recordTalk(key, report.stars);
      persist();
      status.replaceChildren();
    } catch (err) { status.replaceChildren(aiError(err)); }
    finally { busy = false; draw(); }
  }

  function restart() {
    voice.stop(); tts.stop();
    msgs = first ? [{ from: "ai", ...first, hints: [] }] : [];
    done = new Set(); report = null;
    sessionStorage.removeItem(SKEY);
    status.replaceChildren(); reportBox.replaceChildren();
    draw();
    if (!first) open();
    input.focus();
  }

  async function open() {
    busy = true; draw();
    msgs.push({ from: "me", hidden: true, text: "(Start the conversation now: greet me in Japanese and begin.)" });
    try { await reply(); }
    catch (err) { msgs.pop(); status.replaceChildren(aiError(err), btn("Try again", () => { status.replaceChildren(); open(); }, "small")); }
    finally { busy = false; draw(); }
  }

  draw();
  if (!msgs.length) open();
  else if (speakOn && msgs.length === 1 && msgs[0].from === "ai") { /* don't talk before the learner has done anything */ }

  return h("div", { class: "talk" },
    h("div", { class: "row chat-tools" },
      h("div", { class: "sora-card" }, avatar(44), h("div", {}, h("strong", {}, `${SORA.name} `, h("span", { lang: "ja", class: "sub" }, SORA.ja)), h("p", { class: "sub" }, "Your AI conversation partner"))),
      h("div", { class: "row", style: "margin:0;gap:var(--s-4)" },
        h("label", { class: "row tog" }, switchEl(speakOn, (v) => { speakOn = v; sessionStorage.setItem("n5-talk-voice", v ? "1" : "0"); if (!v) tts.stop(); }, "Sora speaks aloud"), h("span", {}, "Voice")),
        h("label", { class: "row tog" }, switchEl(showEn, (v) => { showEn = v; sessionStorage.setItem("n5-chat-en", v ? "1" : "0"); draw(); }, "Show English"), h("span", {}, "Show English")),
        btn("Start again", restart, "ghost small", "rotate-ccw"))),
    goalList ? h("section", { class: "mission" }, h("h2", {}, icon("target", { size: 18 }), " Your mission"), goalList) : null,
    h("div", { class: "chat" }, log, status, hints, form, tools, reportBox),
    h("p", { class: "sub" }, `Up to ${maxTurns} messages. Type or ${voice.supported() ? "press the mic and speak" : "speak (in Chrome or Edge)"}; write HELP or ask in English if you're stuck. Messages go to Google's Gemini AI to get a reply; don't share personal details.`));
}

function reportView(r) {
  return h("section", { class: "card report", "aria-label": "Feedback" },
    h("div", { class: "stars", role: "img", "aria-label": `${r.stars} of 3 stars` }, [1, 2, 3].map((k) => h("span", { class: k <= r.stars ? "on" : "" }, "★"))),
    h("h2", {}, "Sora's feedback"),
    h("p", {}, r.summary),
    r.good?.length ? [h("h3", {}, "What went well"), h("ul", {}, r.good.slice(0, 2).map((g) => h("li", {}, g)))] : null,
    r.fixes?.length ? [h("h3", {}, "Things to work on"), h("ul", { class: "fixes" }, r.fixes.slice(0, 3).map((f) => h("li", {},
      h("p", {}, h("span", { lang: "ja", class: "said" }, f.said), " → ", h("strong", { lang: "ja" }, f.better)), h("p", { class: "sub" }, f.why))))] : null,
    r.words?.length ? [h("h3", {}, "Words to remember"), h("ul", { class: "words" }, r.words.slice(0, 4).map((w) => h("li", {}, h("span", { lang: "ja" }, w.ja), " — ", w.en)))] : null);
}

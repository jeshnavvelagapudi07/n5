// Talk in Japanese: role-play conversations with the AI at N5 level, with gentle corrections.
import { h, page, crumbs, btn, jp, speakBtn, notFound, switchEl, icon } from "../ui.js";
import * as ai from "../ai.js";
import { aiError } from "../aiui.js";

// Each topic opens with a fixed line, so starting a conversation costs nothing.
export const TOPICS = [
  { id: "intro", jp: "じこしょうかい", en: "Introduce yourself", ico: "hand",
    role: "a friendly Japanese student meeting the learner for the first time at a school party. Ask about their name, country, job or school, and hobbies, one thing at a time.",
    first: { ja: "初めまして。わたしは 田中です。お名前は？", kana: "はじめまして。わたしは たなかです。おなまえは？", en: "Nice to meet you. I'm Tanaka. What's your name?" } },
  { id: "shop", jp: "かいもの", en: "Shopping", ico: "shopping-bag",
    role: "a shop assistant in a small shop that sells bags, umbrellas, watches and T-shirts, with prices in yen. Help the learner choose and buy something. Use これ, それ, あれ, いくらですか and ～を ください.",
    first: { ja: "いらっしゃいませ。かばんも かさも ありますよ。", kana: "いらっしゃいませ。かばんも かさも ありますよ。", en: "Welcome. We have bags and umbrellas too." } },
  { id: "food", jp: "レストラン", en: "At a restaurant", ico: "utensils",
    role: "a waiter at a small Japanese restaurant. The menu: ramen 800 yen, sushi 1,500 yen, tempura 1,200 yen, curry 900 yen, tea, coffee, juice and beer. Take the learner's order.",
    first: { ja: "いらっしゃいませ。何に しますか。", kana: "いらっしゃいませ。なにに しますか。", en: "Welcome. What will you have?" } },
  { id: "way", jp: "みちを きく", en: "Asking the way", ico: "map",
    role: "a kind person at a station exit. The learner is looking for a place (post office, bank, hospital, convenience store, library). Give simple directions with まっすぐ, みぎ, ひだり, となり, まえ and かど.",
    first: { ja: "すみません、どう しましたか。", kana: "すみません、どう しましたか。", en: "Excuse me, is something wrong? (Can I help?)" } },
  { id: "weekend", jp: "しゅうまつ", en: "Your weekend", ico: "calendar",
    role: "a Japanese friend chatting on Monday morning about what you both did at the weekend and what you will do next weekend. Use past ました forms.",
    first: { ja: "おはよう ございます。週末は 何を しましたか。", kana: "おはよう ございます。しゅうまつは なにを しましたか。", en: "Good morning. What did you do at the weekend?" } },
  { id: "day", jp: "まいにちの せいかつ", en: "Your daily life", ico: "sun",
    role: "a classmate asking about the learner's daily routine: what time they get up, breakfast, how they go to school or work, what they do in the evening.",
    first: { ja: "毎日 何時に 起きますか。", kana: "まいにち なんじに おきますか。", en: "What time do you get up every day?" } },
  { id: "free", jp: "じゆうに はなす", en: "Free talk", ico: "message-circle",
    role: "a friendly Japanese conversation partner. Talk about anything the learner wants to talk about.",
    first: { ja: "こんにちは。今日は 何を 話しましょうか。", kana: "こんにちは。きょうは なにを はなしましょうか。", en: "Hello. What shall we talk about today?" } },
];

/** Learner messages per conversation: enough to practise, without spending the shared free quota. */
export const MAX_TURNS = 15;

const SCHEMA = {
  type: "OBJECT",
  properties: {
    ja: { type: "STRING", description: "Your reply in Japanese. Only N5 kanji. Put a space after each word with its particles, as in beginner textbooks: わたしは がくせいです。" },
    kana: { type: "STRING", description: "The same reply with kanji written in hiragana. Words normally written in katakana (ラーメン, コーヒー, names) stay in katakana. Same spaces." },
    en: { type: "STRING", description: "A natural English translation of your reply." },
    fix: { type: "STRING", description: "If the learner's last message had a mistake, a natural corrected version in kana with spaces. Otherwise empty." },
    note: { type: "STRING", description: "If fix is not empty, one short English sentence explaining the mistake. If the learner wrote English, how to say it in Japanese. Otherwise empty." },
    hints: { type: "ARRAY", items: { type: "STRING" }, description: "Two short things the learner could say next, in kana with spaces." },
  },
  required: ["ja", "kana", "en", "fix", "note", "hints"],
};

const system = (t) => `You are ${t.role}
This is a role-play with a beginner learning Japanese for the JLPT N5 (Minna no Nihongo lessons 1–25).
Your Japanese must be perfectly natural and grammatical: a learner copies what you say.
Speak only Japanese the learner knows: polite です/ます forms, N5 vocabulary and grammar, at most two short sentences. No keigo such as いかがですか or ございます (except fixed greetings).
Stay consistent with what you said before (prices, places, times).
Keep the conversation going: usually end with one simple question.
The learner may type in kana, kanji or romaji; understand all of them. Romaji or missing kanji is never a mistake.
Fill "fix" only when the learner's Japanese is really wrong (wrong particle, verb form, word, or word order). If it is acceptable, fix and note must be empty strings.
Stay in the role and keep everything friendly and suitable for all ages.`;

/** No spaces around Japanese punctuation, single spaces elsewhere. */
export const tidy = (s) => String(s || "").replace(/[ 　]+/g, " ").replace(/ ?([、。！？!?」』）]) ?/g, "$1").replace(/([「『（]) /g, "$1").trim();

const KEY = (id) => `n5-chat-${id}`;
const load = (id) => { try { return JSON.parse(sessionStorage.getItem(KEY(id))) || null; } catch { return null; } };
const save = (id, msgs) => { try { sessionStorage.setItem(KEY(id), JSON.stringify(msgs)); } catch {} };

export function chatList() {
  return page({ title: "Talk in Japanese", eyebrow: "会話 · AI practice", crumbs: crumbs(["#/", "Home"], "Talk") },
    h("p", { class: "lead" }, "Short role-play conversations with an AI partner who speaks only N5 Japanese. Type in kana, kanji or romaji: it answers, and quietly fixes your mistakes."),
    ai.available() ? null : h("p", { class: "notice" }, icon("info", { size: 20 }), h("span", {}, "AI isn't set up on this site yet.")),
    h("div", { class: "drills topics" }, TOPICS.map((t) => h("a", { class: "card drill topic", href: `#/chat/${t.id}` },
      h("span", { class: "m", lang: "ja" }, icon(t.ico, { size: 18 }), " ", t.jp),
      h("span", { class: "t" }, t.en),
      h("span", { class: "sub", lang: "ja" }, t.first.kana)))),
    h("p", { class: "sub" }, "Uses Google's free Gemini AI, so it can stop for the day when the free limit is reached. Your messages are sent to Google to get a reply; don't type personal details."));
}

export function chat({ id }) {
  const t = TOPICS.find((x) => x.id === id);
  if (!t) throw notFound("That conversation topic doesn't exist.");
  let msgs = load(id) || [{ from: "ai", ...t.first, hints: [] }];
  let showEn = sessionStorage.getItem("n5-chat-en") === "1";
  let busy = false;

  const log = h("ol", { class: "chat-log", "aria-live": "polite" });
  const input = h("input", { type: "text", class: "answer-input", lang: "ja", maxlength: "120", autocomplete: "off", "aria-label": "Your message in Japanese", placeholder: "にほんごで どうぞ…" });
  const sendBtn = h("button", { type: "submit", class: "btn btn-primary send" }, icon("send", { size: 18 }), h("span", {}, "Send"));
  const status = h("div", { class: "chat-status" });
  const hints = h("div", { class: "chat-hints" });
  const form = h("form", { class: "chat-form", onsubmit: (e) => { e.preventDefault(); send(input.value); } }, input, sendBtn);

  const turns = () => msgs.filter((m) => m.from === "me").length;
  const bubble = (m) => m.from === "ai"
    ? h("li", { class: "bubble ai" }, h("div", { class: "who", "aria-hidden": "true" }, "AI"),
        h("div", { class: "body" }, jp(m.ja, m.kana, { speak: m.kana }), showEn ? h("p", { class: "en" }, m.en) : null))
    : h("li", { class: "bubble me" }, h("div", { class: "body" }, h("p", { lang: "ja", class: "ja" }, m.text),
        m.fix ? h("div", { class: "fix" }, h("p", {}, icon("sparkles", { size: 14 }), " Better: ", h("span", { lang: "ja" }, m.fix)), m.note ? h("p", { class: "sub" }, m.note) : null) : null));

  function draw() {
    log.replaceChildren(...msgs.map(bubble));
    const last = msgs[msgs.length - 1];
    hints.replaceChildren(...(last.from === "ai" && last.hints?.length ? [h("span", { class: "sub" }, "Ideas:"), ...last.hints.slice(0, 3).map((x) =>
      h("button", { type: "button", class: "chip hint-chip", lang: "ja", onclick: () => { input.value = x; input.focus(); } }, x))] : []));
    const done = turns() >= MAX_TURNS;
    form.hidden = done;
    if (done) status.replaceChildren(h("p", { class: "notice ok" }, icon("party-popper", { size: 20 }), h("span", {}, "Great practice! That's the end of this conversation. Start again or try another topic.")));
  }

  async function send(text) {
    text = String(text).trim();
    if (!text || busy) return;
    busy = true; input.value = ""; sendBtn.disabled = true;
    msgs.push({ from: "me", text });
    draw();
    const wait = h("li", { class: "bubble ai wait" }, h("div", { class: "who", "aria-hidden": "true" }, "AI"), h("div", { class: "body" }, h("span", { class: "dots", "aria-label": "Typing" }, h("i"), h("i"), h("i"))));
    log.append(wait);
    status.replaceChildren();
    wait.scrollIntoView({ block: "nearest", behavior: "smooth" });
    try {
      const conv = msgs.map((m) => ({ role: m.from === "ai" ? "model" : "user", text: m.from === "ai" ? m.ja : m.text }));
      const r = await ai.ask({ system: system(t), turns: conv, schema: SCHEMA, temperature: 0.6, maxTokens: 1500 });
      if (!r?.ja) throw new ai.AIError("empty", "The AI gave an empty answer. Try again.");
      const me = msgs[msgs.length - 1];
      if (r.fix && r.note && r.fix.replace(/\s/g, "") !== text.replace(/\s/g, "")) { me.fix = tidy(r.fix); me.note = r.note || ""; }
      msgs.push({ from: "ai", ja: tidy(r.ja), kana: tidy(r.kana || r.ja), en: r.en || "", hints: Array.isArray(r.hints) ? r.hints.map(tidy) : [] });
      save(id, msgs);
      draw();
    } catch (err) {
      msgs.pop();
      input.value = text;
      draw();
      status.replaceChildren(aiError(err));
    } finally {
      busy = false; sendBtn.disabled = false;
      input.focus({ preventScroll: true });
    }
  }

  draw();
  return page({ title: t.en, eyebrow: `会話 · ${t.jp}`, crumbs: crumbs(["#/", "Home"], ["#/chat", "Talk"], t.en) },
    h("div", { class: "row chat-tools" },
      h("label", { class: "row", style: "margin:0;gap:8px" }, switchEl(showEn, (v) => { showEn = v; sessionStorage.setItem("n5-chat-en", v ? "1" : "0"); draw(); }, "Show English"), h("span", {}, "Show English")),
      btn("Start again", () => { msgs = [{ from: "ai", ...t.first, hints: [] }]; sessionStorage.removeItem(KEY(id)); status.replaceChildren(); draw(); input.focus(); }, "ghost small", "rotate-ccw")),
    h("div", { class: "chat" }, log, status, hints, form),
    h("p", { class: "sub" }, `Up to ${MAX_TURNS} messages per conversation. Messages are sent to Google's Gemini AI to get a reply; don't type personal details.`));
}

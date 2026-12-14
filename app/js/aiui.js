// AI help on the page: "Explain with AI" on wrong answers, and an "Ask about this" box.
// Shared by every level (N5, N4 and N3): callers pass plain text describing what's on screen.
import { h, btn } from "./ui.js";
import { icon } from "./icons.js";
import * as ai from "./ai.js";

const TEACHER = `You are a kind, clear Japanese teacher for an English-speaking learner studying for the JLPT N5, N4 and N3 (Minna no Nihongo lessons 1–25 are N5, 26–50 are N4, and original lessons 51–75 are N3).
Write in plain English. Keep it short: under 120 words, two or three short paragraphs or a short list.
Quote Japanese exactly as written in the question, and add romaji in brackets after Japanese you add yourself.
Any example you make up must use only grammar and vocabulary up to the lesson in the question (N5 only for lessons 1–25).
No headings, no greetings. Use **bold** for the one or two key words.`;

/** Tiny safe formatter for model text: paragraphs, "- " lists and **bold**. Builds nodes, never HTML. */
export function rich(text) {
  const inline = (s) => s.split(/(\*\*[^*]+\*\*)/).filter(Boolean).map((p) => (p.startsWith("**") && p.endsWith("**") ? h("strong", {}, p.slice(2, -2)) : p.replace(/\*/g, "")));
  return String(text).trim().split(/\n\s*\n/).map((block) => {
    const lines = block.split("\n").map((l) => l.trim()).filter(Boolean);
    if (lines.length && lines.every((l) => /^[-*•]\s|^\d+[.)]\s/.test(l))) return h("ul", {}, lines.map((l) => h("li", {}, inline(l.replace(/^([-*•]|\d+[.)])\s+/, "")))));
    return lines.map((l) => h("p", {}, inline(l)));
  });
}

/** An error from the AI, written for learners, with a way to Settings when a key would help. */
export function aiError(err) {
  const msg = err instanceof ai.AIError ? err.message : "Something went wrong with the AI. Try again.";
  return h("div", { class: "notice error ai-err", role: "alert" }, icon("circle-x", { size: 20 }),
    h("div", {}, h("p", {}, msg), err?.kind && ["off", "quota", "limit", "key"].includes(err.kind) ? h("p", {}, h("a", { href: "#/settings" }, "AI settings →")) : null));
}

/**
 * A panel that asks the AI and shows the answer, then lets the learner ask a follow-up.
 * @param {string} context  what is on screen (question, choices, answers…)
 * @param {string} first    the first question to the AI
 * @param {string} cacheKey keeps the first answer in this browser
 */
function thread(context, first, cacheKey) {
  const turns = [{ role: "user", text: `${context}\n\n${first}` }];
  const log = h("div", { class: "ai-log", "aria-live": "polite" });
  const input = h("input", { type: "text", class: "answer-input", maxlength: "300", placeholder: "Ask a follow-up question…", "aria-label": "Follow-up question", lang: "en" });
  const form = h("form", { class: "ai-ask", hidden: true, onsubmit: (e) => { e.preventDefault(); const q = input.value.trim(); if (q) { input.value = ""; go(q); } } },
    input, h("button", { type: "submit", class: "btn btn-sm", "aria-label": "Send" }, icon("send", { size: 16 })));
  const box = h("div", { class: "ai-box" }, h("p", { class: "ai-tag" }, icon("sparkles", { size: 16 }), "AI explanation", h("span", { class: "ai-warn" }, "· can make mistakes")), log, form);

  async function go(followUp) {
    if (followUp) { turns.push({ role: "user", text: followUp }); log.append(h("p", { class: "ai-q" }, followUp)); }
    const wait = h("p", { class: "ai-wait" }, h("span", { class: "dots", "aria-hidden": "true" }, h("i"), h("i"), h("i")), " Thinking…");
    log.append(wait); form.hidden = true;
    try {
      const text = await ai.ask({ system: TEACHER, turns, cacheKey: followUp ? null : cacheKey });
      turns.push({ role: "model", text });
      wait.replaceWith(h("div", { class: "ai-a" }, rich(text)));
      if (turns.length < 9) form.hidden = false; // a few follow-ups, then the free quota is better spent elsewhere
    } catch (err) {
      if (followUp) turns.pop();
      wait.replaceWith(aiError(err));
      form.hidden = !followUp;
    }
  }
  go(null);
  return box;
}

/** "Explain with AI" — a button that turns into an explanation of why the answer was wrong. */
export function explainButton(q, picked) {
  if (!ai.available()) return null;
  const holder = h("div", { class: "ai-holder" });
  const b = btn("Explain with AI", () => { b.remove(); holder.append(thread(describe(q, picked), "Explain why my answer is wrong and the correct answer is right.", explainKey(q, picked))); }, "soft small ai-btn", "sparkles");
  holder.append(b);
  return holder;
}

/** "Ask about this" — an open question box about a page (a grammar point, a passage…). */
export function askBox(context, { label = "Ask the AI about this", placeholder = "For example: when do I use this instead of …?" } = {}) {
  if (!ai.available()) return null;
  const input = h("input", { type: "text", class: "answer-input", maxlength: "300", placeholder, "aria-label": label, lang: "en" });
  const out = h("div", {});
  const form = h("form", { class: "ai-ask", onsubmit: (e) => {
    e.preventDefault();
    const q = input.value.trim();
    if (!q) return input.focus();
    input.value = "";
    out.replaceChildren(thread(context, q, null));
  } }, input, h("button", { type: "submit", class: "btn btn-sm btn-primary" }, icon("sparkles", { size: 16 }), "Ask"));
  return h("section", { class: "ai-panel" }, h("h2", {}, icon("message-circle-question-mark", { size: 20 }), label), form, out);
}

const strip = (s) => String(s ?? "").replace(/\s+/g, " ").trim();

/** Plain-text description of a question for the AI: what was asked, the choices, both answers. */
export function describe(q, picked) {
  const parts = [];
  if (q.passage) parts.push(`Reading passage “${q.passage.title}”:\n${q.passage.text.join("\n")}`);
  if (q.listening) {
    const l = q.listening;
    parts.push(`Listening (the learner heard this):\n${[l.intro?.ja, l.situation?.ja, ...l.script.map((x) => `${{ M: "Man", F: "Woman", N: "Narrator" }[x.speaker] || ""}: ${x.ja}`), l.question?.ja].filter(Boolean).join("\n")}`);
  }
  const prompt = strip(q.sentence || q.prompt || q.label);
  if (prompt) parts.push(`Question: ${prompt}${q.underline ? ` (underlined: ${q.underline})` : ""}`);
  if (q.label && q.label !== prompt) parts.push(`Instruction: ${strip(q.label)}`);
  if (q.input) {
    parts.push(`Correct answer: ${q.input.show}`, `Learner typed: ${picked ?? "(nothing)"}`);
  } else {
    parts.push(`Choices:\n${q.choices.map((c, n) => `${n + 1}. ${c}`).join("\n")}`,
      `Correct answer: ${q.answer + 1}. ${q.choices[q.answer]}`,
      `Learner chose: ${picked == null ? "(no answer)" : `${picked + 1}. ${q.choices[picked]}`}`);
  }
  if (q.full) parts.push(`Full sentence: ${q.full}`);
  if (q.why) parts.push(`The site's short explanation: ${q.why}`);
  return parts.join("\n\n");
}

const explainKey = (q, picked) => `ex:${hash(describe(q, picked))}`;
function hash(s) { let x = 5381; for (let i = 0; i < s.length; i++) x = (x * 33 + s.charCodeAt(i)) >>> 0; return x.toString(36); }

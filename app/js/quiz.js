// The question runner used by every quiz, test and exam.
//   practice mode: answer → instant feedback → next
//   exam mode:     move freely, change answers, timer, submit at the end
import { h, fill, jp, btn, btnLink, chip, bar, ring, icon, speakBtn } from "./ui.js";
import { choicePanel, scene } from "./pictures.js";
import * as fx from "./fx.js";
import { TYPE_LABELS, heardOnly } from "./gen.js";
import { pct, fmtClock } from "./util.js";
import * as tts from "./tts.js";
import * as audio from "./audio.js";
import { T } from "./kana.js";
import { setGuard } from "./router.js";
import { explainButton } from "./aiui.js";
import * as store from "./store.js";

const EN_TYPES = new Set(["meaning", "kanji-meaning", "kana-read"]);

/** Is answer p right? Typed questions (q.input) check the text; others compare the choice index. */
export const isRight = (q, p) => (q.input ? p !== null && p !== "" && q.input.check(p) : p === q.answer);
const correctText = (q) => (q.input ? q.input.show : q.choices[q.answer]);

export function studyLink(ref) {
  if (!ref?.lesson) return null;
  const n = ref.lesson;
  if (ref.grammar?.length) return [`#/lesson/${n}/grammar/${ref.grammar[0]}`, `Review the grammar (lesson ${n})`];
  if (ref.kanji) return [`#/lesson/${n}/kanji`, `Review lesson ${n} kanji`];
  if (ref.vocabId) return [`#/lesson/${n}/vocab/${ref.part || 1}`, `Review lesson ${n} words`];
  return [`#/lesson/${n}`, `Go to lesson ${n}`];
}

/**
 * opts: { title, questions, mode, timeLimit?, passMark?, onAnswer?(q, ok), onDone?(result) → element|void,
 *         onRetry?, backHref, backText, intro?, notebook? (false: answers don't go into the mistake notebook) }
 */
export function runQuiz(root, opts) {
  const qs = opts.questions;
  const visited = new Set();
  const exam = opts.mode === "exam";
  const picked = new Array(qs.length).fill(null);
  const locked = new Array(qs.length).fill(false);
  let i = 0, finished = false, timer = null, endsAt = null;
  let noVoice = false;
  tts.ready().then((ok) => { noVoice = !ok; if (qs[i]?.listening && !finished) render(); });

  const wrap = h("div", { class: "quiz" });
  root.replaceChildren(wrap);
  setGuard(() => (!finished && picked.some((p) => p !== null) ? "Leave this quiz? Your answers so far will be lost." : null));

  if (exam && opts.timeLimit) {
    endsAt = Date.now() + opts.timeLimit * 1000;
    timer = setInterval(tick, 500);
  }
  function tick() {
    const left = (endsAt - Date.now()) / 1000;
    const el = wrap.querySelector(".timer");
    if (el) { el.querySelector(".tv").textContent = fmtClock(left); el.classList.toggle("low", left < 60); }
    if (left <= 0) finish(true);
  }

  const onKey = (e) => {
    if (finished || e.target.closest?.("input, textarea, select") || e.metaKey || e.ctrlKey || e.altKey) return;
    const n = "1234".indexOf(e.key);
    if (n >= 0 && n < qs[i].choices.length && !qs[i].input) { e.preventDefault(); choose(n); }
    else if (e.key === "Enter" && !exam && locked[i] && !e.target.closest?.("button, a")) { e.preventDefault(); next(); }
    else if (exam && e.key === "ArrowRight" && i < qs.length - 1) { i++; render(); }
    else if (exam && e.key === "ArrowLeft" && i > 0) { i--; render(); }
  };
  document.addEventListener("keydown", onKey);
  const cleanup = () => { clearInterval(timer); document.removeEventListener("keydown", onKey); tts.stop(); audio.stop(); setGuard(null); };
  window.addEventListener("hashchange", function off() { if (!document.body.contains(wrap)) { cleanup(); window.removeEventListener("hashchange", off); } });

  function choose(n) {
    if (finished || (locked[i] && !exam)) return;
    picked[i] = n;
    if (!exam) {
      locked[i] = true;
      opts.onAnswer?.(qs[i], isRight(qs[i], n));
      if (opts.notebook !== false) store.noteAnswer(qs[i], isRight(qs[i], n));
    }
    render(true);
    if (!exam) react(isRight(qs[i], n));
  }

  /** Feedback you can feel: a chime and a few petals when right, a low tone when wrong. */
  function react(ok) {
    if (ok) { fx.sfx.right(); fx.burst(wrap.querySelector(".choice.right, .answer-input.right"), { count: 10, spread: 0.8 }); }
    else fx.sfx.wrong();
  }

  function next() {
    tts.stop(); audio.stop();
    if (i < qs.length - 1) { i++; render(); }
    else finish(false);
  }

  function finish(timeUp) {
    if (finished) return;
    if (exam && !timeUp) {
      const blank = picked.filter((p) => p === null).length;
      if (blank && !confirm(`${blank} question${blank > 1 ? "s are" : " is"} unanswered. Submit anyway?`)) return;
    }
    finished = true;
    cleanup();
    if (exam) qs.forEach((q, k) => { opts.onAnswer?.(q, isRight(q, picked[k])); if (opts.notebook !== false && picked[k] !== null) store.noteAnswer(q, isRight(q, picked[k])); });
    const result = summarize(qs, picked, opts.passMark);
    result.timeUp = timeUp;
    const custom = opts.onDone?.(result);
    wrap.replaceChildren(custom || results(result, opts));
    wrap.querySelector("h2")?.focus();
    window.scrollTo({ top: 0 });
    if (result.passed && (opts.passMark ?? 70) > 0) { fx.sfx.done(); setTimeout(() => fx.shower(), 250); }
  }

  function render(keepFocus = false) {
    const q = qs[i];
    if (!visited.has(i)) {
      visited.add(i);
      wrap.dataset.questionId = q.id;
      store.markSeen([q]);
    }
    const answered = picked[i] !== null;
    const reveal = !exam && locked[i];
    const lang = EN_TYPES.has(q.type) ? "en" : "ja";
    const head = h("div", { class: "quiz-head" },
      h("span", { class: "count" }, `${i + 1} / ${qs.length}`),
      bar(pct(exam ? picked.filter((p) => p !== null).length : i + (reveal ? 1 : 0), qs.length), "Progress"),
      exam && endsAt ? h("span", { class: "timer", role: "timer", "aria-live": "off" }, icon("timer", { size: 16 }), h("span", { class: "tv" }, fmtClock((endsAt - Date.now()) / 1000))) : null);

    // Reveal spoken options only after the learner answers.
    const hideOptions = q.listening && heardOnly(q.listening.type) && !reveal;
    const choiceEls = q.choices.map((c, n) => {
      let cls = "choice";
      if (reveal && n === q.answer) cls += " right";
      else if (reveal && n === picked[i]) cls += " wrong";
      else if (exam && n === picked[i]) cls += " picked";
      return h("button", { type: "button", class: cls, lang, "aria-pressed": String(picked[i] === n), "aria-label": hideOptions ? String(n + 1) : null, disabled: reveal,
        "data-correct": globalThis.__N5_TEST__ && n === q.answer ? "1" : null,
        onclick: () => choose(n) }, h("span", { class: "num", "aria-hidden": "true" }, n + 1), " ", hideOptions ? "" : c,
        reveal && n === q.answer ? h("span", { class: "mark" }, icon("circle-check", { size: 22, label: "Correct answer" }))
          : reveal && n === picked[i] ? h("span", { class: "mark" }, icon("circle-x", { size: 22, label: "Your answer" })) : null);
    });
    const answerArea = q.input ? typedInput(q) : h("div", { class: "choices", role: "group", "aria-label": "Answers" }, choiceEls);

    const body = h("div", { class: `q-card ${keepFocus ? "again" : ""}` },
      q.passage ? passageView(q.passage, reveal) : null,
      q.listening ? listeningView(q.listening, reveal) : null,
      h("p", { class: "q-label" }, q.label, " ", chip(TYPE_LABELS[q.type] || q.type)),
      hideOptions && q.type === "summary" ? null : promptView(q, noVoice),
      answerArea);

    const nav = exam
      ? h("div", { class: "quiz-nav" },
          btn("← Back", () => { audio.stop(); i--; render(); }, i === 0 ? "hidden" : "ghost"),
          i < qs.length - 1 ? btn("Next →", () => { audio.stop(); i++; render(); }, answered ? "primary" : "") : btn("Submit", () => finish(false), "primary"),
          palette())
      : reveal
        ? h("div", { class: `quiz-nav revealed ${isRight(q, picked[i]) ? "ok" : "bad"}` }, feedback(q, picked[i]),
            btn(i < qs.length - 1 ? "Next →" : "See results", next, "primary next lg"))
        : h("div", { class: "quiz-nav" }, h("span", { class: "hint" }, icon("keyboard", { size: 16 }), q.input ? "Enter to check" : "Keys 1–4 to answer"));

    fill(wrap, opts.title ? h("h2", { class: "quiz-title", tabindex: "-1" }, opts.title) : null, head, body, nav);
    if (exam && endsAt) tick();
    if (keepFocus) (wrap.querySelector(".next") || wrap.querySelector(".choice[aria-pressed=true]"))?.focus();
    else {
      wrap.querySelector(".q-card")?.scrollIntoView({ block: "nearest" });
      const inp = wrap.querySelector(".typed input:not([disabled])");
      if (inp) inp.focus({ preventScroll: true });
      if (q.listenOnly && !noVoice) tts.say(q.listenOnly);
    }
  }

  function typedInput(q) {
    const reveal = !exam && locked[i];
    const ok = reveal && isRight(q, picked[i]);
    const input = h("input", { type: "text", class: `answer-input ${reveal ? (ok ? "right" : "wrong") : ""}`, value: picked[i] ?? "", disabled: reveal,
      autocomplete: "off", autocapitalize: "off", spellcheck: false, inputmode: "latin", lang: "en", "aria-label": "Your answer", placeholder: q.input.placeholder || "",
      "data-answer": globalThis.__N5_TEST__ ? q.input.show : null,
      oninput: exam ? (e) => { picked[i] = e.target.value.trim() || null; } : null,
      onkeydown: (e) => {
        if (e.key !== "Enter") return;
        e.preventDefault();
        if (exam) { picked[i] = e.target.value.trim() || null; if (i < qs.length - 1) { i++; render(); } }
        else check(e.target.value);
      } });
    const check = (v) => {
      if (!String(v).trim()) { input.focus(); return; }
      picked[i] = String(v).trim();
      locked[i] = true;
      opts.onAnswer?.(q, isRight(q, picked[i]));
      render(true);
    };
    return h("div", { class: "typed" }, input, !exam && !reveal ? btn("Check", () => check(input.value), "primary check") : null);
  }

  function palette() {
    return h("details", { class: "palette" }, h("summary", {}, `Questions (${picked.filter((p) => p !== null).length}/${qs.length} answered)`),
      h("div", { class: "grid" }, qs.map((_, k) => h("button", { type: "button", class: `pal ${picked[k] !== null ? "done" : ""} ${k === i ? "cur" : ""}`,
        "aria-label": `Question ${k + 1}${picked[k] !== null ? ", answered" : ""}`, onclick: () => { i = k; render(); } }, k + 1))),
      btn("Submit now", () => finish(false), "small"));
  }

  render();
  return { finish };
}

function promptView(q, noVoice) {
  if (q.listenOnly && noVoice) return h("p", { class: "prompt en" }, q.input?.show || q.why?.match(/heard (\S+):/)?.[1], h("span", { class: "sub" }, " (this device has no Japanese voice, so here is the sound written in romaji)"));
  if (q.listenOnly) return h("div", { class: "prompt listen" }, h("button", { type: "button", class: "btn btn-lg listen-btn", onclick: () => tts.say(q.listenOnly), "aria-label": "Play the sound again" }, icon("volume-2", { size: 20 }), "Play again"),
    h("p", { class: "sub" }, "No sound? Turn up the volume, or install a Japanese voice in your device's speech settings."));
  if (q.promptLang === "en") return h("p", { class: "prompt en" }, q.prompt);
  if (!q.prompt) return null;
  return h("div", { class: "prompt" },
    h("p", { lang: "ja", class: `ja ${q.prompt.length <= 6 ? "huge" : ""}` }, q.prompt, q.speak ? [" ", speakBtn(q.speak)] : null),
    q.sub ? h("p", { class: "sub", lang: /[ぁ-ん]/.test(q.sub) ? "ja" : "en" }, q.sub) : null);
}

const PRAISE = ["Correct!", "Nice!", "That's right!", "Great job!", "Correct — well done!"];
const pick = (a) => a[Math.floor(Math.random() * a.length)];

function feedback(q, p) {
  const ok = isRight(q, p);
  const study = studyLink(q.ref);
  return h("div", { class: `feedback ${ok ? "ok" : "bad"}`, role: "status", "aria-live": "polite" },
    h("p", { class: "verdict" }, icon(ok ? "circle-check" : "circle-x", { size: 22 }), h("span", {}, ok ? pick(PRAISE) : q.input ? `The answer is: ${q.input.show}` : `The answer is ${q.answer + 1}: ${q.choices[q.answer]}`)),
    q.full ? h("p", { lang: "ja", class: "ja-line" }, q.full) : null,
    q.why ? h("p", { class: "why" }, q.why) : null,
    !ok && q.memoryStory ? h("p", { class: "memory-story" }, "Memory story. ", q.memoryStory) : null,
    ok ? (q.srsKey?.startsWith("g:") && study ? btnLink(study[0], study[1], "soft small study-link") : null) : h("div", { class: "fb-actions" },
      study ? h("a", { href: study[0], class: "btn btn-soft btn-sm study-link" }, icon("book-open", { size: 16 }), study[1]) : null,
      explainButton(q, p)));
}

export function passageView(p, showEn) {
  return h("article", { class: `passage ${p.type}` },
    h("h3", { lang: "ja" }, T(p.title)),
    p.text.map((t, k) => jp(t, p.kana[k])),
    h("details", { class: "translation", open: !!showEn },
      h("summary", {}, showEn ? "English translation" : "English translation (try without it first)"),
      p.en.map((t) => h("p", {}, t))));
}

/** A listening item: its recording (play and replay), the situation, and the script once answered. */
export function listeningView(it, showScript) {
  const status = h("span", { class: "playing", "aria-live": "polite" });
  const scriptEl = h("ol", { class: "script" }, it.script.map((l) => h("li", { class: `sp-${l.speaker}` },
    h("span", { class: "who" }, { M: "男", F: "女", N: "" }[l.speaker]), jp(l.ja, l.kana))));
  return h("div", { class: "listening" },
    h("div", { class: "row" },
      btn("Play", () => { status.textContent = "Playing…"; audio.playOne(it.id, () => { status.textContent = ""; }).catch(() => { status.textContent = "Press Play again to start the audio."; }); }, "primary", "play"),
      btn("Stop", () => { audio.stop(); status.textContent = ""; }, "ghost", "square"), status),
    ["task", "point"].includes(it.type) ? choicePanel(it.choices, it.question?.ja) : null,
    it.type === "expression" ? h("figure", { class: "scene-box" }, scene(it.situation?.ja)) : null,
    // The situation is in the picture and the recording; its words only after answering.
    showScript && it.situation ? jp(it.situation.ja, it.situation.kana) : null,
    showScript && it.situation?.en ? h("p", { class: "sub" }, it.situation.en) : null,
    // The script only after answering: reading it first would turn listening into reading.
    showScript && it.script.length ? h("details", { class: "script-box" }, h("summary", {}, "Script"), scriptEl,
      it.en ? h("p", { class: "sub" }, it.en) : null) : null);
}

export function summarize(qs, picked, passMark = 70) {
  const byType = {}, bySection = {};
  let ok = 0;
  const items = qs.map((q, k) => {
    const right = isRight(q, picked[k]);
    ok += right;
    for (const [m, key] of [[byType, q.type], [bySection, q.section]]) {
      m[key] ||= { ok: 0, total: 0 };
      m[key].ok += right; m[key].total++;
    }
    return { q, picked: picked[k], right };
  });
  const score = pct(ok, qs.length);
  return { ok, total: qs.length, score, passed: score >= passMark, passMark, byType, bySection, items };
}

export function results(r, opts = {}) {
  const wrong = r.items.filter((x) => !x.right);
  const top = r.passed && r.score >= 90;
  return h("div", { class: "results" },
    h("div", { class: `card result-hero ${r.passed ? "pass" : "fail"} ${top ? "top" : ""}` },
      ring(r.score / 100, { size: 120, stroke: 8, label: `Score ${r.score}%`, center: `${r.score}%` }),
      h("div", {},
        h("h2", { tabindex: "-1" }, opts.resultTitle || "Results"),
        h("p", { class: `score ${r.passed ? "pass" : "fail"}` }, h("span", { class: "pc" }, `${r.score}%`), `${r.ok} / ${r.total} correct`),
        h("p", { class: "result-msg" }, r.passed ? (top ? "Excellent — mastered!" : "Passed — nice work.") : `Not yet — you need ${r.passMark}%. Review the items below and try again.`)),
      r.passed ? h("div", { class: `hanko ${top ? "" : "matcha"}`, lang: "ja", "aria-hidden": "true" }, top ? "優" : "合格") : null),
    r.timeUp ? h("p", { class: "notice" }, icon("timer", { size: 20 }), h("span", {}, "Time's up — your answers were submitted.")) : null,
    breakdown(r.byType),
    wrong.length ? [h("h3", {}, `Review your mistakes (${wrong.length})`), h("ol", { class: "mistakes" }, wrong.map(mistake))] : h("p", { class: "perfect" }, icon("party-popper", { size: 22 }), "No mistakes — a perfect score."),
    h("div", { class: "row" },
      opts.onRetry ? btn("Try again", opts.onRetry, "primary") : null,
      opts.backHref ? btnLink(val(opts.backHref), val(opts.backText) || "Back") : null));
}

const val = (x) => (typeof x === "function" ? x() : x);

export function breakdown(byType) {
  return h("table", { class: "breakdown" }, h("thead", {}, h("tr", {}, h("th", {}, "Question type"), h("th", {}, "Score"))),
    h("tbody", {}, Object.entries(byType).map(([t, v]) => h("tr", {}, h("td", {}, TYPE_LABELS[t] || t), h("td", {}, `${v.ok}/${v.total}`, " ", bar(pct(v.ok, v.total), TYPE_LABELS[t] || t))))));
}

function mistake({ q, picked }) {
  const study = studyLink(q.ref);
  return h("li", {},
    q.passage ? h("p", { class: "sub" }, `From “${q.passage.title}”`) : null,
    q.listening ? h("details", {}, h("summary", {}, "Script"), q.listening.script.map((l) => jp(`${l.speaker === "M" ? "男" : l.speaker === "F" ? "女" : ""}：${l.ja}`, l.kana)), q.listening.en ? h("p", { class: "sub" }, q.listening.en) : null) : null,
    q.listenOnly ? h("p", {}, icon("volume-2", { size: 16 }), " (listening question)") : h("p", { lang: q.promptLang === "en" ? "en" : "ja", class: "ja" }, q.prompt || q.label),
    h("p", {}, "Your answer: ", picked === null ? "—" : q.input ? picked : q.choices[picked], " · Correct: ", h("strong", {}, correctText(q))),
    q.full ? h("p", { lang: "ja" }, q.full) : null,
    q.why ? h("p", { class: "why" }, q.why) : null,
    study ? h("p", { class: "study" }, h("a", { href: study[0], class: "btn ghost small" }, icon("book-open", { size: 16 }), " ", study[1], " →")) : null,
    explainButton(q, picked));
}

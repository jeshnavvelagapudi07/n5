// Mistake notebook (#/mistakes): every question answered wrong in a lesson quiz, test, checkpoint or mock exam
// (store.noteAnswer). Answer one right twice — here or anywhere it comes up again — and it leaves the notebook.
import { h, page, crumbs, btn, btnLink, empty, seg, link, toast } from "../ui.js";
import { runQuiz } from "../quiz.js";
import * as store from "../store.js";
import { rng, shuffle } from "../util.js";

const SESSION = 20;
const KINDS = [["all", "All"], ["vocab", "Words"], ["grammar", "Grammar"], ["kanji", "Kanji"], ["kana", "Kana"]];
const kindOf = (q) => (q.section === "kanji" || /^kanji/.test(q.type || "") ? "kanji" : q.section === "kana" || /kana|romaji/.test(q.type || "") ? "kana" : q.section === "grammar" || q.section === "reading" ? "grammar" : "vocab");
const fmt = new Intl.DateTimeFormat("en", { day: "numeric", month: "short" });

export function mistakes() {
  const root = h("div");
  let kind = "all";
  const draw = () => {
    const all = store.mistakes();
    if (!all.length) {
      return root.replaceChildren(empty({ title: "No mistakes to practise", text: "Questions you get wrong in lessons, tests and mock exams are collected here. Answer one right twice and it leaves the notebook.", action: btnLink("#/", "Back home", "primary") }));
    }
    const list = kind === "all" ? all : all.filter((m) => kindOf(m.q) === kind);
    const counts = Object.fromEntries(KINDS.map(([k]) => [k, k === "all" ? all.length : all.filter((m) => kindOf(m.q) === k).length]));
    root.replaceChildren(
      h("div", { class: "card review-hero" },
        h("p", { class: "big-count" }, String(all.length), h("span", {}, `mistake${all.length > 1 ? "s" : ""} to fix`)),
        h("p", { class: "sub" }, `Practise up to ${SESSION} at a time, the most-missed first. Answer one right twice and it leaves the notebook.`),
        h("div", { class: "row" }, btn(`Practise ${Math.min(SESSION, list.length)} ${kind === "all" ? "" : KINDS.find(([k]) => k === kind)[1].toLowerCase() + " "}now →`, () => practise(list), "primary lg"))),
      seg("kind", KINDS.filter(([k]) => counts[k]).map(([k, t]) => [k, `${t} ${counts[k]}`]), kind, (v) => { kind = v; draw(); }, "Show"),
      h("ul", { class: "mistake-list" }, list.map((m) => h("li", { class: "card mistake", "data-lookup-lesson": m.q.ref?.lesson },
        h("p", { class: "sub" }, `${m.q.label || "Choose the best answer."} · missed ${m.wrong}×${m.right ? `, right ${m.right}× since` : ""} · ${fmt.format(m.last)}`),
        h("p", { class: "m-prompt", lang: "ja" }, m.q.prompt, m.q.sub ? h("span", { class: "sub" }, ` (${m.q.sub})`) : null),
        h("p", { class: "m-answer" }, "Answer: ", h("strong", { lang: "ja" }, m.q.choices[m.q.answer])),
        m.q.why ? h("p", { class: "sub m-why" }, m.q.why) : null,
        h("div", { class: "row" },
          m.q.ref?.lesson ? link(`#/lesson/${m.q.ref.lesson}${m.q.ref.grammar ? `/grammar/${m.q.ref.grammar}` : ""}`, `Study it in lesson ${m.q.ref.lesson}`) : null,
          btn("I've got it — remove", () => { store.dropMistake(m.id); toast("Removed from the notebook."); draw(); }, "ghost small"))))));
  };

  function practise(list) {
    const r = rng();
    const pickList = [...list].sort((a, b) => b.wrong - a.wrong || b.last - a.last).slice(0, SESSION);
    const qs = shuffle(pickList, r).map((m) => {
      const correct = m.q.choices[m.q.answer];
      const choices = shuffle(m.q.choices, r);
      return { ...m.q, id: m.id, choices, answer: choices.indexOf(correct), label: m.q.label || "Choose the best answer." };
    });
    runQuiz(root, {
      title: "Mistake notebook", questions: qs, mode: "practice", passMark: 0,
      onDone: (res) => {
        const left = store.mistakes().length;
        return h("div", { class: "card results" },
          h("h2", { tabindex: "-1" }, `${res.ok} of ${res.total} right`),
          h("p", {}, left ? `${left} still in the notebook. Each needs two right answers to leave.` : "The notebook is empty. Well done!"),
          h("div", { class: "row" }, left ? btn("Practise again", () => draw(), "primary") : btnLink("#/", "Back home", "primary")));
      },
    });
  }

  draw();
  return page({ title: "Mistake notebook", eyebrow: "Learn from what you missed", lead: "Every question you got wrong in lessons, tests and mock exams, in one place." }, crumbs(["#/", "Home"], ["#/reviews", "Reviews"], "Mistakes"), root);
}

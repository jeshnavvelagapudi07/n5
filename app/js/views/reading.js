import { h, page, btn, btnLink, crumbs } from "../ui.js";
import { json, LEVELS } from "../data.js";
import { kanaOnly, getMode } from "../kana.js";
import * as store from "../store.js";
import { runQuiz } from "../quiz.js";

const index = () => json("stories.json", ".");
const title = s => kanaOnly() ? s.title.kana : s.title.ja;

export async function library() {
  const stories = await index();
  return page({ title: "Reading", eyebrow: "Short stories", lead: "Follow Mina, Ken and Yuki through three levels of Japanese. Finish a lesson to open its stories." },
    btnLink("#/import", "Practice with your own text", "ghost"),
    ...Object.keys(LEVELS).map(level => {
      const list = stories.filter(s => s.level === level).sort((a,b) => a.after - b.after);
      const read = list.filter(s => store.get().reading[s.id]?.done).length;
      return h("section", {}, h("h2", {}, level.toUpperCase() + " · " + read + " of " + list.length + " read"),
        h("div", { class: "story-shelf" }, list.map(s => {
          const open = store.storyUnlocked(s), result = store.get().reading[s.id];
          return h("a", { class: "card story-link", href: open ? "#/read/" + s.id : "#/lesson/" + s.after },
            h("span", { class: "sub" }, s.minutes + " min · " + s.length + " characters"),
            h("h3", { lang: "ja" }, title(s)), h("strong", {}, s.title.en),
            h("p", {}, s.summary_en),
            h("span", { class: "chip" }, result?.done ? "Read · " + result.score + "%" : open ? "Unread" : "Locked · Finish lesson " + s.after));
        })));
    }));
}

export async function story({ id }) {
  const meta = (await index()).find(s => s.id === id);
  const back = btnLink("#/read", "Back to Reading");
  if (!meta) return page("Story unavailable", back);
  if (!store.storyUnlocked(meta)) return page(meta.title.en, btnLink("#/lesson/" + meta.after, "Finish lesson " + meta.after + " to unlock"), back);
  const s = await json("stories/story-" + id.slice(-2) + ".json", meta.level);
  const audio = h("audio", { controls: true, preload: "none", src: "audio/stories/" + id + ".mp3", "aria-label": "Listen to " + s.title.en });
  const blocks = s.paragraphs.map(p => h("section", { class: "story-block" },
    h("p", { lang: "ja" }, kanaOnly() ? p.kana : p.ja),
    !kanaOnly() && p.kana !== p.ja ? h("p", { lang: "ja", class: "kana", hidden: getMode() !== "both" }, p.kana) : null,
    h("details", {}, h("summary", {}, "English"), h("p", {}, p.en))));
  function highlight() {
    const current = audio.ended ? -1 : s.starts.findLastIndex(t => audio.currentTime >= t);
    blocks.forEach((block,i) => block.classList.toggle("narrating", i === current));
  }
  audio.addEventListener("timeupdate", highlight);
  audio.addEventListener("ended", highlight);
  const toggle = h("input", { type: "checkbox", checked: getMode() === "both", onchange: () => {
    for (const b of blocks) for (const p of b.querySelectorAll(".kana")) p.hidden = !toggle.checked;
  } });
  const end = h("div");
  function check() {
    audio.pause();
    runQuiz(end, {
      title: "Check your understanding", mode: "practice", passMark: 0, notebook: false,
      questions: s.questions.map(q => ({ ...q, type: "reading", section: "reading", label: "Choose the best answer.",
        prompt: kanaOnly() ? q.kana : q.q, choices: kanaOnly() ? q.kanaChoices : q.choices })),
      onDone: r => {
        store.finishStory(id, r.score);
        return h("div", { class: "card results" }, h("h2", { tabindex: "-1" }, "Story read · " + r.score + "%"),
          h("div", { class: "row" }, back, btn("Try again", check)));
      },
    });
  }
  end.append(btn("Check your understanding", check, "primary"));
  return page({ title: s.title.en, eyebrow: s.level.toUpperCase() + " · " + s.minutes + " min" },
    crumbs(["#/read", "Reading"], s.title.en),
    h("article", { class: "reader", "data-lookup-lesson": s.after },
      h("h2", { lang: "ja" }, title(s)), h("div", { class: "row" }, audio,
        kanaOnly() ? null : h("label", { class: "check" }, toggle, " Show readings")), ...blocks), end);
}

// A living style guide: the Michi design system's tokens and components, rendered by the
// same code the site uses (see docs/design-system.md).
import { h, page, crumbs, btn, btnLink, chip, bar, ring, station, stat, notice, seg, switchEl, empty, skeleton, toast, icon, speakBtn, kbd } from "../ui.js";
import { burst } from "../fx.js";

const COLORS = [
  ["--shu", "朱 Shu (vermilion)", "Primary actions, focus of attention"], ["--ai", "藍 Ai (indigo)", "Links, listening, information"],
  ["--matcha", "抹茶 Matcha", "Correct, passed"], ["--kin", "金 Kin (gold)", "Mastered"], ["--danger", "Danger", "Wrong answers, errors"],
  ["--ink", "墨 Sumi (ink)", "Text"], ["--muted", "Muted", "Secondary text"], ["--paper", "和紙 Washi (paper)", "Page background"],
  ["--surface", "Surface", "Cards"], ["--line", "Line", "Borders"],
];
const LINES = [["kana", "あ"], ["n5", "N5"], ["n4", "N4"], ["n3", "N3"], ["n2", "N2"], ["n1", "N1"]];

const section = (title, sub, ...kids) => h("section", { class: "sg-section" }, h("h2", {}, title), sub ? h("p", { class: "sub" }, sub) : null, ...kids);

export function styleguide() {
  const demo = h("div", { class: "sg-row" });
  return page({ title: "Design system", eyebrow: "Michi · 道", lead: "Washi paper and sumi ink, vermilion for action, and a railway route map for the journey. Every piece below is the live component.", crumbs: crumbs(["#/settings", "Settings"], "Design system") },
    section("Colour", "Light and dark are chosen separately and checked for AA contrast.",
      h("div", { class: "sg-swatches" }, COLORS.map(([v, name, use]) => h("div", { class: "sg-swatch" }, h("div", { class: "chip-c", style: `background:var(${v})` }),
        h("p", {}, h("strong", {}, name), h("code", {}, v), h("span", { class: "sub" }, use)))))),
    section("Route lines", "Each level is a line on the map; lessons are its stations.",
      h("div", { class: "sg-row" }, LINES.map(([l, t]) => h("span", { class: "line-badge", style: `border-color:var(--line-${l})`, lang: /[ぁ-ん]/.test(t) ? "ja" : null }, t)),
        station("n5", 6), station("n5", 6, "done"), station("kana", 1, "lg"))),
    section("Type", "Figtree for Latin text, Zen Kaku Gothic New for Japanese, Shippori Mincho B1 for display glyphs.",
      h("div", { class: "sg-type" },
        h("p", { style: "font-size:var(--fs-hero);font-weight:800;letter-spacing:-.035em;line-height:1.05" }, "Hero 60"),
        h("p", { style: "font-size:var(--fs-3xl);font-weight:780;letter-spacing:-.03em" }, "Display 42"),
        h("p", { style: "font-size:var(--fs-2xl);font-weight:750" }, "Title 30"),
        h("p", { style: "font-size:var(--fs-xl);font-weight:750" }, "Heading 22"),
        h("p", {}, "Body 17 — The quick brown fox learns hiragana."),
        h("p", { class: "sub" }, "Small 14 — supporting text"),
        h("p", { lang: "ja", style: "font-size:1.6rem" }, "日本語を べんきょうして います。"),
        h("p", { lang: "ja", style: "font-family:var(--font-mincho);font-size:3rem;font-weight:800;line-height:1.2" }, "道 字 学"))),
    section("Buttons", null,
      h("div", { class: "sg-row" }, btn("Primary", null, "primary"), btn("Continue →", null, "primary"), btn("Default"), btn("Soft", null, "soft"), btn("Ghost", null, "ghost"), btn("Delete", null, "danger"), btn("Small", null, "small"), btn("Large", null, "primary lg"), speakBtn("にほんご"))),
    section("Status", null,
      h("div", { class: "sg-row" }, chip("Not started", "new"), chip("In progress", "started"), chip("Passed", "passed"), chip("Mastered", "mastered"), chip("Locked", "locked"), chip("New", "shu"), kbd("1"), kbd("Enter"))),
    section("Progress", null,
      h("div", { class: "sg-row" }, ring(0.35, { size: 72, label: "35%", center: "35%" }), ring(0.8, { size: 72, label: "80%", center: "80%", cls: "ai" }), ring(1, { size: 72, label: "Done", center: icon("check", { size: 22 }) })),
      h("div", { style: "display:grid;gap:12px;max-width:420px" }, bar(30, "30%"), bar(65, "65%", "shu"), bar(90, "90%", "ai thick"))),
    section("Stat tiles", null,
      h("div", { class: "kpis" }, stat({ label: "Words", value: 312, sub: "of 1,027", ico: "book-open", tone: "shu" }), stat({ label: "Kanji", value: 48, sub: "of 120", ico: "pen-line", tone: "ai" }), stat({ label: "Accuracy", value: 92, suffix: "%", ico: "target", tone: "matcha" }))),
    section("Notices", null,
      notice("info", "Reviews are scheduled with spaced repetition."), notice("tip", "Say each word out loud before you flip the card."),
      notice("ok", "Saved to your account."), notice("error", "Something went wrong. Try again.")),
    section("Controls", null,
      h("div", { class: "sg-row" }, seg("sg-theme", [["light", "Light", "sun"], ["dark", "Dark", "moon"], ["auto", "Auto", "monitor"]], "auto", () => {}, "Theme"),
        h("label", { class: "check" }, switchEl(true, () => {}, "Sound effects"), " Sound effects")),
      h("div", { class: "field", style: "max-width:360px" }, h("label", { for: "sg-in" }, "Text field"), h("input", { id: "sg-in", type: "text", placeholder: "ka" }))),
    section("Feedback", "Toasts and petal bursts (both respect reduced motion).",
      demo,
      (demo.append(btn("Show a toast", () => toast("Saved", { ico: "circle-check" })), btn("Petal burst", (e) => burst(e.currentTarget), "soft")), null)),
    section("Empty and loading", null,
      h("div", { class: "grid-2" }, empty({ title: "All caught up", text: "No reviews are due. Come back later.", action: btnLink("#/", "Go home", "primary") }), skeleton("cards"))));
}

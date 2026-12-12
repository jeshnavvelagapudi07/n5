import { h, page, crumbs, btn, toast, link } from "../ui.js";
import * as store from "../store.js";
import * as tts from "../tts.js";
import { applyTheme } from "../theme.js";

export async function settings() {
  const s = store.settings();
  const voice = h("span", { class: "sub" }, "checking…");
  tts.ready().then((ok) => { voice.textContent = ok ? "A Japanese voice is available ✓" : "No Japanese voice found. Add one in your device's speech settings (for example Settings → Accessibility → Spoken content, or Windows speech → add Japanese)."; });

  const toggle = (key, label, hint) => h("label", { class: "setting" },
    h("input", { type: "checkbox", checked: s[key], onchange: (e) => store.setSetting(key, e.target.checked) }),
    h("span", {}, label, hint ? h("span", { class: "sub" }, " — ", hint) : null));

  const rateOut = h("output", {}, `${s.rate}×`);
  const fileInput = h("input", { type: "file", accept: "application/json,.json", class: "visually-hidden", onchange: async (e) => {
    const f = e.target.files[0];
    if (!f) return;
    try {
      const text = await f.text();
      if (!confirm("Replace the progress in this browser with the file's progress?")) return;
      store.importJSON(text);
      toast("Progress imported ✓");
      location.hash = "#/";
    } catch (err) { alert(`Import failed: ${err.message}`); }
    e.target.value = "";
  } });

  return page("Settings", crumbs(["#/", "Home"], "Settings"),
    h("h2", {}, "Display"),
    h("label", { class: "setting" }, h("span", {}, "Japanese text "),
      h("select", { "aria-describedby": "script-help", onchange: (e) => store.setSetting("script", e.target.value) },
        [["kana", "Hiragana & katakana only (recommended)"], ["both", "Kanji with kana underneath"], ["kanji", "Kanji only"]]
          .map(([v, t]) => h("option", { value: v, selected: s.script === v }, t)))),
    h("p", { id: "script-help", class: "sub" }, "With kana only, words, grammar and tests are shown in hiragana and katakana; you meet kanji in each lesson's kanji step and kanji test."),
    toggle("romaji", "Show romaji on word cards"),
    h("label", { class: "setting" }, h("span", {}, "Theme "),
      h("select", { onchange: (e) => { store.setSetting("theme", e.target.value); applyTheme(); } },
        ["auto", "light", "dark"].map((t) => h("option", { value: t, selected: s.theme === t }, t[0].toUpperCase() + t.slice(1))))),

    h("h2", {}, "Audio"),
    h("p", {}, voice),
    h("label", { class: "setting" }, h("span", {}, "Speech speed "),
      h("input", { type: "range", min: "0.5", max: "1.2", step: "0.1", value: s.rate, oninput: (e) => { rateOut.textContent = `${e.target.value}×`; }, onchange: (e) => store.setSetting("rate", Number(e.target.value)) }), " ", rateOut,
      " ", btn("Test", () => tts.say("にほんごを べんきょうしましょう。"), "small")),

    h("h2", {}, "Reviews"),
    h("label", { class: "setting" }, h("span", {}, "Items per review session "),
      h("select", { onchange: (e) => store.setSetting("batch", Number(e.target.value)) }, [10, 20, 30, 50, 100].map((n) => h("option", { value: n, selected: s.batch === n }, n)))),

    h("h2", {}, "Your progress"),
    h("p", {}, "Progress is saved only in this browser. Export it to keep a backup or move to another device."),
    store.lastSaveError() ? h("p", { class: "notice error" }, store.lastSaveError()) : null,
    h("div", { class: "row" },
      btn("Export progress", () => {
        const blob = new Blob([store.exportJSON()], { type: "application/json" });
        const a = h("a", { href: URL.createObjectURL(blob), download: `n5-progress-${new Date().toISOString().slice(0, 10)}.json` });
        document.body.append(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      }),
      btn("Import progress", () => fileInput.click()), fileInput,
      btn("Reset all progress", () => {
        if (confirm("Delete all your progress? This can't be undone.") && confirm("Really delete everything? Export first if you might want it back.")) {
          store.reset(); toast("Progress reset."); location.hash = "#/";
        }
      }, "danger")),

    h("h2", {}, "About"),
    h("p", {}, "This course follows the lesson order of Minna no Nihongo Shokyu I (lessons 1–25), so you can use it with the book. All explanations, example sentences, tests, reading passages and listening scripts are original, and this site is not affiliated with 3A Corporation or the JLPT."),
    h("p", {}, "Word meanings come from JMdict and kanji data from KANJIDIC (both © EDRDG, CC BY-SA 4.0). ",
      link("https://github.com/jeshnavvelagapudi07/n5/blob/main/ATTRIBUTION.md", "Full attribution"), "."));
}

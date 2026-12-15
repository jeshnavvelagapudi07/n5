import * as cloud from "../cloud.js";
import { h, page, crumbs, btn, toast, link, seg, switchEl } from "../ui.js";
import * as store from "../store.js";
import { LAST_LESSON, LEVELS } from "../data.js";
import * as tts from "../tts.js";
import { applyTheme, switchTheme } from "../theme.js";
import * as install from "../install.js";
import * as ai from "../ai.js";
import * as remind from "../remind.js";
import * as auth from "../auth.js";
import * as appcheck from "../appcheck.js";
import { accountsEnabled } from "../config.js";

export async function settings() {
  const s = store.settings();
  const voice = h("span", { class: "sub" }, "checking…");
  tts.ready().then((ok) => { voice.textContent = ok ? "A Japanese voice is available ✓" : "No Japanese voice found. Add one in your device's speech settings (for example Settings → Accessibility → Spoken content, or Windows speech → add Japanese)."; });

  const row = (label, sub, ...ctrl) => h("div", { class: "set-row" }, h("div", { class: "label" }, h("strong", {}, label), sub ? h("p", { class: "sub" }, sub) : null), ...ctrl);
  const sw = (key, aria) => switchEl(s[key], (v) => store.setSetting(key, v), aria);
  const rateOut = h("output", {}, `${s.rate}×`);
  const fileInput = h("input", { type: "file", accept: "application/json,.json", class: "visually-hidden", "aria-label": "Import progress from a file", tabindex: "-1", onchange: async (e) => {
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

  return page({ title: "Settings", crumbs: crumbs(["#/", "Home"], "Settings") },
    h("h2", {}, "Display"),
    h("div", { class: "settings-group" },
      row("Theme", "Light, dark, or follow your device.",
        seg("theme", [["light", "Light", "sun"], ["dark", "Dark", "moon"], ["auto", "Auto", "monitor"]], s.theme, (v) => {
          const r = document.querySelector(`.seg-opt input[value="${v}"]`)?.getBoundingClientRect();
          switchTheme(() => store.setSetting("theme", v), r ? r.left + r.width / 2 : innerWidth / 2, r ? r.top + r.height / 2 : 0);
        }, "Theme")),
      h("div", { class: "set-row" },
        h("div", { class: "label" }, h("strong", {}, h("label", { for: "script-sel" }, "Japanese text")), h("p", { id: "script-help", class: "sub" }, "With kana only, words, grammar and tests are shown in hiragana and katakana; you meet kanji in each lesson's kanji step and kanji test.")),
        h("select", { id: "script-sel", "aria-describedby": "script-help", onchange: (e) => store.setSetting("script", e.target.value) },
          [["kana", "Hiragana & katakana only (recommended)"], ["both", "Kanji with kana underneath"], ["kanji", "Kanji only"]]
            .map(([v, t]) => h("option", { value: v, selected: s.script === v }, t)))),
      row("Daily goal", "Reach your XP goal to grow your streak. Earn 10 XP per new lesson step, 1 per correct review, 15 per new story and 50 per completed mock.",
        seg("goal", [20, 50, 100].map(n => [String(n), n + " XP"]), String(s.goal), v => store.setSetting("goal", Number(v)), "Daily goal")),
      auth.user() ? row("Weekly league", "Share a generated alias and weekly XP with signed-in learners. The week starts Monday. Leaving removes your scores.",
        leagueSwitch(auth.user().uid), link("#/progress/league", "Standings")) : null,
      row("Tap words for meanings", "Open a word’s meaning and add it to reviews while studying.", sw("tapWords", "Tap words for meanings")),
      row("Romaji on word cards", "Show the Latin spelling under each word.", sw("romaji", "Show romaji on word cards")),
      row("Animations", "Page transitions, card motion and petals. “Reduced” keeps only what helps you follow along.",
        seg("motion", [["auto", "Full"], ["reduce", "Reduced"]], s.motion, (v) => { store.setSetting("motion", v); applyTheme(); }, "Animations"))),

    h("h2", {}, "Sound"),
    h("div", { class: "settings-group" },
      row("Japanese voice", null, voice),
      row("Speech speed", null,
        h("div", { class: "row", style: "margin:0" },
          h("input", { type: "range", min: "0.5", max: "1.2", step: "0.1", value: s.rate, "aria-label": "Speech speed", oninput: (e) => { rateOut.textContent = `${e.target.value}×`; }, onchange: (e) => store.setSetting("rate", Number(e.target.value)) }), rateOut,
          btn("Test", () => tts.say("にほんごを べんきょうしましょう。"), "small", "volume-2"))),
      row("Sound effects", "A soft chime for right answers and a low tone for wrong ones.", sw("sfx", "Sound effects"))),

    h("h2", {}, "Reviews"),
    h("div", { class: "settings-group" },
      row("Items per review session", null,
        h("select", { "aria-label": "Items per review session", onchange: (e) => store.setSetting("batch", Number(e.target.value)) }, [10, 20, 30, 50, 100].map((n) => h("option", { value: n, selected: s.batch === n }, n)))),
      row("JLPT level", "The exam you're studying for. Home plans the lessons it needs, including earlier levels. N3 covers lessons 1–75.",
        h("select", { "aria-label": "JLPT level", onchange: (e) => { store.setSetting("examLevel", e.target.value || null); toast("Level saved."); } },
          ["", ...Object.keys(LEVELS)].map((v) => h("option", { value: v, selected: (s.examLevel || "") === v }, v ? `JLPT ${v.toUpperCase()}` : "Not chosen")))),
      row("Lessons studied before", ["Lessons you studied elsewhere count as done here, and the plan skips them. Their tests stay open. Not sure? ", link("#/placement", "Take the placement test"), "."],
        h("select", { "aria-label": "Lessons studied before", onchange: (e) => { store.setKnown(e.target.value); toast("Saved."); } },
          Array.from({ length: LAST_LESSON + 1 }, (_, n) => h("option", { value: n, selected: (s.known || 0) === n }, n ? `Up to lesson ${n}` : "None")))),
      row("JLPT exam date", "Home counts down to it, shows the pace by day and week, and makes a study plan. Leave empty for no plan.",
        h("input", { type: "date", class: "answer-input set-date", "aria-label": "JLPT exam date", value: s.examDate || "",
          onchange: (e) => { store.setSetting("examDate", e.target.value || null); toast(e.target.value ? "Exam date saved." : "Exam date cleared."); } }))),

    h("h2", { id: "reminders" }, "Streak reminders"),
    h("div", { class: "settings-group" }, remindRows(row)),

    h("h2", {}, "AI help"),
    h("div", { class: "settings-group" }, aiRows(row)),

    h("h2", {}, "App"),
    h("div", { class: "settings-group" }, installRow(row), appCheckRow(row)),

    h("h2", {}, "Your progress"),
    h("p", {}, "Progress is saved in this browser, and in your account when you are logged in. Export it to keep your own backup."),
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
    h("p", {}, link("privacy.html", "Privacy policy"), " — what is stored about you, and how to delete it. ", link("terms.html", "Terms of use"), ". When you're logged in, this site is protected by reCAPTCHA and the Google ", h("a", { href: "https://policies.google.com/privacy", target: "_blank", rel: "noopener" }, "Privacy Policy"), " and ", h("a", { href: "https://policies.google.com/terms", target: "_blank", rel: "noopener" }, "Terms of Service"), " apply."),
    h("p", {}, link("#/styleguide", "Design system"), " — the colours, type and components this site is built from."),
    h("p", {}, "Lessons 1–50 follow the order of Minna no Nihongo Shokyu I and II. Lessons 51–75 follow our own N3 syllabus. All explanations, example sentences, tests, reading passages and listening scripts are original, and this site is not affiliated with 3A Corporation or the JLPT."),
    h("p", {}, "Word meanings come from JMdict and kanji data from KANJIDIC (both © EDRDG, CC BY-SA 4.0). ",
      link("https://github.com/jeshnavvelagapudi07/n5/blob/main/ATTRIBUTION.md", "Full attribution"), "."));
}

/** Install as an app: works offline, opens in its own window, no browser bars. */
function installRow(row) {
  const ctrl = h("div", { class: "install-ctrl" });
  const draw = () => {
    if (install.installed()) ctrl.replaceChildren(h("span", { class: "sub" }, "Installed — you're using the app."));
    else if (install.canPrompt()) ctrl.replaceChildren(btn("Install", async () => { if (await install.prompt()) toast("Installed."); draw(); }, "primary small", "download"));
    else ctrl.replaceChildren(h("span", { class: "sub" }, install.howTo()));
  };
  draw();
  const off = install.onChange(() => { if (!document.body.contains(ctrl)) return off(); draw(); });
  return row("Install the app", "Opens in its own window or from your home screen, and works offline.", ctrl);
}

/** Abuse protection: lets the owner see at once whether App Check gets a token in this browser. */
function appCheckRow(row) {
  const out = h("span", { class: "sub appcheck-state", role: "status" }, "Not checked yet.");
  return row("Abuse protection (App Check)", "Proves to Firebase that requests come from this site. Press Check to test it in this browser.",
    h("div", { class: "row", style: "margin:0" }, out,
      btn("Check", async () => {
        out.textContent = "Checking…";
        const r = await appcheck.check();
        out.textContent = r.state === "ok" ? "✓ Working" : r.state === "off" ? "Not set up on this site." : `✗ Not working: ${r.error}`;
      }, "small")));
}

/** AI help: where answers come from, today's use, and an optional personal Gemini key. */
function aiRows(row) {
  const st = ai.status();
  const state = h("span", { class: "sub ai-state" });
  const draw = () => {
    const s = ai.status();
    state.textContent = s.own ? "Using your own Gemini key (only in this browser)."
      : s.site && !s.siteOff ? `Using the site's free AI: ${s.used} of ${s.limit} answers used today on this device.`
      : s.site ? "The site's free AI isn't switched on yet. Add your own key below to use AI help now."
      : "No AI is set up. Add your own free Gemini key below.";
  };
  draw();
  const input = h("input", { type: "password", class: "answer-input ai-key", autocomplete: "off", spellcheck: false, "aria-label": "Your Gemini API key", placeholder: st.own ? "Saved ✓ (paste a new key to replace it)" : "Paste your key (starts with AIza…)" });
  return [
    row("Where answers come from", "Explanations of wrong answers, questions about grammar, and the Talk conversations use Google's free Gemini AI.", state),
    row("Your own Gemini key (optional)", "Free from Google AI Studio (aistudio.google.com → Get API key). Gives you your own daily limit. Kept only in this browser until you log out: never synced or sent anywhere except Google.",
      h("div", { class: "row", style: "margin:0" }, input,
        btn("Save", () => { const v = input.value.trim(); if (!/^AIza[\w-]{20,}$/.test(v)) { toast("That doesn't look like a Gemini key (it starts with AIza)."); return; } ai.setOwnKey(v); input.value = ""; input.placeholder = "Saved ✓ (paste a new key to replace it)"; draw(); toast("Key saved in this browser."); }, "small primary", "key-round"),
        btn("Remove", () => { ai.setOwnKey(""); input.placeholder = "Paste your key (starts with AIza…)"; draw(); toast("Key removed."); }, "small ghost"))),
  ];
}

/** Streak reminders: a time, notifications on this device, email. At most one a day, never after studying that day. */
function remindRows(row) {
  const u = accountsEnabled() && auth.user();
  if (!u) return [row("Reminders", "Log in to get a daily reminder by notification or email.")];
  const p = remind.prefs();
  const fail = (el, prev) => (e) => { el.checked = prev; toast(e.message); };
  const push = h("input", { type: "checkbox", class: "switch", role: "switch", "aria-label": "Notifications on this device", checked: p.push && remind.pushReady(), disabled: !remind.pushReady(),
    onchange: (e) => (e.target.checked ? remind.enablePush() : remind.disablePush()).then(() => toast(e.target.checked ? "Notifications on." : "Notifications off."), fail(e.target, !e.target.checked)) });
  const email = h("input", { type: "checkbox", class: "switch", role: "switch", "aria-label": "Email reminders", checked: p.email,
    onchange: (e) => remind.setEmail(e.target.checked).then(() => toast(e.target.checked ? "Email reminders on." : "Email reminders off."), fail(e.target, !e.target.checked)) });
  const hours = Array.from({ length: 18 }, (_, i) => `${String(i + 6).padStart(2, "0")}:00`);
  return [
    h("p", { class: "sub remind-note" }, "If you haven't studied by this time, we remind you once: to keep your streak, a few days before your exam, and after a few days away (then we stop). Never more than one a day."),
    row("Reminder time", `Your time zone: ${remind.tz()}.`,
      h("select", { "aria-label": "Reminder time", onchange: (e) => remind.setTime(e.target.value).then(() => toast("Reminder time saved."), (err) => toast(err.message)) },
        hours.map((t) => h("option", { value: t, selected: p.time === t }, t)))),
    row("Notifications on this device", !remind.pushSupported()
      ? "This browser can't show notifications. On iPhone or iPad, add the site to your Home Screen first (Share → Add to Home Screen), then open it from there."
      : !remind.pushReady() ? "Coming soon: notifications are being set up for this site." : "For phones and the installed app. Turn on in each device you use.", push),
    row("Email reminders", `To ${u.email} (a confirmed address only). Every email has a link to turn them off.`, email),
  ];
}

function leagueSwitch(uid) {
  const name = cloud.leagueName(uid);
  const toggle = switchEl(store.settings().league?.name === name, async enabled => {
    toggle.disabled = true;
    try {
      if (enabled) {
        const league = { name, since: cloud.weekScore({}).week };
        await cloud.postScore(uid, { xp: store.get().xp, settings: { league } });
        store.setSetting("league", league);
      } else {
        await cloud.leaveLeague(uid, store.settings().league);
        store.setSetting("league", null);
      }
      toast(enabled ? "Joined as " + name : "You left the league.");
    } catch {
      toggle.checked = !enabled;
      toast("Could not change league membership. Please try again.");
    } finally { toggle.disabled = false; }
  }, "Weekly league");
  return toggle;
}

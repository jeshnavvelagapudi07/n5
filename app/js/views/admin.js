// The owner's admin dashboard (#/admin). Totals come from admin/stats, made every 6 hours by
// tools/admin-stats.mjs (GitHub Actions); only the admin account can read them (firestore.rules).
// No personal data: counts and averages only. Charts follow docs/design-system.md (tooltip on hover
// and focus, a legend when there is more than one series, and a table view under every chart).
import { h, page, stat, btn, link, vizTip, errorBox, loading, fill, notice } from "../ui.js";
import * as cloud from "../cloud.js";
import * as D from "../data.js";
import { FIREBASE } from "../config.js";

const REPO = "https://github.com/jeshnavvelagapudi07/n5";
const fmt = (n) => Number(n || 0).toLocaleString("en");
const pct = (a, b) => (b ? `${Math.round((a / b) * 100)}%` : "—");
const fmtDay = new Intl.DateTimeFormat("en", { day: "numeric", month: "short" });
const day = (iso) => fmtDay.format(new Date(`${iso}T00:00:00Z`));
const ago = (t) => { const m = Math.round((Date.now() - t) / 60000); return m < 60 ? `${m} min ago` : m < 2880 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} days ago`; };
const KB = (b) => `${Math.round(b / 1000).toLocaleString("en")} KB`;

export async function admin() {
  const head = { title: "Admin", eyebrow: "Site owner", lead: "How many people learn here, how far they get, and what they find hard. Totals only: no names or emails." };
  const body = h("div", {}, loading("Loading the totals…"));
  const draw = async () => {
    fill(body, loading("Loading the totals…"));
    let s;
    try { s = await cloud.adminStats(); }
    catch (e) {
      if (e.status === "PERMISSION_DENIED" || e.http === 403) {
        return fill(body, notice("info", h("strong", {}, "This page is for the site owner. "),
          "If that's you: add your email as the ADMIN_EMAIL secret on GitHub, confirm the email, and run the ", link(`${REPO}/actions/workflows/admin-stats.yml`, "admin stats"), " workflow once (docs/admin.md)."));
      }
      return fill(body, errorBox(e, draw));
    }
    if (!s) return fill(body, notice("info", "No totals yet. Run the ", link(`${REPO}/actions/workflows/admin-stats.yml`, "admin stats"), " workflow on GitHub (Run workflow), then reload this page."));
    fill(body, ...dashboard(s));
  };
  draw();
  return page(head, body);
}

function dashboard(s) {
  const a = s.accounts, l = s.learners;
  return [
    h("div", { class: "row admin-bar" },
      h("span", { class: "sub" }, `Updated ${ago(s.generated)} · refreshed every 6 hours`),
      btn("Update now", () => window.open(`${REPO}/actions/workflows/admin-stats.yml`, "_blank", "noopener"), "small ghost", "refresh-cw")),
    h("div", { class: "kpis" },
      stat({ label: "Accounts", value: fmt(a.total), sub: `${fmt(a.new7)} new this week` }),
      stat({ label: "Active today", value: fmt(l.active1), sub: `${fmt(l.active7)} this week · ${fmt(l.active30)} in 30 days` }),
      stat({ label: "Confirmed email", value: pct(a.verified, a.total), sub: `${fmt(a.google)} Google · ${fmt(a.email)} email` }),
      stat({ label: "Reminders on", value: fmt(s.reminders.push + s.reminders.email), sub: `${fmt(s.reminders.sent24h)} sent in the last day` })),
    h("div", { class: "viz-two" },
      columnsCard("Active learners per day", "Learners who studied each day, last 30 days.", s.active, "learner"),
      columnsCard("New accounts per day", "Sign-ups each day, last 30 days.", s.signups, "account")),
    lessonsCard(s.lessons),
    h("div", { class: "viz-two" },
      columnsCard("Streaks", "Learners by current streak (days in a row).", s.streaks, "learner", false),
      levelsCard(s)),
    testsCard(s.tests),
    hardestCard(s.hardest),
    healthCard(s),
  ];
}

/** One series as columns: [[label, value]]. A tooltip on every column; first and last labels on the axis. */
function columnsCard(title, sub, data, unit, dates = true) {
  const max = Math.max(1, ...data.map(([, v]) => v));
  const name = (x) => (dates ? day(x) : `${x} ${x === "0" ? "(none)" : "days"}`);
  const total = data.reduce((t, [, v]) => t + v, 0);
  const plural = (n) => `${fmt(n)} ${unit}${n === 1 ? "" : "s"}`;
  return h("section", { class: "card viz-card" },
    h("h2", {}, title),
    h("p", { class: "sub" }, sub),
    h("div", { class: `cols${dates ? "" : " wide"}`, role: "group", "aria-label": `${title}: ${plural(total)} in all` },
      h("span", { class: "cols-max", "aria-hidden": "true" }, fmt(max)),
      data.map(([x, v]) => vizTip(h("span", { class: "col", tabindex: "0", role: "img", "aria-label": `${name(x)}: ${plural(v)}` },
        h("i", { style: `height:${(v / max) * 100}%` })), () => [plural(v), name(x)]))),
    h("div", { class: "cols-axis", "aria-hidden": "true" },
      dates ? [h("span", {}, day(data[0][0])), h("span", {}, day(data.at(-1)[0]))] : data.map(([x]) => h("span", {}, x))),
    tableView([dates ? "Day" : "Streak (days)", "Learners"], data.map(([x, v]) => [dates ? day(x) : x, v])));
}

/** Lessons 1–75: learners who passed each lesson, with those still working on it stacked above. */
function lessonsCard(lessons) {
  const max = Math.max(1, ...lessons.map((x) => x.started));
  const busiest = lessons.reduce((b, x) => (x.started > b.started ? x : b), lessons[0]);
  return h("section", { class: "card viz-card" },
    h("h2", {}, "How far learners get"),
    h("p", { class: "sub" }, `Learners who started each lesson, and how many passed it. Most started: lesson ${busiest.n} (${fmt(busiest.started)}).`),
    h("div", { class: "cols lessons-cols", role: "group", "aria-label": "Learners per lesson" },
      h("span", { class: "cols-max", "aria-hidden": "true" }, fmt(max)),
      lessons.map((x) => vizTip(h("span", { class: "col", tabindex: "0", role: "img", "aria-label": `Lesson ${x.n}: ${x.started} started, ${x.passed} passed` },
        x.started > x.passed ? h("i", { class: "s-started", style: `height:${((x.started - x.passed) / max) * 100}%` }) : null,
        x.passed ? h("i", { class: "s-passed", style: `height:${(x.passed / max) * 100}%` }) : null),
      () => [`${fmt(x.passed)} passed · ${fmt(x.started - x.passed)} in progress`, `Lesson ${x.n}`]))),
    h("div", { class: "cols-axis", "aria-hidden": "true" }, h("span", {}, "Lesson 1"),
      lessons.filter((x) => x.n % 25 === 0).map((x) => h("span", {}, x.n))),
    h("ul", { class: "legend", "aria-label": "Legend" },
      h("li", {}, h("span", { class: "sw st-passed", "aria-hidden": "true" }), "Passed (both tests 70%+)"),
      h("li", {}, h("span", { class: "sw st-started", "aria-hidden": "true" }), "In progress")),
    tableView(["Lesson", "Started", "Passed", "Pass rate"], lessons.map((x) => [x.n, x.started, x.passed, pct(x.passed, x.started)])));
}

function levelsCard(s) {
  const rows = [["JLPT N5", s.levels.n5], ["JLPT N4", s.levels.n4], ["JLPT N3", s.levels.n3 ?? 0], ["Not chosen", s.levels.none]];
  const total = rows.reduce((t, [, n]) => t + n, 0);
  return h("section", { class: "card viz-card" },
    h("h2", {}, "Goals"),
    h("p", { class: "sub" }, `${fmt(s.learners.examDates)} learner${s.learners.examDates === 1 ? " has" : "s have"} an upcoming exam date.`),
    h("ul", { class: "meters" }, rows.map(([name, n]) => h("li", {},
      h("span", { class: "name" }, name),
      h("div", { class: "meter", role: "img", "aria-label": `${name}: ${n} learners, ${pct(n, total)}` }, h("span", { style: `width:${total ? (n / total) * 100 : 0}%` })),
      h("span", { class: "val" }, fmt(n))))),
    tableView(["Level", "Learners", "Share"], rows.map(([name, n]) => [name, n, pct(n, total)])));
}

const TEST_NAME = (id) => {
  let m;
  if ((m = /^jlpt-(n\d)-(\d+)$/.exec(id))) return `${m[1].toUpperCase()} mock ${m[2]}`;
  if ((m = /^cp(\d+)$/.exec(id))) return `Checkpoint ${m[1]}`;
  if ((m = /^kana-([hk])-final$/.exec(id))) return `${m[1] === "h" ? "Hiragana" : "Katakana"} final`;
  if ((m = /^kana-([hk])(.+)$/.exec(id))) return `${m[1] === "h" ? "Hiragana" : "Katakana"} unit ${m[2]}`;
  return id;
};

function testsCard(tests) {
  const main = tests.filter((t) => t.group !== "Kana tests");
  const kana = tests.filter((t) => t.group === "Kana tests");
  const row = (t) => h("tr", {}, h("th", { scope: "row" }, TEST_NAME(t.id)), h("td", {}, fmt(t.learners)), h("td", {}, fmt(t.attempts)), h("td", {}, pct(t.passed, t.learners)), h("td", {}, `${t.avgBest}${t.group === "Mock exams" ? "/180" : "%"}`));
  const table = (list) => h("div", { class: "scroll" }, h("table", { class: "num-table" },
    h("thead", {}, h("tr", {}, ["Test", "Learners", "Attempts", "Passed", "Average best"].map((c) => h("th", { scope: "col" }, c)))),
    h("tbody", {}, list.map(row))));
  return h("section", { class: "card viz-card" },
    h("h2", {}, "Tests"),
    h("p", { class: "sub" }, "Checkpoints and mock exams: who took them, how often, and how they did."),
    main.length ? table(main) : h("p", { class: "sub" }, "Nobody has taken a checkpoint or mock exam yet."),
    kana.length ? h("details", { class: "table-view" }, h("summary", {}, `Kana tests (${kana.length})`), table(kana)) : null);
}

function hardestCard(items) {
  const list = h("tbody", {}, items.map((it) => h("tr", {},
    h("td", { class: "item-name", "data-key": it.key }, it.key),
    h("td", {}, `${it.missRate}%`), h("td", {}, fmt(it.bad)), h("td", {}, fmt(it.learners)))));
  // names come from the course data (the stats only hold keys like v:n5-l3-v12)
  Promise.all(items.map((it) => (/^[vgk]:/.test(it.key) ? D.byKey(it.key).catch(() => null) : null))).then((found) => {
    list.querySelectorAll(".item-name").forEach((td, i) => { const x = found[i]; if (x) td.textContent = label(items[i].key, x); });
  });
  return h("section", { class: "card viz-card" },
    h("h2", {}, "Hardest words, kanji and grammar"),
    h("p", { class: "sub" }, "Review items answered wrong most often (at least 3 learners and 5 answers). Good candidates for a clearer explanation or more practice."),
    items.length ? h("div", { class: "scroll" }, h("table", { class: "num-table" },
      h("thead", {}, h("tr", {}, ["Item", "Missed", "Wrong answers", "Learners"].map((c) => h("th", { scope: "col" }, c)))), list))
      : h("p", { class: "sub" }, "Not enough answers yet."));
}

function label(key, x) {
  const t = { v: "Word", k: "Kanji", g: "Grammar" }[key[0]];
  const lesson = /-l(\d+)-/.exec(key)?.[1];
  if (key[0] === "v") return `${t}: ${x.kanji || x.kana}${x.kanji ? ` (${x.kana})` : ""} — ${x.meaning} · lesson ${lesson}`;
  if (key[0] === "k") return `${t}: ${x.char} — ${(x.meanings || []).slice(0, 2).join(", ")} · lesson ${x.lesson}`;
  return `${t}: ${x.title} · lesson ${lesson}`;
}

function healthCard(s) {
  const st = s.storage;
  const fc = `https://console.firebase.google.com/project/${FIREBASE.projectId}`;
  return h("section", { class: "card viz-card" },
    h("h2", {}, "Site health"),
    h("ul", { class: "admin-list" },
      h("li", {}, `Progress saved in the cloud: ${fmt(s.learners.withProgress)} learners, ${KB(st.totalBytes)} in all.`),
      h("li", {}, `Largest progress file: ${KB(st.maxBytes)} of the ${KB(st.limitBytes)} limit (${pct(st.maxBytes, st.limitBytes)}).`),
      h("li", {}, `Review items across all learners: ${fmt(s.learners.srsItems)}.`),
      h("li", {}, `Signed in during the last 7 days: ${fmt(s.accounts.signedIn7)} account${s.accounts.signedIn7 === 1 ? "" : "s"}.`)),
    h("p", { class: "sub" }, "Manage accounts, usage and limits in the consoles:"),
    h("div", { class: "row" },
      link(`${fc}/authentication/users`, "Firebase users", "btn small ghost"),
      link(`${fc}/firestore/usage`, "Database usage", "btn small ghost"),
      link(`${fc}/appcheck`, "App Check", "btn small ghost"),
      link(`${REPO}/actions`, "GitHub Actions", "btn small ghost"),
      link(`${REPO}/issues`, "Problem reports", "btn small ghost")));
}

/** A chart's data as a plain table, folded away under the chart. */
function tableView(cols, rows) {
  return h("details", { class: "table-view" }, h("summary", {}, "Show as a table"),
    h("div", { class: "scroll" }, h("table", {},
      h("thead", {}, h("tr", {}, cols.map((c) => h("th", { scope: "col" }, c)))),
      h("tbody", {}, rows.map((r) => h("tr", {}, r.map((v) => h("td", {}, String(v)))))))));
}

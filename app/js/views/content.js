// Admin content editor (#/admin/content): find and fix anything learners see — words, grammar, kanji,
// tests, sentence questions, reading and listening — and add new items. Each save is one commit on GitHub
// (app/js/github.js) that changes only the edited lines (app/js/jsonfmt.js); GitHub Pages then publishes it.
import { h, page, btn, link, fill, notice, toast, loading, errorBox, crumbs } from "../ui.js";
import * as github from "../github.js";
import { patch } from "../jsonfmt.js";
import { setGuard } from "../router.js";
import { LAST_LESSON, levelOf } from "../data.js";

const HIDDEN = /^data\/(strokes\.json|n[345]\/kana\.json)$/; // made by tools from other sources, not hand-edited
const enc = (p) => p.replace(/^data\//, "").replaceAll("/", "~");
const dec = (s) => `data/${s.replaceAll("~", "/")}`;
const isObj = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
const KIND = { vocab: "Words", grammar: "Grammar", tests: "Lesson test", sentences: "Sentence questions" };
const SINGLE = {
  "lessons.json": "Lesson list (themes, can-do goals, grammar titles, kanji)",
  "kanji.json": "Kanji (meanings, readings, example words)",
  "paraphrase.json": "Paraphrase questions (mock exams)",
  "vocab-questions.json": "Word questions (mock exams)",
  "outline.json": "Course outline",
};
const sentenceFile = (path) => /^data\/n[345]\/sentences\/lesson-(\d+)\.json$/.exec(path);

/** A file's name for people: "N5 lesson 3 · Words". */
export function describe(path) {
  let m = /^data\/(n[345])\/(vocab|grammar|tests|sentences)\/lesson-(\d+)\.json$/.exec(path);
  if (m) return `${m[1].toUpperCase()} lesson ${Number(m[3])} · ${KIND[m[2]]}`;
  m = /^data\/(n[345])\/(reading|listening)\/(checkpoint|mock)-(\d+)\.json$/.exec(path);
  if (m) return `${m[1].toUpperCase()} ${m[2] === "reading" ? "Reading" : "Listening"} · ${m[3] === "mock" ? "mock exam" : "checkpoint"} ${m[4]}`;
  m = /^data\/(n[345])\/([\w-]+\.json)$/.exec(path);
  if (m) return `${m[1].toUpperCase()} · ${SINGLE[m[2]] || m[2]}`;
  if (path === "data/kana-reading.json") return "Kana reading passages";
  return path.replace(/^data\//, "");
}

const head = (title, lead) => ({ title, eyebrow: "Admin", lead });

/* ---------- the GitHub key ---------- */

function keyCard(onChange) {
  const card = h("section", { class: "card ce-key" });
  const draw = () => {
    if (github.token()) {
      const status = h("span", { class: "sub" }, "Checking the key…");
      github.test().then(() => fill(status, "✓ Connected to GitHub: saves are published to the site."), (e) => fill(status, `✗ ${e.message}`));
      fill(card, h("h2", {}, "GitHub key"), h("p", {}, status),
        h("div", { class: "row" }, btn("Remove key from this browser", () => { github.forget(); draw(); onChange(); }, "small ghost", "trash-2")));
      return;
    }
    const input = h("input", { id: "gh-key", type: "password", autocomplete: "off", spellcheck: "false", placeholder: "github_pat_…" });
    const msg = h("p", { class: "sub", role: "status" });
    const save = async () => {
      if (!/^(github_pat_|ghp_)\w{20,}$/.test(input.value.trim())) return fill(msg, "That doesn't look like a GitHub key. It starts with github_pat_.");
      github.setToken(input.value);
      fill(msg, "Checking…");
      try { await github.test(); draw(); onChange(); }
      catch (e) { github.forget(); fill(msg, e.message); }
    };
    fill(card,
      h("h2", {}, "Connect GitHub (once per browser)"),
      h("p", {}, "Edits are saved to the site's GitHub repository, and GitHub Pages publishes them. Make a key that can change only this repository (free):"),
      h("ol", { class: "ce-steps" },
        h("li", {}, "Open ", link("https://github.com/settings/personal-access-tokens/new", "GitHub → Settings → Developer settings → Fine-grained tokens → Generate new token"), " (logged in as the repository owner)."),
        h("li", {}, "Token name: ", h("code", {}, "n5 content editor"), ". Expiration: 90 days (make a new one when it runs out)."),
        h("li", {}, "Repository access: ", h("strong", {}, "Only select repositories"), " → ", h("code", {}, "n5"), "."),
        h("li", {}, "Permissions → Repository permissions → ", h("strong", {}, "Contents: Read and write"), ". Leave everything else as it is."),
        h("li", {}, "Generate token, copy it and paste it here. Don't share it with anyone or paste it anywhere else.")),
      h("div", { class: "field" }, h("label", { for: "gh-key" }, "GitHub key"), input),
      h("div", { class: "row" }, btn("Save key", save, "primary", "key-round")),
      msg,
      h("p", { class: "sub" }, "The key is kept only in this browser and sent only to GitHub. Logging out removes it."));
  };
  draw();
  return card;
}

/* ---------- the file list and search ---------- */

export async function contentHome() {
  const body = h("div", {});
  const draw = async () => {
    if (!github.token()) return fill(body, keyCard(draw));
    fill(body, keyCard(draw), loading("Loading the list of files…"));
    let files;
    try { files = (await github.tree("data/")).filter((p) => p.endsWith(".json") && !HIDDEN.test(p)); }
    catch (e) { return fill(body, keyCard(draw), errorBox(e, draw)); }
    fill(body, searchCard(files), lessonsCard(files), otherCard(files), keyCard(draw));
  };
  draw();
  return page(head("Content", "Fix a mistake or add information anywhere on the site: words, grammar, kanji, tests, sentence questions, reading and listening. Each save goes live in a minute or two."), body);
}

function lessonsCard(files) {
  const has = new Set(files);
  const rows = Array.from({ length: LAST_LESSON }, (_, i) => i + 1).map((n) => {
    const lv = levelOf(n), p = String(n).padStart(2, "0");
    const cells = Object.entries(KIND).map(([k, name]) => {
      const f = `data/${lv}/${k}/lesson-${p}.json`;
      return h("td", {}, has.has(f) ? link(`#/admin/content/${enc(f)}`, name) : h("span", { class: "sub" }, "—"));
    });
    return h("tr", {}, h("th", { scope: "row" }, `${lv.toUpperCase()} · ${n}`), cells);
  });
  return h("section", { class: "card" },
    h("h2", {}, "Lessons"),
    h("div", { class: "table-wrap" }, h("table", { class: "ce-lessons" },
      h("thead", {}, h("tr", {}, h("th", { scope: "col" }, "Lesson"), Object.values(KIND).map((k) => h("th", { scope: "col" }, k)))),
      h("tbody", {}, rows))));
}

function otherCard(files) {
  const other = files.filter((f) => !/\/(vocab|grammar|tests|sentences)\/lesson-/.test(f)).sort((a, b) => describe(a).localeCompare(describe(b), "en", { numeric: true }));
  return h("section", { class: "card" },
    h("h2", {}, "Kanji, lesson list, reading and listening"),
    h("ul", { class: "ce-files" }, other.map((f) => h("li", {}, link(`#/admin/content/${enc(f)}`, describe(f))))));
}

/** Every string in a value, with where it is: [{ path: ["words", 3, "meaning"], text }]. */
function strings(v, path = [], out = []) {
  if (typeof v === "string") out.push({ path, text: v });
  else if (v && typeof v === "object") for (const [k, x] of Object.entries(v)) strings(x, [...path, Array.isArray(v) ? Number(k) : k], out);
  return out;
}

function searchCard(files) {
  const input = h("input", { id: "ce-find", type: "search", placeholder: "e.g. a misspelled word, 先生, Lesson 4…", autocomplete: "off" });
  const results = h("div", { class: "ce-results", "aria-live": "polite" });
  let all = null;
  const run = async () => {
    const q = input.value.trim();
    if (q.length < 2) return fill(results, h("p", { class: "sub" }, "Type at least 2 characters."));
    fill(results, h("p", { class: "sub" }, "Searching every file…"));
    // The published copies (same site, cached): fast. The editor itself always opens the latest from GitHub.
    all ||= await Promise.all(files.map((f) => fetch(f).then((r) => r.json()).then((v) => [f, v], () => [f, null])));
    const low = q.toLowerCase(), hits = [];
    for (const [f, v] of all) for (const s of strings(v)) if (s.text.toLowerCase().includes(low)) hits.push({ f, ...s });
    if (!hits.length) return fill(results, h("p", {}, `Nothing contains “${q}”.`));
    fill(results,
      h("p", { class: "sub" }, `${hits.length} match${hits.length === 1 ? "" : "es"}${hits.length > 100 ? " (first 100 shown)" : ""}`),
      h("ul", { class: "ce-hits" }, hits.slice(0, 100).map((x) => {
        const i = x.text.toLowerCase().indexOf(low);
        const near = (s) => (s.length > 60 ? `…${s.slice(-60)}` : s);
        return h("li", {}, link(`#/admin/content/${enc(x.f)}?find=${encodeURIComponent(q)}`, describe(x.f)),
          h("span", { class: "sub" }, ` · ${x.path.filter((k) => typeof k === "string").join(" › ")}`),
          h("div", { class: "ce-hit" }, near(x.text.slice(0, i)), h("mark", {}, x.text.slice(i, i + q.length)), x.text.slice(i + q.length, i + q.length + 80)));
      })));
  };
  input.addEventListener("keydown", (e) => { if (e.key === "Enter") run(); });
  return h("section", { class: "card" },
    h("h2", {}, "Find text anywhere"),
    h("p", { class: "sub" }, "Searches every lesson, test and passage, in English and Japanese."),
    h("div", { class: "row ce-find" }, input, btn("Find", run, "primary", "search")),
    results);
}

/* ---------- editing one file ---------- */

const words = (k) => String(k).replace(/([a-z])([A-Z])/g, "$1 $2").replace(/^./, (c) => c.toUpperCase());
const JA = /[぀-ヿ一-鿿]/;

/** The lists of records in a file: [{ key, list }] (key null when the file is one list). */
function collections(v) {
  if (Array.isArray(v)) return [{ key: null, list: v }];
  return Object.entries(v).filter(([, x]) => Array.isArray(x) && x.length && x.every(isObj)).map(([key, list]) => ({ key, list }));
}

function title(r) {
  const id = r.id ?? r.char ?? "";
  const text = Object.entries(r).filter(([k, x]) => typeof x === "string" && k !== "id" && x !== id).map(([, x]) => x).slice(0, 3).join(" · ");
  return [String(id), text.length > 110 ? `${text.slice(0, 110)}…` : text];
}

/** Every id (and kanji char) in a value, to make new ones unique. */
function allIds(v, out = new Set()) {
  if (Array.isArray(v)) v.forEach((x) => allIds(x, out));
  else if (isObj(v)) { if (typeof v.id === "string") out.add(v.id); Object.values(v).forEach((x) => allIds(x, out)); }
  return out;
}

/** A copy of a record for "Duplicate" / "Add new": new unique ids; blank text when `blank`. */
function copyOf(r, root, blank) {
  const ids = allIds(root);
  const walk = (x) => {
    if (Array.isArray(x)) return x.map(walk);
    if (!isObj(x)) return blank && typeof x === "string" ? "" : x;
    const o = {};
    for (const [k, y] of Object.entries(x)) {
      if (k === "id" && typeof y === "string") {
        const [, stem, num] = /^(.*?)(\d+)$/.exec(y) || [null, `${y}-`, "1"];
        let n = Number(num) + 1;
        while (ids.has(`${stem}${n}`)) n++;
        ids.add((o[k] = `${stem}${n}`));
      } else if (k === "id") o[k] = y;
      else o[k] = walk(y);
    }
    return o;
  };
  return walk(r);
}

/** Problems that would break the site: published only when there are none. */
export function problems(v, { sentences = false } = {}) {
  const out = [];
  const visit = (x, where) => {
    if (Array.isArray(x)) {
      if (x.length && x.every(isObj)) {
        for (const key of ["id", "char"]) {
          const seen = new Set();
          for (const r of x) if (r[key] !== undefined) { if (seen.has(r[key])) out.push(`${where}: two items have the ${key} “${r[key]}”.`); seen.add(r[key]); }
        }
      }
      x.forEach((y, i) => visit(y, `${where} › ${i + 1}`));
      return;
    }
    if (!isObj(x)) return;
    const name = x.id ? `${where} (${x.id})` : where;
    if (Array.isArray(x.choices) && typeof x.answer === "number") {
      if (x.choices.some((c) => typeof c === "string" && !c.trim())) out.push(`${name}: a choice is empty.`);
      if (new Set(x.choices).size !== x.choices.length) out.push(`${name}: two choices are the same.`);
      if (!(x.answer >= 0 && x.answer < x.choices.length)) out.push(`${name}: the right answer isn't one of the choices.`);
    }
    if (Array.isArray(x.pieces) && Array.isArray(x.order) && [...x.order].sort().join() !== x.pieces.map((_, i) => i).join()) out.push(`${name}: “order” must list every piece number once (0 to ${x.pieces.length - 1}).`);
    if (sentences && typeof x.q === "string") {
      if (x.q.split("（　）").length !== 2) out.push(`${name}: the sentence needs exactly one blank （　）.`);
      if (x.choices?.length !== 4) out.push(`${name}: needs 4 choices.`);
      for (const s of [x.q, x.en, ...(x.choices || [])]) if (/[|\n]/.test(s || "")) out.push(`${name}: sentence questions can't contain | or line breaks.`);
    }
    for (const [k, y] of Object.entries(x)) visit(y, `${where} › ${k}`);
  };
  visit(v, "File");
  return [...new Set(out)];
}

/** What changed, for the review step: ["words › 3 (n5-l1-v3) › meaning: “old” → “new”", …]. */
export function changes(a, b, where = "", out = []) {
  if (JSON.stringify(a) === JSON.stringify(b)) return out;
  const show = (x) => (typeof x === "string" ? `“${x}”` : JSON.stringify(x));
  if (Array.isArray(a) && Array.isArray(b)) {
    const A = a.map((x) => JSON.stringify(x)), B = new Set(b.map((x) => JSON.stringify(x)));
    const ida = new Map(a.filter(isObj).map((x) => [x.id ?? x.char, x])), idb = new Map(b.filter(isObj).map((x) => [x.id ?? x.char, x]));
    if (a.length && a.every(isObj) && [...ida.keys()].every((k) => k !== undefined) && ida.size === a.length && idb.size === b.length) {
      for (const [k, x] of idb) if (!ida.has(k)) out.push(`${where} › added ${k}`); else changes(ida.get(k), x, `${where} › ${k}`, out);
      for (const k of ida.keys()) if (!idb.has(k)) out.push(`${where} › removed ${k}`);
      return out;
    }
    if (a.length === b.length) { a.forEach((x, i) => changes(x, b[i], `${where} › ${i + 1}`, out)); return out; }
    out.push(`${where}: ${A.filter((x) => !B.has(x)).length} removed / ${b.length - a.length + A.filter((x) => !B.has(x)).length} added`);
    return out;
  }
  if (isObj(a) && isObj(b)) {
    for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) changes(a[k], b[k], where ? `${where} › ${k}` : k, out);
    return out;
  }
  out.push(`${where}: ${show(a)} → ${show(b)}`);
  return out;
}

export async function editFile({ file }) {
  const path = dec(file);
  if (!/^data\/[\w/-]+\.json$/.test(path) || path.includes("..") || HIDDEN.test(path)) throw Object.assign(new Error("This file can't be edited here."), { notFound: true });
  const label = describe(path);
  const find = new URLSearchParams(location.hash.split("?")[1] || "").get("find") || "";
  const body = h("div", {}, loading("Opening the latest version from GitHub…"));
  const pg = page({ ...head(label), title: label }, crumbs(["#/admin", "Admin"], ["#/admin/content", "Content"], label), body);
  if (!github.token()) { fill(body, keyCard(() => location.reload())); return pg; }
  const st = {};
  const open = async () => {
    fill(body, loading("Opening the latest version from GitHub…"));
    try {
      Object.assign(st, await github.read(path));
      st.orig = JSON.parse(st.text);
      st.value = structuredClone(st.orig);
      st.sources = sentenceFile(path) ? await sentenceSources(Number(sentenceFile(path)[1])) : null;
    } catch (e) { return fill(body, errorBox(e, open)); }
    editor(body, st, { path, label, find, reopen: open });
  };
  open();
  return pg;
}

/** The tools/sentences/*.txt files that hold a lesson's sentence questions (the JSON is built from them). */
async function sentenceSources(lesson) {
  const names = (await github.list("tools/sentences")).filter((n) => {
    const m = /l(\d+)-(\d+)\.txt$/.exec(n) || /l(\d+)()\.txt$/.exec(n);
    return m && lesson >= Number(m[1]) && lesson <= Number(m[2] || m[1]);
  });
  return Promise.all(names.map(async (n) => ({ path: `tools/sentences/${n}`, ...(await github.read(`tools/sentences/${n}`)) })));
}

/** The txt lines changed to match the edited sentence questions (one line per word: id|q|answer|wrong×3|English). */
function sentenceTexts(sources, orig, value) {
  const now = new Map(value.questions.map((q) => [q.word, q]));
  const before = new Set(orig.questions.map((q) => q.word));
  return sources.map((s) => {
    const lines = s.text.split("\n").filter((line) => {
      const wid = line.split("|")[0].trim();
      return !(before.has(wid) && !now.has(wid)); // removed questions
    }).map((line) => {
      const wid = line.split("|")[0].trim();
      const q = now.get(wid);
      return q && !line.startsWith("#") ? [wid, q.q, ...q.choices, q.en].map((x) => String(x).trim()).join("|") : line;
    });
    return { path: s.path, text: lines.join("\n"), sha: s.sha, changed: lines.join("\n") !== s.text };
  }).filter((s) => s.changed);
}

function editor(body, st, { path, label, find, reopen }) {
  const sentences = !!sentenceFile(path);
  const fresh = new WeakSet(); // records added in this session: their ids can still be changed
  const bar = h("div", { class: "ce-savebar", role: "region", "aria-label": "Save" });
  const filter = h("input", { type: "search", id: "ce-filter", value: find, placeholder: "Show only items containing…", autocomplete: "off" });
  const lists = h("div", {});
  let timer = 0;
  const dirty = () => JSON.stringify(st.value) !== JSON.stringify(st.orig);
  const changed = () => { clearTimeout(timer); timer = setTimeout(drawBar, 250); };
  setGuard(() => (dirty() ? "You have changes that aren't published. Leave without publishing them?" : null));

  /* fields */
  const fieldFor = (obj, key, ctx) => {
    const v = obj[key];
    const id = `ce-${Math.random().toString(36).slice(2, 9)}`;
    const lab = h("label", { for: id }, words(key));
    const locked = (key === "id" || (key === "char" && ctx.top)) && !ctx.isNew;
    if (typeof v === "string" || v === null) {
      const long = (v || "").length > 60 || (v || "").includes("\n");
      const el = h(long ? "textarea" : "input", { id, type: long ? undefined : "text", value: v ?? "", placeholder: v === null ? "(empty)" : "", readonly: locked, rows: long ? Math.min(8, Math.ceil((v || "").length / 70) + 1) : undefined, lang: JA.test(v || "") ? "ja" : undefined });
      if (long) el.value = v ?? "";
      el.addEventListener("input", () => { obj[key] = v === null && el.value === "" ? null : el.value; changed(); });
      return h("div", { class: `ce-field${locked ? " locked" : ""}` }, lab, el, locked ? h("span", { class: "sub" }, "Can't change: learners' reviews use it.") : null);
    }
    if (typeof v === "number") {
      const el = h("input", { id, type: "number", step: "any", value: String(v), readonly: locked });
      el.addEventListener("input", () => { if (el.value !== "" && Number.isFinite(Number(el.value))) { obj[key] = Number(el.value); changed(); } });
      return h("div", { class: "ce-field" }, lab, el);
    }
    if (typeof v === "boolean") {
      const el = h("input", { id, type: "checkbox", checked: v });
      el.addEventListener("change", () => { obj[key] = el.checked; changed(); });
      return h("div", { class: "ce-field ce-check" }, el, lab);
    }
    if (Array.isArray(v) && key === "choices" && typeof obj.answer === "number" && v.every((c) => typeof c === "string")) return choicesEditor(obj, ctx);
    if (Array.isArray(v) && v.every((x) => !x || typeof x !== "object")) return scalarList(obj, key);
    if (Array.isArray(v)) return objectList(obj, key, ctx);
    if (isObj(v)) return h("fieldset", { class: "ce-group" }, h("legend", {}, words(key)), objFields(v, { ...ctx, top: false, only: null, hide: null }));
    return null;
  };
  const objFields = (o, ctx) => h("div", { class: "ce-fields" }, Object.keys(o)
    .filter((k) => !(k === "answer" && Array.isArray(o.choices) && typeof o.answer === "number"))
    .filter((k) => !(ctx.hide || []).includes(k) && (!ctx.only || ctx.only.includes(k)))
    .map((k) => fieldFor(o, k, ctx)));

  const choicesEditor = (obj, ctx) => {
    const wrap = h("fieldset", { class: "ce-group ce-choices" });
    const name = `ans-${Math.random().toString(36).slice(2, 9)}`;
    const draw = () => fill(wrap,
      h("legend", {}, sentences ? "Choices (the first one is the right answer)" : "Choices (pick the right answer)"),
      obj.choices.map((c, i) => {
        const radio = h("input", { type: "radio", name, checked: obj.answer === i, disabled: sentences, "aria-label": `Choice ${i + 1} is the right answer` });
        radio.addEventListener("change", () => { obj.answer = i; changed(); });
        const input = h("input", { type: "text", value: c, "aria-label": `Choice ${i + 1}`, lang: JA.test(c) ? "ja" : undefined });
        input.addEventListener("input", () => { obj.choices[i] = input.value; changed(); });
        return h("div", { class: "ce-choice" }, radio, input,
          !sentences && obj.choices.length > 2 ? btn("Remove", () => { obj.choices.splice(i, 1); if (obj.answer >= i && obj.answer > 0) obj.answer--; changed(); draw(); }, "small ghost") : null);
      }),
      !sentences && obj.choices.length < 6 ? btn("Add a choice", () => { obj.choices.push(""); changed(); draw(); }, "small ghost", "plus") : null);
    draw();
    return wrap;
  };
  const scalarList = (obj, key) => {
    const wrap = h("fieldset", { class: "ce-group" });
    const nums = obj[key].length && obj[key].every((x) => typeof x === "number");
    const draw = () => fill(wrap, h("legend", {}, words(key)),
      obj[key].map((x, i) => {
        const long = String(x ?? "").length > 60;
        const el = h(long ? "textarea" : "input", { type: long ? undefined : nums ? "number" : "text", value: String(x ?? ""), rows: long ? 3 : undefined, "aria-label": `${words(key)} ${i + 1}`, lang: JA.test(String(x ?? "")) ? "ja" : undefined });
        if (long) el.value = String(x ?? "");
        el.addEventListener("input", () => { obj[key][i] = nums ? Number(el.value) : el.value; changed(); });
        return h("div", { class: "ce-item" }, el, btn("Remove", () => { obj[key].splice(i, 1); changed(); draw(); }, "small ghost"));
      }),
      btn("Add", () => { obj[key].push(nums ? 0 : ""); changed(); draw(); }, "small ghost", "plus"));
    draw();
    return wrap;
  };
  const objectList = (obj, key, ctx) => {
    const wrap = h("fieldset", { class: "ce-group" });
    const draw = () => fill(wrap, h("legend", {}, words(key)),
      obj[key].map((x, i) => h("div", { class: "ce-sub" },
        isObj(x) ? objFields(x, { ...ctx, top: false, only: null, hide: null, isNew: ctx.isNew || fresh.has(x) }) : h("p", {}, JSON.stringify(x)),
        h("div", { class: "row" },
          btn("Remove", () => { obj[key].splice(i, 1); changed(); draw(); }, "small ghost", "trash-2"),
          isObj(x) ? btn("Duplicate", () => { const c = copyOf(x, st.value, false); fresh.add(c); obj[key].splice(i + 1, 0, c); changed(); draw(); }, "small ghost") : null))),
      obj[key].length && isObj(obj[key][0]) ? btn(`Add to ${words(key).toLowerCase()}`, () => { const c = copyOf(obj[key].at(-1), st.value, true); fresh.add(c); obj[key].push(c); changed(); draw(); }, "small ghost", "plus") : null);
    draw();
    return wrap;
  };

  /* records */
  const record = (list, r, draw) => {
    const [id, text] = title(r);
    const d = h("details", { class: "ce-rec", "data-id": id }, h("summary", {}, h("strong", {}, id), " ", h("span", { lang: JA.test(text) ? "ja" : undefined }, text)));
    let built = false;
    d.addEventListener("toggle", () => {
      if (!d.open || built) return;
      built = true;
      const isNew = fresh.has(r);
      d.append(objFields(r, { top: true, isNew, hide: sentences ? ["id", "word", "answer"] : [] }),
        h("div", { class: "row ce-rec-actions" },
          sentences ? null : btn("Duplicate", () => { const c = copyOf(r, st.value, false); fresh.add(c); list.splice(list.indexOf(r) + 1, 0, c); changed(); draw(c); }, "small ghost"),
          btn("Delete", () => { if (!confirm(`Delete ${id || "this item"}? Learners won't see it any more.`)) return; list.splice(list.indexOf(r), 1); changed(); draw(); }, "small ghost danger", "trash-2")));
    });
    return d;
  };
  const drawLists = (openThis = null) => {
    const q = filter.value.trim().toLowerCase();
    fill(lists, collections(st.value).map(({ key, list }) => {
      const sec = h("section", { class: "card ce-list" });
      const draw = (o = null) => drawLists(o);
      const shown = list.filter((r) => !q || JSON.stringify(r).toLowerCase().includes(q) || strings(r).some((s) => s.text.toLowerCase().includes(q)));
      fill(sec, h("h2", {}, key ? words(key) : "Items", " ", h("span", { class: "sub" }, q ? `${shown.length} of ${list.length} shown` : `${list.length}`)),
        shown.map((r) => { const d = record(list, r, draw); if (r === openThis || (q && shown.length <= 5)) d.open = true; return d; }),
        sentences ? null : btn(`Add new ${key ? words(key).toLowerCase().replace(/s$/, "") : "item"}`, () => {
          const c = copyOf(list.at(-1), st.value, true);
          fresh.add(c);
          list.push(c);
          filter.value = "";
          changed();
          drawLists(c);
        }, "small", "plus"));
      return sec;
    }));
    lists.querySelectorAll("details[open]").forEach((d) => d.dispatchEvent(new Event("toggle")));
    if (openThis) lists.querySelector("details[open]")?.scrollIntoView({ block: "center" });
  };
  filter.addEventListener("input", () => drawLists());

  /* the file's own fields (lesson number, titles, notes) */
  const top = isObj(st.value) ? Object.keys(st.value).filter((k) => !collections(st.value).some((c) => c.key === k)) : [];
  const details = top.length ? h("details", { class: "card ce-filefields" }, h("summary", {}, h("strong", {}, "File details")), objFields(st.value, { top: false, only: top })) : null;

  /* review and publish */
  const drawBar = () => {
    if (!dirty()) return fill(bar, h("span", { class: "sub" }, "No changes yet. Open an item, edit it, then publish."));
    const list = changes(st.orig, st.value);
    fill(bar,
      h("span", {}, h("strong", {}, `${list.length} change${list.length === 1 ? "" : "s"}`), " not published yet"),
      btn("Review and publish", review, "primary", "upload"),
      btn("Undo all", () => { if (confirm("Undo every change you made to this file?")) { st.value = structuredClone(st.orig); drawLists(); drawBar(); } }, "small ghost", "rotate-ccw"));
  };
  const review = () => {
    const issues = problems(st.value, { sentences });
    const list = changes(st.orig, st.value);
    const msg = h("input", { id: "ce-msg", type: "text", value: `Edit ${label}`, maxlength: "120" });
    const out = h("div", { role: "status" });
    const dialog = h("section", { class: "card ce-review" },
      h("h2", {}, "Review your changes"),
      h("ul", { class: "ce-changes" }, list.slice(0, 60).map((c) => h("li", {}, c)), list.length > 60 ? h("li", {}, `…and ${list.length - 60} more`) : null),
      issues.length ? notice("error", h("strong", {}, "Fix these first: "), h("ul", {}, issues.map((x) => h("li", {}, x)))) : null,
      h("div", { class: "field" }, h("label", { for: "ce-msg" }, "Note about this change (kept in the site's history)"), msg),
      h("div", { class: "row" },
        btn("Publish", async (e) => {
          const b = e.currentTarget;
          b.disabled = true;
          fill(out, h("p", { class: "sub" }, "Publishing…"));
          try {
            const files = [{ path, text: patch(st.text, st.value), sha: st.sha }];
            if (sentences) files.push(...sentenceTexts(st.sources, st.orig, st.value));
            const c = await github.commit(files, `${msg.value.trim() || `Edit ${label}`}\n\nMade in the admin content editor.`);
            st.orig = structuredClone(st.value);
            setGuard(null);
            toast("Published", { ico: "circle-check", tone: "good" });
            fill(out, notice("good", h("strong", {}, "Published. "), "The site shows it in about 1–2 minutes (reload a page to see it). ", link(c.url, "See the change on GitHub"), "."));
            st.text = files[0].text;
            Object.assign(st, await github.read(path, c.sha));
            if (sentences) st.sources = await sentenceSources(Number(sentenceFile(path)[1]));
            drawBar();
          } catch (err) {
            b.disabled = false;
            fill(out, notice("error", err.message, err.conflict ? h("div", {}, btn("Reload the latest version", reopen, "small")) : null));
          }
        }, "primary", "upload"),
        btn("Keep editing", () => dialog.remove(), "ghost")),
      out);
    if (issues.length) dialog.querySelector("button.primary").disabled = true;
    body.querySelector(".ce-review")?.remove();
    bar.after(dialog);
    dialog.scrollIntoView({ block: "start" });
  };

  const warn = [];
  if (/\/listening\//.test(path)) warn.push("The recorded audio isn't made again when you edit here. If you change what is said (script, intro or question), the old recording still plays: ask your developer to run tools/make-audio-aivis.py. Changing the English, explanations and choices that aren't spoken is fine.");
  if (sentences) warn.push("Each word has one sentence question. The first choice is always the right answer (choices are shuffled for learners).");
  if (/\/vocab\//.test(path)) warn.push("If you change a word's kana or kanji, also check its sentence question (Sentence questions for the same lesson).");
  fill(body,
    warn.map((w) => notice("info", w)),
    h("div", { class: "row ce-find" }, h("label", { for: "ce-filter", class: "visually-hidden" }, "Filter"), filter),
    details, lists, bar);
  drawLists();
  drawBar();
}


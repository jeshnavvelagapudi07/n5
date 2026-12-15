// DOM helpers and the design-system components (see docs/design-system.md).
// Text is always set with textContent (never innerHTML).
import * as tts from "./tts.js";
import { getMode } from "./kana.js";
import { icon } from "./icons.js";
import { countUp, spr, reduced } from "./fx.js";
export { icon };

export function h(tag, props = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v === null || v === undefined || v === false) continue;
    if (k === "class") el.className = v;
    else if (k === "text") el.textContent = v;
    else if (k.startsWith("on")) el.addEventListener(k.slice(2).toLowerCase(), v);
    else if (k === "style") el.style.cssText = v;
    else if (k in el && !k.includes("-") && k !== "list") el[k] = v;
    else el.setAttribute(k, v === true ? "" : v);
  }
  // Shared variants also cover buttons built directly by feature views.
  const classes = el.classList;
  if (tag === "button" || classes.contains("btn") || classes.contains("icon-btn")) {
    const primary = el.matches(".primary,.btn-primary");
    const quiet = el.matches(".quiet,.icon-btn,.btn-quiet,.btn-link,.linklike,.flag-btn,.w,.day,[role=tab]");
    classes.add(primary ? "btn-primary" : quiet ? "btn-quiet" : "btn-secondary");
  }
  append(el, kids);
  return el;
}

/** Like el.append / el.replaceChildren, but skips null/false and flattens arrays. */
export function add(el, ...kids) { append(el, kids); return el; }
export function fill(el, ...kids) { el.replaceChildren(); append(el, kids); return el; }

function append(el, kids) {
  for (const k of kids.flat(Infinity)) {
    if (k === null || k === undefined || k === false) continue;
    el.append(k instanceof Node ? k : document.createTextNode(String(k)));
  }
}

/** Japanese text in the learner's chosen script: kana only, kanji + kana line, or kanji only. */
export function jp(ja, kana, { tag = "p", cls = "", big = false, speak = null } = {}) {
  const mode = getMode();
  const main = mode === "kana" ? kana || ja : ja;
  const showKana = mode === "both" && kana && kana !== ja;
  return h("div", { class: `jp ${big ? "big" : ""} ${cls}` },
    h(tag, { lang: "ja", class: "ja" }, main, speak ? [" ", speakBtn(speak)] : null),
    showKana ? h("p", { lang: "ja", class: "kana" }, kana) : null);
}

export function speakBtn(text, label = "Listen") {
  const b = h("button", { class: "icon-btn speak", type: "button", "aria-label": `${label}: ${text}`, title: label,
    onclick: (e) => {
      e.stopPropagation();
      b.classList.add("speaking");
      Promise.resolve(tts.say(text)).finally(() => b.classList.remove("speaking"));
    } }, icon("volume-2", { size: 18 }));
  return b;
}

export const link = (href, text, cls = "") => h("a", { href, class: cls }, text);

/* ---------- buttons ---------- */

// Short names → design-system classes (short names stay too, as test and CSS hooks).
const BTN = { primary: "btn-primary", small: "btn-sm", wide: "btn-block", hidden: "invisible", lg: "btn-lg" };
const btnCls = (cls) => ["btn", ...String(cls).split(/\s+/).filter(Boolean).flatMap((c) => [c, BTN[c]].filter(Boolean))].join(" ");
/** Label with a trailing → or leading ← set apart, so it can nudge on hover. */
function label(text, ico) {
  const kids = [];
  if (ico) kids.push(icon(ico, { size: 18 }));
  if (typeof text !== "string") return [...kids, text];
  const m = /^(←\s*)?(.*?)(\s*→)?$/.exec(text);
  if (m[1]) kids.push(h("span", { class: "arr back" }, "←"), " ");
  kids.push(h("span", { class: "lbl" }, m[2]));
  if (m[3]) kids.push(" ", h("span", { class: "arr" }, "→"));
  return kids;
}
export const btn = (text, onclick, cls = "", ico = null) => h("button", { type: "button", class: btnCls(cls), onclick }, label(text, ico));
export const btnLink = (href, text, cls = "", ico = null) => h("a", { href, class: btnCls(cls) }, label(text, ico));
export const iconBtn = (name, aria, onclick, cls = "") => h("button", { type: "button", class: `icon-btn ${cls}`, "aria-label": aria, title: aria, onclick }, icon(name, { size: 20 }));

/* ---------- page frame ---------- */

/**
 * A page: <section class="page"> with a header (crumbs, eyebrow, h1, lead, actions).
 * title can be a string or { title, eyebrow, lead, crumbs, actions, cls, art }.
 */
export function page(title, ...content) {
  const o = typeof title === "string" ? { title } : title;
  const crumbsEl = content.length && content[0] instanceof Node && content[0].classList?.contains("crumbs") ? content.shift() : o.crumbs || null;
  return h("section", { class: `page ${o.cls || ""}` },
    h("header", { class: `page-head ${o.art ? "has-art" : ""}` },
      crumbsEl,
      o.eyebrow ? h("p", { class: "eyebrow" }, o.eyebrow) : null,
      h("h1", { tabindex: "-1" }, o.title),
      o.lead ? h("p", { class: "lead" }, o.lead) : null,
      o.actions ? h("div", { class: "row head-actions" }, o.actions) : null,
      o.art || null),
    ...content);
}

export function crumbs(...items) {
  return h("nav", { class: "crumbs", "aria-label": "Breadcrumb" },
    h("ol", {}, items.map((it, i) => h("li", {},
      i ? icon("chevron-right", { size: 14, cls: "sep" }) : null,
      typeof it === "string" ? h("span", { "aria-current": "page" }, it) : link(it[0], it[1])))));
}

/* ---------- small pieces ---------- */

const CHIP_ICON = { passed: "check", mastered: "star", started: "circle-dot", locked: "lock", new: null };
export function chip(text, cls = "") {
  const ico = cls.split(/\s+/).map((c) => CHIP_ICON[c]).find(Boolean);
  return h("span", { class: `chip ${cls}` }, ico ? icon(ico, { size: 13 }) : null, text);
}

export function bar(value, label, cls = "") {
  const v = Math.max(0, Math.min(100, Number(value) || 0));
  return h("div", { class: `bar ${cls}`, role: "progressbar", "aria-valuemin": 0, "aria-valuemax": 100, "aria-valuenow": Math.round(v), "aria-label": label },
    h("span", { style: `width:${v}%` }));
}

/** Progress ring. pct 0–1. `center` is shown inside (text or node). */
export function ring(pct, { size = 64, stroke = 7, label = "", center = null, cls = "" } = {}) {
  const NS = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("viewBox", "0 0 100 100");
  svg.setAttribute("aria-hidden", "true");
  const r = 50 - stroke * 0.75 - 2;
  for (const [k, extra] of [["track", {}], ["arc", { pathLength: "100", "stroke-dasharray": "100", "stroke-dashoffset": String(100 - Math.max(0, Math.min(1, pct)) * 100) }]]) {
    const c = document.createElementNS(NS, "circle");
    c.setAttribute("class", k);
    c.setAttribute("cx", "50"); c.setAttribute("cy", "50"); c.setAttribute("r", String(r));
    c.setAttribute("stroke-width", String(stroke * 1.5));
    for (const [a, v] of Object.entries(extra)) c.setAttribute(a, v);
    svg.append(c);
  }
  return h("div", { class: `ring ${pct >= 1 ? "full" : ""} ${cls}`, style: `--size:${size}px`, role: "img", "aria-label": label || `${Math.round(pct * 100)}%` },
    svg, center !== null ? h("div", { class: "ring-center" }, center) : null);
}

/** A metro-style station number plate: line code + number (N5·06). */
export function station(line, no, cls = "") {
  return h("span", { class: `station ${cls}`, "data-line": line, "aria-hidden": "true" },
    h("span", { class: "code" }, line.toUpperCase()), no !== null && no !== undefined ? h("span", { class: "no" }, typeof no === "number" ? String(no).padStart(2, "0") : no) : null);
}

/** A stat tile: label, value (counts up), optional sub line and icon. */
export function stat({ label, value, sub = null, ico = null, tone = "", suffix = "" }) {
  const v = h("span", { class: "stat-value" });
  if (typeof value === "number") countUp(v, value, { suffix }); else v.textContent = value;
  return h("div", { class: `stat ${tone}` },
    h("p", { class: "stat-label" }, ico ? icon(ico, { size: 16 }) : null, label),
    v, sub ? h("p", { class: "stat-sub" }, sub) : null);
}

export const kbd = (k) => h("kbd", {}, k);

/** Segmented control (radio group). */
export function seg(name, options, value, onchange, aria) {
  return h("div", { class: "seg", role: "radiogroup", "aria-label": aria || name },
    options.map(([v, text, ico]) => h("label", { class: "seg-opt" },
      h("input", { type: "radio", name, value: String(v), checked: String(v) === String(value), onchange: () => onchange(v) }),
      h("span", {}, ico ? icon(ico, { size: 16 }) : null, text))));
}

/** A switch (checkbox styled as a toggle). */
export const switchEl = (checked, onchange, aria) => h("input", { type: "checkbox", class: "switch", role: "switch", checked, "aria-label": aria || null, onchange: (e) => onchange(e.target.checked) });

/* ---------- loading, empty, error ---------- */

const bone = (cls, style = "") => h("span", { class: `bone ${cls}`, style });
/** Skeleton placeholders shaped like the page that is loading. */
export function skeleton(kind = "page") {
  const head = [bone("w-20 t-sm"), bone("w-60 t-xl"), bone("w-80")];
  const body = {
    page: [bone("w-100"), bone("w-90"), bone("w-70"), h("div", { class: "skel-grid" }, [1, 2, 3].map(() => bone("card")))],
    dash: [h("div", { class: "skel-grid wide" }, bone("card tall"), bone("card tall")), h("div", { class: "skel-grid" }, [1, 2, 3, 4].map(() => bone("card")))],
    path: [bone("card tall"), ...[1, 2, 3, 4, 5, 6].map(() => h("div", { class: "skel-row" }, bone("dot"), bone("w-60")))],
    cards: [h("div", { class: "skel-grid" }, [1, 2, 3, 4, 5, 6].map(() => bone("card")))],
    quiz: [bone("w-100 t-sm"), bone("card tall"), h("div", { class: "skel-grid two" }, [1, 2, 3, 4].map(() => bone("choice")))],
  }[kind] || [];
  return h("div", { class: `skeleton skel-${kind}`, role: "status", "aria-live": "polite" },
    h("span", { class: "visually-hidden" }, "Loading…"), kind === "quiz" ? null : head, body);
}
export const loading = (what = "Loading…", kind = "page") => { const s = skeleton(kind); s.querySelector(".visually-hidden").textContent = what; return s; };

/** Empty state: a drawn ensō (or icon), a title, a line of text and an optional action. */
export function empty({ title, text = null, action = null, art = "enso", ico = null }) {
  return h("div", { class: "empty" },
    art === "enso" ? enso() : h("div", { class: "empty-ico" }, icon(ico || "sparkles", { size: 28 })),
    h("p", { class: "empty-title" }, title),
    text ? h("p", { class: "empty-text" }, text) : null,
    action);
}

/** A brush-stroke circle (ensō), drawn on when it appears. */
export function enso(cls = "") {
  const NS = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("viewBox", "0 0 120 120");
  svg.setAttribute("class", `enso ${cls}`);
  svg.setAttribute("aria-hidden", "true");
  const p = document.createElementNS(NS, "path");
  p.setAttribute("d", "M60 14c25 0 46 20 46 46s-21 46-46 46-46-20-46-46c0-19 11-35 27-42");
  p.setAttribute("pathLength", "100");
  svg.append(p);
  return svg;
}

export function errorBox(err, retry) {
  return h("div", { class: "notice error", role: "alert" },
    icon("triangle-alert", { size: 20 }),
    h("div", {},
      h("p", {}, "Something went wrong: ", err?.message || String(err)),
      navigator.onLine === false ? h("p", {}, "You seem to be offline. Pages you've opened before still work.") : null,
      retry ? btn("Try again", retry, "small") : null));
}

export function notice(kind, ...kids) {
  const ico = { tip: "lightbulb", error: "triangle-alert", ok: "circle-check", info: "info" }[kind] || "info";
  return h("div", { class: `notice ${kind}` }, icon(ico, { size: 20 }), h("div", {}, kids));
}

/* ---------- toasts ---------- */

function stack() {
  let s = document.getElementById("toasts");
  if (!s) { s = h("div", { id: "toasts", class: "toasts", role: "status", "aria-live": "polite" }); document.body.append(s); }
  return s;
}

/** A short message. opts: { ico, tone, ms } */
export function toast(msg, { ico = null, tone = "", ms = 3200 } = {}) {
  for (const o of stack().children) if (o.textContent === msg) o.remove();
  const t = h("div", { class: `toast ${tone}` }, ico ? icon(ico, { size: 18 }) : null, h("span", {}, msg));
  stack().append(t);
  spr(t, { transform: ["translateY(16px) scale(.96)", "none"], opacity: [0, 1] }, { bounce: 0.35, duration: 0.5 });
  setTimeout(() => {
    if (reduced() || !t.animate) return t.remove();
    t.animate([{ opacity: 1 }, { opacity: 0, transform: "translateY(8px)" }], { duration: 220, fill: "forwards" }).finished.catch(() => {}).finally(() => t.remove());
  }, ms);
  // keep the legacy single element id for anything that looked for it
  t.id = "toast";
  stack().querySelectorAll("#toast").forEach((o) => { if (o !== t) o.removeAttribute("id"); });
  return t;
}

/* ---------- chart tooltip ---------- */

let tipEl = null;
/** Attach a tooltip to a chart mark: read() returns [value, label]. Hover and keyboard focus. */
export function vizTip(mark, read) {
  const show = (e) => {
    tipEl ||= document.body.appendChild(h("div", { class: "viz-tip", role: "tooltip" }));
    const [value, lbl] = read();
    fill(tipEl, h("strong", {}, value), h("span", {}, lbl));
    tipEl.classList.add("on");
    const r = mark.getBoundingClientRect();
    const x = e?.clientX ?? r.left + r.width / 2;
    const tw = tipEl.offsetWidth;
    tipEl.style.left = `${Math.max(8, Math.min(innerWidth - tw - 8, x - tw / 2))}px`;
    tipEl.style.top = `${Math.max(8, r.top - tipEl.offsetHeight - 10)}px`;
  };
  const hide = () => tipEl?.classList.remove("on");
  mark.addEventListener("pointerenter", show);
  mark.addEventListener("pointermove", show);
  mark.addEventListener("pointerleave", hide);
  mark.addEventListener("focus", () => show());
  mark.addEventListener("blur", hide);
  return mark;
}
export const hideTip = () => tipEl?.classList.remove("on");

export const STATUS_LABEL = { new: "Not started", started: "In progress", passed: "Passed", mastered: "Mastered", skipped: "Studied before" };

/** An error for links to things that don't exist: shown as "not found", not logged. */
export const notFound = (msg) => Object.assign(new Error(msg), { notFound: true });

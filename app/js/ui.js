// Tiny DOM helpers. Text is always set with textContent (never innerHTML).
import { settings } from "./store.js";
import * as tts from "./tts.js";
import { getMode } from "./kana.js";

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
  return h("button", { class: "icon speak", type: "button", "aria-label": `${label}: ${text}`, title: label,
    onclick: (e) => { e.stopPropagation(); tts.say(text); } }, "🔊");
}

export const link = (href, text, cls = "") => h("a", { href, class: cls }, text);
// Buttons use daisyUI classes; short names map to them (the short names stay too, for tests and CSS hooks).
const BTN = { primary: "btn-primary", ghost: "btn-ghost", small: "btn-sm", danger: "btn-error btn-outline", wide: "btn-block", hidden: "invisible" };
const btnCls = (cls) => ["btn", ...String(cls).split(/\s+/).filter(Boolean).flatMap((c) => [c, BTN[c]].filter(Boolean))].join(" ");
export const btn = (text, onclick, cls = "") => h("button", { type: "button", class: btnCls(cls), onclick }, text);
export const btnLink = (href, text, cls = "") => h("a", { href, class: btnCls(cls) }, text);

export function page(title, ...content) {
  return h("section", { class: "page" }, h("h1", { tabindex: "-1" }, title), ...content);
}

export function crumbs(...items) {
  return h("nav", { class: "crumbs", "aria-label": "Breadcrumb" },
    items.map((it, i) => [i ? h("span", { "aria-hidden": "true" }, " › ") : null, typeof it === "string" ? it : link(it[0], it[1])]));
}

export function chip(text, cls = "") {
  return h("span", { class: `chip ${cls}` }, text);
}

export function bar(value, label) {
  return h("div", { class: "bar", role: "progressbar", "aria-valuemin": 0, "aria-valuemax": 100, "aria-valuenow": value, "aria-label": label },
    h("span", { style: `width:${Math.max(0, Math.min(100, value))}%` }));
}

export function loading(what = "Loading…") {
  return h("p", { class: "loading-text", role: "status" }, what);
}

export function errorBox(err, retry) {
  return h("div", { class: "notice error", role: "alert" },
    h("p", {}, "Something went wrong: ", err?.message || String(err)),
    navigator.onLine === false ? h("p", {}, "You seem to be offline. Pages you've opened before still work.") : null,
    retry ? btn("Try again", retry) : null);
}

let toastTimer;
export function toast(msg) {
  let t = document.getElementById("toast");
  if (!t) { t = h("div", { id: "toast", role: "status", "aria-live": "polite" }); document.body.append(t); }
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove("show"), 3000);
}

export const STATUS_LABEL = { new: "Not started", started: "In progress", passed: "Passed", mastered: "Mastered ⭐" };

/** An error for links to things that don't exist: shown as "not found", not logged. */
export const notFound = (msg) => Object.assign(new Error(msg), { notFound: true });

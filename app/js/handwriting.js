// Handwriting practice: write a kanji or kana stroke by stroke with a finger, pen or mouse, and each stroke
// is checked against KanjiVG's stroke (data/strokes.json, in a 109×109 box): right place, right shape,
// right direction, right order. A correct stroke snaps to the neat version; after two misses the
// expected stroke is shown, after three it is filled in and counted as missed.
import { h, icon } from "./ui.js";

const NS = "http://www.w3.org/2000/svg";
const N = 24; // points compared per stroke
const svgEl = (tag, attrs = {}) => { const e = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v); return e; };
let data = null;
export const loadStrokes = () => (data ||= fetch("data/strokes.json").then((r) => r.json()).then((d) => d.strokes));

const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
export const length = (pts) => pts.reduce((t, p, i) => (i ? t + dist(pts[i - 1], p) : 0), 0);

/** n points evenly spaced along a polyline. */
export function resample(pts, n = N) {
  if (pts.length < 2) return Array.from({ length: n }, () => pts[0] || [0, 0]);
  const total = length(pts) || 1;
  const out = [pts[0]];
  let seg = 0, acc = 0;
  for (let k = 1; k < n - 1; k++) {
    const target = (total * k) / (n - 1);
    while (seg < pts.length - 2 && acc + dist(pts[seg], pts[seg + 1]) < target) acc += dist(pts[seg], pts[++seg]);
    const d = dist(pts[seg], pts[seg + 1]) || 1;
    const f = Math.min(1, Math.max(0, (target - acc) / d));
    out.push([pts[seg][0] + (pts[seg + 1][0] - pts[seg][0]) * f, pts[seg][1] + (pts[seg + 1][1] - pts[seg][1]) * f]);
  }
  out.push(pts.at(-1));
  return out;
}

const meanDist = (a, b) => a.reduce((t, p, i) => t + dist(p, b[i]), 0) / a.length;

/**
 * Compares a drawn stroke with the expected one (both lists of [x, y] in the 109 box).
 * Returns { ok, why } where why is "" | "direction" | "shape". Short strokes (dots) get more room.
 */
export function matchStroke(drawn, expected) {
  if (drawn.length < 2) drawn = [drawn[0], drawn[0]];
  const a = resample(drawn), b = resample(expected);
  const short = length(expected) < 18;
  const limit = short ? 16 : 13;
  const fwd = meanDist(a, b), back = meanDist(a, [...b].reverse());
  if (fwd <= limit && fwd <= back + 2) return { ok: true, why: "" };
  if (back <= limit && !short) return { ok: false, why: "direction" };
  if (short && Math.min(fwd, back) <= limit) return { ok: true, why: "" }; // a dot can be drawn either way
  return { ok: false, why: "shape" };
}

/** Points along an SVG path element (rendered in the pad, so its length can be measured). */
export function pathPoints(path, n = N) {
  const total = path.getTotalLength();
  return Array.from({ length: n }, (_, i) => { const p = path.getPointAtLength((total * i) / (n - 1)); return [p.x, p.y]; });
}

/**
 * A writing pad for one character. onDone({ char, strokes, firstTry, missed }) when the last stroke is written.
 * opts.outline: show the faint model character underneath.
 */
export function writePad(char, info, { outline = true, onDone, onStroke } = {}) {
  const svg = svgEl("svg", { viewBox: "0 0 109 109", class: "wp-svg", role: "img", "aria-label": `Writing pad for ${char}: ${info.p.length} strokes` });
  svg.append(svgEl("path", { d: "M54.5 0V109M0 54.5H109", class: "so-grid" }));
  const model = svgEl("g", { class: `wp-model${outline ? "" : " hidden"}` });
  const hint = svgEl("g", { class: "wp-hint" });
  const ink = svgEl("g", { class: "wp-ink" });
  const live = svgEl("polyline", { class: "wp-live", points: "" });
  const refs = info.p.map((d) => { const p = svgEl("path", { d }); model.append(p); return p; });
  svg.append(model, hint, ink, live);

  let at = 0, misses = 0, firstTry = 0, missed = 0, pts = null;
  const msg = h("p", { class: "wp-msg", role: "status", "aria-live": "polite" }, `Stroke 1 of ${info.p.length}`);
  const say = (t, tone = "") => { msg.textContent = t; msg.className = `wp-msg ${tone}`; };

  const toBox = (e) => {
    const pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY;
    const q = pt.matrixTransform(svg.getScreenCTM().inverse());
    return [q.x, q.y];
  };
  const showHint = (i, animate) => {
    hint.replaceChildren();
    const p = svgEl("path", { d: info.p[i], class: animate ? "draw" : "", pathLength: "1" });
    const s = pathPoints(refs[i], 2)[0];
    hint.append(p, svgEl("circle", { cx: s[0], cy: s[1], r: 3.2, class: "wp-start" }));
  };
  const accept = (counted) => {
    ink.append(svgEl("path", { d: info.p[at], class: counted ? "" : "missed" }));
    hint.replaceChildren();
    if (counted && !misses) firstTry++;
    if (!counted) missed++;
    at++; misses = 0;
    onStroke?.(at);
    if (at === info.p.length) {
      say(missed ? `Done: ${firstTry} of ${info.p.length} strokes right first time.` : "Done: every stroke right first time!", missed ? "" : "ok");
      svg.classList.add("done");
      onDone?.({ char, strokes: info.p.length, firstTry, missed });
    } else say(`Stroke ${at + 1} of ${info.p.length}`);
  };

  svg.addEventListener("pointerdown", (e) => {
    if (at >= info.p.length) return;
    e.preventDefault();
    svg.setPointerCapture?.(e.pointerId);
    pts = [toBox(e)];
    live.setAttribute("points", pts.map((p) => p.join(",")).join(" "));
  });
  svg.addEventListener("pointermove", (e) => {
    if (!pts) return;
    pts.push(toBox(e));
    live.setAttribute("points", pts.map((p) => p.join(",")).join(" "));
  });
  const end = () => {
    if (!pts) return;
    const drawn = pts; pts = null;
    live.setAttribute("points", "");
    const r = matchStroke(drawn, pathPoints(refs[at]));
    if (r.ok) return accept(true);
    misses++;
    svg.classList.remove("shake"); void svg.getBoundingClientRect(); svg.classList.add("shake");
    if (misses >= 3) { say("Here it is: the stroke is filled in. Carry on with the next one."); return accept(false); }
    if (r.why === "direction") say("Right shape, wrong direction: start from the dot.", "warn");
    else say(misses === 2 ? "Follow the highlighted stroke, starting from the dot." : `Not quite. Stroke ${at + 1} ${at === 0 ? "starts" : "comes next"} — try again.`, "warn");
    if (misses >= 2 || r.why === "direction") showHint(at, misses >= 2);
  };
  svg.addEventListener("pointerup", end);
  svg.addEventListener("pointercancel", end);

  const reset = () => { at = 0; misses = 0; firstTry = 0; missed = 0; ink.replaceChildren(); hint.replaceChildren(); svg.classList.remove("done"); say(`Stroke 1 of ${info.p.length}`); };
  const el = h("div", { class: "wp" }, svg, msg,
    h("div", { class: "row wp-tools" },
      h("button", { type: "button", class: "btn ghost small", onclick: () => showHint(Math.min(at, info.p.length - 1), true) }, icon("lightbulb", { size: 16 }), " Show stroke"),
      h("button", { type: "button", class: "btn ghost small", onclick: reset }, icon("rotate-ccw", { size: 16 }), " Start again"),
      h("label", { class: "wp-outline" }, h("input", { type: "checkbox", checked: outline, onchange: (e) => model.classList.toggle("hidden", !e.target.checked) }), " Outline")));
  el.reset = reset;
  return el;
}

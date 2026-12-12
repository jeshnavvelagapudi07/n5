// Animated stroke order from KanjiVG paths (data/strokes.json): strokes draw one by one, numbered.
import { h, icon } from "./ui.js";
import { reduced } from "./fx.js";

const NS = "http://www.w3.org/2000/svg";
let data = null;
const load = () => (data ||= fetch("data/strokes.json").then((r) => r.json()).then((d) => d.strokes));
const svgEl = (tag, attrs = {}) => { const e = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v); return e; };

function drawChar(ch, info, { delay = 0, step = 0.55 } = {}) {
  const svg = svgEl("svg", { viewBox: "0 0 109 109", class: "so-svg", role: "img", "aria-label": `${ch}: ${info.p.length} strokes` });
  // the grid: a dotted cross, like practice paper
  svg.append(svgEl("path", { d: "M54.5 0V109M0 54.5H109", class: "so-grid" }));
  const ghost = svgEl("g", { class: "so-ghost" });
  const ink = svgEl("g", { class: "so-ink" });
  const nums = svgEl("g", { class: "so-nums" });
  info.p.forEach((d, i) => {
    ghost.append(svgEl("path", { d }));
    const p = svgEl("path", { d, pathLength: "1", style: `animation-delay:${(delay + i * step).toFixed(2)}s` });
    ink.append(p);
    if (info.n?.[i]) {
      const t = svgEl("text", { x: info.n[i][0], y: info.n[i][1], style: `animation-delay:${(delay + i * step).toFixed(2)}s` });
      t.textContent = String(i + 1);
      nums.append(t);
    }
  });
  svg.append(ghost, ink, nums);
  return svg;
}

/** A stroke-order figure for one or more characters, with a replay button. */
export function strokeOrder(text) {
  const fig = h("figure", { class: "stroke-order" });
  const stage = h("div", { class: "so-stage" });
  const play = async () => {
    const all = await load();
    let delay = 0;
    stage.replaceChildren(...[...text].map((ch) => {
      const info = all[ch];
      if (!info) return h("span", { class: "so-missing", lang: "ja" }, ch);
      const el = drawChar(ch, info, { delay });
      delay += info.p.length * 0.55 + 0.3;
      return el;
    }));
    fig.classList.toggle("still", reduced());
  };
  fig.append(stage, h("figcaption", {},
    h("button", { type: "button", class: "btn ghost small", onclick: play }, icon("rotate-ccw", { size: 16 }), " Replay")));
  play();
  return fig;
}

/** A button that opens the stroke order for `text` inside `host`. */
export function strokeButton(text, host) {
  let fig = null;
  const b = h("button", { type: "button", class: "btn ghost small so-btn", "aria-expanded": "false",
    onclick: () => {
      if (fig) { fig.remove(); fig = null; b.setAttribute("aria-expanded", "false"); return; }
      fig = strokeOrder(text);
      host().append(fig);
      b.setAttribute("aria-expanded", "true");
    } }, icon("pen-line", { size: 16 }), " Stroke order");
  return b;
}

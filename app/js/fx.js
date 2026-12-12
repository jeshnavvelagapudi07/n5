// Motion and feedback: spring animations (Motion), petal bursts, count-ups and
// small synthesized sound effects. Everything respects "reduce motion" (OS or Settings).
import { animate, spring } from "../vendor/motion.js";
import { settings } from "./store.js";

const mq = typeof matchMedia === "function" ? matchMedia("(prefers-reduced-motion: reduce)") : { matches: false };
/** True when animations should be minimal. */
export const reduced = () => document.documentElement.dataset.motion === "reduce" || mq.matches;

/** Spring-animate an element. Falls back to a plain jump when motion is reduced. */
export function spr(el, keyframes, opts = {}) {
  if (!el || reduced()) return Promise.resolve();
  try {
    return animate(el, keyframes, { type: spring, bounce: 0.3, duration: 0.6, ...opts }).finished;
  } catch {
    return Promise.resolve();
  }
}

/** Animate in with a short ease (no spring). */
export function ease(el, keyframes, opts = {}) {
  if (!el || reduced() || !el.animate) return Promise.resolve();
  return el.animate(keyframes, { duration: 320, easing: "cubic-bezier(.22,1,.36,1)", fill: "both", ...opts }).finished.catch(() => {});
}

/* ---------- petals ---------- */

const PETAL_COLORS = ["var(--shu)", "var(--sakura-deep)", "var(--kin)", "var(--matcha)"];

/** A small burst of sakura petals from an element (or a point). */
export function burst(from, { count = 14, spread = 1, colors = PETAL_COLORS } = {}) {
  if (reduced() || !from) return;
  const r = from.getBoundingClientRect ? from.getBoundingClientRect() : from;
  const cx = r.left + (r.width || 0) / 2, cy = r.top + (r.height || 0) / 2;
  const layer = document.createElement("div");
  layer.className = "fx-layer";
  layer.setAttribute("aria-hidden", "true");
  document.body.append(layer);
  const done = [];
  for (let i = 0; i < count; i++) {
    const p = document.createElement("i");
    p.className = `petal ${i % 3 === 0 ? "dot" : ""}`;
    p.style.background = colors[i % colors.length];
    p.style.left = `${cx}px`;
    p.style.top = `${cy}px`;
    layer.append(p);
    const a = (Math.PI * 2 * i) / count + Math.random() * 0.6;
    const dist = (50 + Math.random() * 70) * spread;
    const dx = Math.cos(a) * dist, dy = Math.sin(a) * dist - 30 * spread;
    const rot = (Math.random() * 360) | 0;
    done.push(p.animate([
      { transform: "translate(-50%,-50%) scale(.4) rotate(0deg)", opacity: 1 },
      { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(1) rotate(${rot}deg)`, opacity: 1, offset: 0.55 },
      { transform: `translate(calc(-50% + ${dx * 1.15}px), calc(-50% + ${dy + 60}px)) scale(.8) rotate(${rot + 120}deg)`, opacity: 0 },
    ], { duration: 900 + Math.random() * 400, easing: "cubic-bezier(.2,.8,.3,1)", fill: "forwards" }).finished);
  }
  Promise.all(done).catch(() => {}).finally(() => layer.remove());
}

/** A bigger celebration across the top of the screen. */
export function shower(count = 36) {
  if (reduced()) return;
  const w = innerWidth;
  for (let k = 0; k < 3; k++) setTimeout(() => burst({ left: w * (0.25 + k * 0.25), top: 80, width: 0, height: 0 }, { count: count / 3, spread: 1.6 }), k * 140);
}

/* ---------- numbers ---------- */

const fmt = new Intl.NumberFormat("en");
/** Count a number up from 0 (or `from`) when it scrolls into view. */
export function countUp(el, to, { from = 0, duration = 900, suffix = "", decimals = 0 } = {}) {
  const show = (v) => { el.textContent = `${decimals ? v.toFixed(decimals) : fmt.format(Math.round(v))}${suffix}`; };
  if (reduced() || to === from || typeof requestAnimationFrame !== "function") { show(to); return; }
  show(from);
  const run = () => {
    const t0 = performance.now();
    const step = (t) => {
      const k = Math.min(1, (t - t0) / duration);
      const e = 1 - Math.pow(2, -10 * k); // ease-out expo
      show(from + (to - from) * (k === 1 ? 1 : e));
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  if (typeof IntersectionObserver === "function") {
    const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { io.disconnect(); run(); } });
    io.observe(el);
    setTimeout(() => { if (!el.isConnected) io.disconnect(); }, 5000);
  } else run();
}

/* ---------- sound ---------- */

let ctx = null;
function audio() {
  if (!settings().sfx) return null;
  try {
    ctx ||= new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === "suspended") ctx.resume();
    return ctx;
  } catch { return null; }
}
function tone(c, { f = 660, t = 0, d = 0.12, type = "sine", g = 0.07, to = null }) {
  const o = c.createOscillator(), v = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f, c.currentTime + t);
  if (to) o.frequency.exponentialRampToValueAtTime(to, c.currentTime + t + d);
  v.gain.setValueAtTime(0.0001, c.currentTime + t);
  v.gain.exponentialRampToValueAtTime(g, c.currentTime + t + 0.012);
  v.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + t + d);
  o.connect(v).connect(c.destination);
  o.start(c.currentTime + t);
  o.stop(c.currentTime + t + d + 0.02);
}

/** Quiet, short sounds: right / wrong / finished. */
export const sfx = {
  right() { const c = audio(); if (!c) return; tone(c, { f: 784, d: 0.1 }); tone(c, { f: 1175, t: 0.08, d: 0.16 }); },
  wrong() { const c = audio(); if (!c) return; tone(c, { f: 220, to: 150, d: 0.2, type: "triangle", g: 0.08 }); },
  done() { const c = audio(); if (!c) return; [523, 659, 784, 1047].forEach((f, i) => tone(c, { f, t: i * 0.09, d: 0.18, g: 0.06 })); },
};

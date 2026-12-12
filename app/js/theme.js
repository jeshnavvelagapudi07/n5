// Light / dark theme and reduced motion, kept on <html data-theme / data-motion>.
import { settings } from "./store.js";

const dark = typeof matchMedia === "function" ? matchMedia("(prefers-color-scheme: dark)") : null;

export function applyTheme() {
  const s = settings();
  const t = s.theme === "auto" ? (dark?.matches ? "dark" : "light") : s.theme;
  const root = document.documentElement;
  root.dataset.theme = t;
  if (s.motion === "reduce") root.dataset.motion = "reduce"; else delete root.dataset.motion;
}

/** Switch theme with a circular reveal from (x, y) where the browser supports it. */
export function switchTheme(apply, x = innerWidth / 2, y = 0) {
  const root = document.documentElement;
  const calm = root.dataset.motion === "reduce" || matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!document.startViewTransition || calm) { apply(); applyTheme(); return; }
  root.style.setProperty("--vt-x", `${x}px`);
  root.style.setProperty("--vt-y", `${y}px`);
  root.classList.add("theme-vt");
  const vt = document.startViewTransition(() => { apply(); applyTheme(); });
  vt.ready.catch(() => {});
  vt.finished.catch(() => {}).finally(() => root.classList.remove("theme-vt"));
}

dark?.addEventListener?.("change", () => { if (settings().theme === "auto") applyTheme(); });

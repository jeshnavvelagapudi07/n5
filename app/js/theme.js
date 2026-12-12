import { settings } from "./store.js";
export function applyTheme() {
  const t = settings().theme;
  if (t === "auto") document.documentElement.removeAttribute("data-theme");
  else document.documentElement.setAttribute("data-theme", t);
}

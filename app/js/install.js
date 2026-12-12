// "Install the app": the browser's install prompt where it offers one, or how to do it by hand.
let deferred = null;
const listeners = new Set();
if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); deferred = e; listeners.forEach((f) => f()); });
  window.addEventListener("appinstalled", () => { deferred = null; listeners.forEach((f) => f()); });
}

export const installed = () => matchMedia?.("(display-mode: standalone)").matches || navigator.standalone === true;
export const canPrompt = () => !!deferred;
export const onChange = (f) => { listeners.add(f); return () => listeners.delete(f); };

export async function prompt() {
  if (!deferred) return false;
  const e = deferred;
  deferred = null;
  e.prompt();
  const { outcome } = await e.userChoice;
  listeners.forEach((f) => f());
  return outcome === "accepted";
}

/** Manual steps for browsers without an install prompt. */
export function howTo() {
  const ua = navigator.userAgent;
  if (/iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) return "In Safari, tap Share, then “Add to Home Screen”.";
  if (/Safari/.test(ua) && !/Chrome|Chromium|Edg/.test(ua)) return "In Safari on a Mac, choose File → Add to Dock.";
  if (/Firefox/.test(ua)) return "Firefox on Android: menu → Install. On a computer, use Chrome or Edge to install.";
  return "Use your browser's menu: “Install app” or “Add to Home screen”.";
}

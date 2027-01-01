// Hash router: "#/lesson/3/vocab/2" → handler(params). Works on any static host.
const routes = [];
let guard = null;
let current = location.hash;
let render = null;

export function route(pattern, handler) {
  const keys = [];
  const re = new RegExp("^" + pattern.replace(/:(\w+)/g, (_, k) => (keys.push(k), "([^/]+)")) + "/?$");
  routes.push({ re, keys, handler });
}

/** A function returning a message when leaving would lose work, or null. */
export function setGuard(fn) { guard = fn; }

export function go(hash) { location.hash = hash; }

export function start(onRender) {
  render = onRender;
  window.addEventListener("hashchange", () => {
    const msg = guard?.();
    if (msg && !confirm(msg)) {
      history.replaceState(null, "", current); // stay
      return;
    }
    guard = null;
    current = location.hash;
    dispatch();
  });
  // A link to the page you're already on (e.g. "Review lesson 1 words" from that lesson's quiz)
  // gives no hashchange: open the page afresh instead of doing nothing.
  document.addEventListener("click", (e) => {
    const a = e.target.closest?.("a[href^='#/']");
    if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey) return;
    if (a.getAttribute("href") !== location.hash) return;
    e.preventDefault();
    const msg = guard?.();
    if (msg && !confirm(msg)) return;
    guard = null;
    dispatch();
  });
  window.addEventListener("beforeunload", (e) => { if (guard?.()) { e.preventDefault(); e.returnValue = ""; } });
  dispatch();
}

export function dispatch() {
  let path;
  try { path = decodeURIComponent(location.hash.replace(/^#/, "").split("?")[0]) || "/"; }
  catch { path = "/not-found"; } // a broken link like #/%E0: "Page not found", not a crash
  for (const r of routes) {
    const m = r.re.exec(path);
    if (m) return render(r.handler, Object.fromEntries(r.keys.map((k, i) => [k, m[i + 1]])), path);
  }
  render(null, {}, path);
}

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
  window.addEventListener("beforeunload", (e) => { if (guard?.()) { e.preventDefault(); e.returnValue = ""; } });
  dispatch();
}

function dispatch() {
  const path = decodeURIComponent(location.hash.replace(/^#/, "").split("?")[0]) || "/";
  for (const r of routes) {
    const m = r.re.exec(path);
    if (m) return render(r.handler, Object.fromEntries(r.keys.map((k, i) => [k, m[i + 1]])), path);
  }
  render(null, {}, path);
}

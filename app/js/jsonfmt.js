// Saves an edited data file without reformatting it: patch(text, value) changes only the parts of the
// JSON text whose values changed and keeps every other byte (indent, line breaks, spacing) as it was.
// A new array item or object key is written like the item next to it (a duplicated record keeps its
// layout). Used by the admin content editor, so a fixed typo is a one-line change in the repository.

/** The text positions of every value: { a, b, items: [{ key, a, colon, v }] } for objects and arrays. */
export function spans(text) {
  let i = 0;
  const ws = () => { while (i < text.length && /\s/.test(text[i])) i++; };
  const string = () => { i++; while (i < text.length && text[i] !== '"') { if (text[i] === "\\") i++; i++; } i++; };
  function node() {
    ws();
    const a = i, c = text[i];
    if (c === "{" || c === "[") {
      i++;
      const items = [], close = c === "{" ? "}" : "]";
      ws();
      if (text[i] !== close) for (;;) {
        ws();
        const ea = i;
        let key = null, colon = "";
        if (c === "{") { string(); key = JSON.parse(text.slice(ea, i)); const ca = i; ws(); i++; ws(); colon = text.slice(ca, i); }
        items.push({ key, a: ea, colon, v: node() });
        ws();
        if (text[i] !== ",") break;
        i++;
      }
      ws();
      i++;
      return { a, b: i, obj: c === "{", items };
    }
    if (c === '"') string();
    else while (i < text.length && !/[\s,\]}]/.test(text[i])) i++;
    return { a, b: i };
  }
  const root = node();
  return root;
}

const isObj = (v) => v !== null && typeof v === "object";
const same = (x, y) => JSON.stringify(x) === JSON.stringify(y);

/** Compact JSON in the spacing the text around it uses. */
function compact(v, sep, colon) {
  if (!isObj(v)) return JSON.stringify(v);
  if (Array.isArray(v)) return `[${v.map((x) => compact(x, sep, colon)).join(sep)}]`;
  return `{${Object.entries(v).map(([k, x]) => JSON.stringify(k) + colon + compact(x, sep, colon)).join(sep)}}`;
}

/** The new text of `node` (a span of `text` holding the value `o`) once it holds `n`. */
function rewrite(text, node, o, n, sep) {
  const edits = [];
  diff(text, node, o, n, edits, sep);
  let out = text.slice(node.a, node.b);
  for (const e of edits.sort((x, y) => y.a - x.a || y.b - x.b)) out = out.slice(0, e.a - node.a) + e.s + out.slice(e.b - node.a);
  return out;
}

function diff(text, node, o, n, edits, sep) {
  if (same(o, n)) return;
  const kind = (v) => (Array.isArray(v) ? "a" : isObj(v) ? "o" : "s");
  if (kind(o) !== kind(n) || kind(n) === "s") { edits.push({ a: node.a, b: node.b, s: kind(n) === "s" ? JSON.stringify(n) : compact(n, sep, ": ") }); return; }
  const items = node.items;
  if (!items.length) { edits.push({ a: node.a, b: node.b, s: compact(n, sep, ": ") }); return; }
  // Spacing between items, taken from this container (or the default).
  const gap = (j) => (items.length > 1 ? text.slice(items[Math.min(j, items.length - 2)].v.b, items[Math.min(j, items.length - 2) + 1].a) : sep.replace(" ", "") + (text.slice(node.a, items[0].a).match(/\n[ \t]*$/)?.[0] ?? " "));
  // An item written like item j: a duplicated record keeps that record's line breaks and indent.
  const like = (j, v) => (isObj(v) && kind(v) === kind(o[j] ?? (Array.isArray(o) ? o[0] : Object.values(o)[0]))) ? rewrite(text, items[j].v, Array.isArray(o) ? o[j] : o[items[j].key], v, sep) : JSON.stringify(v);
  const remove = (k, m) => { // items k..m-1, as one run
    if (m < items.length) edits.push({ a: items[k].a, b: items[m].a, s: "" });
    else if (k > 0) edits.push({ a: items[k - 1].v.b, b: items[m - 1].v.b, s: "" });
    else edits.push({ a: node.a, b: node.b, s: Array.isArray(o) ? "[]" : "{}" });
  };
  if (Array.isArray(o)) {
    // Line up the items that didn't change (longest common subsequence), then edit, remove or add the rest.
    const A = o.map((x) => JSON.stringify(x)), B = n.map((x) => JSON.stringify(x));
    const anchors = A.length * B.length <= 4e6 ? lcs(A, B) : [];
    let i0 = 0, j0 = 0;
    for (const [ia, jb] of [...anchors, [o.length, n.length]]) {
      const mo = ia - i0, mn = jb - j0, common = Math.min(mo, mn);
      for (let k = 0; k < common; k++) diff(text, items[i0 + k].v, o[i0 + k], n[j0 + k], edits, sep);
      if (mo > mn) remove(i0 + common, i0 + mo);
      if (mn > mo) {
        if (!o.length) return void edits.push({ a: node.a, b: node.b, s: compact(n, sep, ": ") });
        const j = i0 + common - 1; // insert after old item j (or before item 0)
        const parts = n.slice(j0 + common, jb).map((v) => like(Math.max(j, 0), v));
        if (j >= 0) edits.push({ a: items[j].v.b, b: items[j].v.b, s: parts.map((x) => gap(j) + x).join("") });
        else edits.push({ a: items[0].a, b: items[0].a, s: parts.map((x) => x + gap(0)).join("") });
      }
      i0 = ia + 1; j0 = jb + 1;
    }
    return;
  }
  const keys = items.map((e) => e.key);
  let run = null;
  const flush = () => { if (run) remove(run[0], run[1]); run = null; };
  items.forEach((e, k) => {
    if (!(e.key in n)) { run = run ? [run[0], k + 1] : [k, k + 1]; return; }
    flush();
    diff(text, e.v, o[e.key], n[e.key], edits, sep);
  });
  flush();
  const added = Object.keys(n).filter((k) => !keys.includes(k));
  if (added.length) {
    const last = items.length - 1;
    const colon = items[last].colon || ": ";
    edits.push({ a: items[last].v.b, b: items[last].v.b, s: added.map((k) => gap(last) + JSON.stringify(k) + colon + (isObj(n[k]) ? compact(n[k], sep, ": ") : JSON.stringify(n[k]))).join("") });
  }
}

/** Index pairs [i, j] of a longest common subsequence of two string lists. */
function lcs(A, B) {
  const m = A.length, n = B.length, L = Array.from({ length: m + 1 }, () => new Uint16Array(n + 1));
  for (let i = m - 1; i >= 0; i--) for (let j = n - 1; j >= 0; j--) L[i][j] = A[i] === B[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const out = [];
  for (let i = 0, j = 0; i < m && j < n;) {
    if (A[i] === B[j]) { out.push([i, j]); i++; j++; } else if (L[i + 1][j] >= L[i][j + 1]) i++; else j++;
  }
  return out;
}

/** `text` (JSON) changed to hold `value`, keeping its layout. */
export function patch(text, value) {
  const root = spans(text);
  const old = JSON.parse(text);
  const sep = /\[[^\n[\]{}]*",\S/.test(text) && !/", "/.test(text) ? "," : ", ";
  return text.slice(0, root.a) + rewrite(text, root, old, value, sep) + text.slice(root.b);
}

// Build data/strokes.json (stroke-order paths) from KanjiVG for the N5 kanji and all course kana.
// KanjiVG © Ulrich Apel, CC BY-SA 3.0 — https://kanjivg.tagaini.net
// Run: node tools/make-strokes.mjs
import { readFileSync, writeFileSync } from "node:fs";

const ROOT = new URL("..", import.meta.url);
const kanji = JSON.parse(readFileSync(new URL("data/n5/kanji.json", ROOT), "utf8"));
const { SCRIPTS } = await import(new URL("app/js/kanacourse.js", ROOT));
const chars = new Set(kanji.map((k) => k.char));
for (const s of ["h", "k"]) for (const u of SCRIPTS[s].units) for (const c of u.chars) for (const ch of c) chars.add(ch);

const out = {};
const missing = [];
for (const ch of chars) {
  const hex = ch.codePointAt(0).toString(16).padStart(5, "0");
  const res = await fetch(`https://raw.githubusercontent.com/KanjiVG/kanjivg/master/kanji/${hex}.svg`);
  if (!res.ok) { missing.push(ch); continue; }
  const svg = await res.text();
  // Strokes are the <path id="kvg:0xxxx-sN" d="…"> elements, in stroke order.
  const paths = [...svg.matchAll(/<path[^>]*id="kvg:[0-9a-f]+-s(\d+)"[^>]*\sd="([^"]+)"/g)]
    .map((m) => [Number(m[1]), m[2].replace(/\s+/g, " ").trim()]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
  // Stroke-number positions: <text transform="matrix(1 0 0 1 X Y)">N</text>
  const nums = [...svg.matchAll(/<text transform="matrix\(1 0 0 1 ([\d.]+) ([\d.]+)\)">(\d+)<\/text>/g)]
    .sort((a, b) => a[3] - b[3]).map((m) => [Math.round(m[1] * 10) / 10, Math.round(m[2] * 10) / 10]);
  out[ch] = nums.length === paths.length ? { p: paths, n: nums } : { p: paths };
}
const file = { source: "KanjiVG (https://kanjivg.tagaini.net), © Ulrich Apel, CC BY-SA 3.0. Paths only, in a 109×109 box.", strokes: out };
writeFileSync(new URL("data/strokes.json", ROOT), JSON.stringify(file));
console.log(`${Object.keys(out).length} characters${missing.length ? `, missing: ${missing.join("")}` : ""}`);

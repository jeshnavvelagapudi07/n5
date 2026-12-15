// Exercise the real matcher with all course examples, including kana-only mode.
// Load the highest level first so a warmed index can't hide a boundary error.
import { readFile } from "node:fs/promises";
import assert from "node:assert/strict";
import * as D from "../app/js/data.js";
import { wordsIn } from "../app/js/lookup.js";

globalThis.fetch = async url => new Response(await readFile(url));
const vocab = await D.vocabRange(1, D.LAST_LESSON);
const kanji = await D.kanjiAll();
const grammar = await D.grammarRange(1, D.LAST_LESSON);
await wordsIn("", "n3");
let checked = 0;
for (const [level, { first, last }] of Object.entries(D.LEVELS)) {
  const allowed = new Map(vocab.filter(w => w.lesson <= last).map(w => [w.id, w.lesson]));
  const inputs = [...vocab.map(w => w.kanji || w.kana), ...kanji.map(k => k.char)];
  for (const g of grammar) {
    const lesson = Number(g.id.split("-l")[1].split("-")[0]);
    if (lesson >= first && lesson <= last) {
      for (const e of g.examples) inputs.push(e.ja, e.kana);
    }
  }
  for (const line of inputs) {
    const parts = await wordsIn(line, level);
    assert.equal(parts.map(p => p.text).join(""), line);
    for (const { word } of parts) if (word) {
      assert.equal(allowed.get(word.id), word.lesson, level + " out-of-level lookup " + word.id);
      checked++;
    }
  }
}
console.log("Lookup checked", checked, "matches across", vocab.length, "words and", grammar.length, "grammar points");

import { noteAnswer } from "./store.js";
import { hash } from "./util.js";
export const string = { type: "STRING" };
export const integer = { type: "INTEGER" };
export const array = items => ({ type: "ARRAY", items });
export const object = (properties, optional = []) => ({
  type: "OBJECT", properties, required: Object.keys(properties).filter(k => !optional.includes(k)),
});

export function keepCorrection(original, better, why, ref) {
  if (!original || !better || original === better) return;
  const id = "fix-" + hash(original + "|" + better);
  const answer = hash(id) % 2;
  const choices = [original, original];
  choices[answer] = better;
  noteAnswer({ id, label: "Choose the corrected sentence.", prompt: "Which version is better?",
    section: "grammar", type: "grammar", choices, answer, why, ref }, false);
}

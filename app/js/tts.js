// Japanese text-to-speech via the browser's Web Speech API.
import { settings } from "./store.js";

const synth = typeof window !== "undefined" ? window.speechSynthesis : null;
let voices = [];
function refresh() {
  if (!synth) return;
  voices = synth.getVoices().filter((v) => /^ja(-|_|$)/i.test(v.lang));
}
if (synth) { refresh(); synth.addEventListener?.("voiceschanged", refresh); }

export const available = () => !!synth && voices.length > 0;
/** Voices can load late; resolves once known (or after a short wait). */
export function ready(ms = 1500) {
  return new Promise((res) => {
    if (!synth || voices.length) return res(available());
    const t = setTimeout(() => res(available()), ms);
    synth.addEventListener?.("voiceschanged", () => { clearTimeout(t); res(available()); }, { once: true });
  });
}

let token = 0;
export function stop() {
  token++;
  synth?.cancel();
}

function utter(text, { pitch = 1, voice, rate = null } = {}) {
  return new Promise((res) => {
    // Spaces between words help learners read but make voices pause (話して います): drop them when speaking.
    const u = new SpeechSynthesisUtterance(String(text).replace(/(?<=[^\x00-\x7f])[ 　]+|[ 　]+(?=[^\x00-\x7f])/g, ""));
    u.lang = "ja-JP";
    u.rate = rate ?? settings().rate;
    u.pitch = pitch;
    if (voice) u.voice = voice;
    u.onend = u.onerror = () => res();
    synth.speak(u);
  });
}

/** Speak one string. */
export function say(text) {
  if (!synth) return Promise.resolve();
  stop();
  return utter(text, { voice: voices[0] });
}

/** Speak one string at 70% of the chosen speed (shadowing practice). */
export function saySlow(text) {
  if (!synth) return Promise.resolve();
  stop();
  return utter(text, { voice: voices[0], rate: Math.max(0.5, settings().rate * 0.7) });
}

/** Speak as a character: "F" (a woman's voice if there is one, a little higher), "M", or the default voice. */
export function sayAs(text, speaker = "F") {
  if (!synth) return Promise.resolve();
  stop();
  const female = voices.find((v) => /female|kyoko|haruka|nanami|ayumi|o-ren|sayaka/i.test(v.name));
  const male = voices.find((v) => /male|otoya|keita|ichiro|daichi/i.test(v.name) && !/female/i.test(v.name));
  return speaker === "F" ? utter(text, { voice: female || voices[0], pitch: female ? 1 : 1.15 })
    : speaker === "M" ? utter(text, { voice: male || voices[0], pitch: male ? 1 : 0.9 }) : utter(text, { voice: voices[0] });
}

/** Speak a sequence of {speaker, text} (or {pause: ms} for silence); men lower, women higher, narrator neutral. */
export async function play(lines, onLine) {
  if (!synth) return;
  stop();
  const my = token;
  const male = voices.find((v) => /male|otoya|keita|ichiro|daichi/i.test(v.name) && !/female/i.test(v.name));
  const female = voices.find((v) => /female|kyoko|haruka|nanami|ayumi|o-ren|sayaka/i.test(v.name));
  for (let i = 0; i < lines.length; i++) {
    if (my !== token) return;
    const { speaker, text, pause } = lines[i];
    onLine?.(i);
    if (pause) { await new Promise((r) => setTimeout(r, pause)); continue; }
    const voice = speaker === "M" ? male || voices[0] : speaker === "F" ? female || voices[0] : voices[0];
    const pitch = voice === voices[0] && speaker !== "N" ? (speaker === "M" ? 0.8 : 1.2) : 1;
    await utter(text, { voice, pitch });
    await new Promise((r) => setTimeout(r, 350));
  }
  if (my === token) onLine?.(-1);
}

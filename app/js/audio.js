// Recorded listening audio (audio/listening/*.mp3, made by tools/make-audio.py).
// Files are fetched whole (so the service worker can keep them for offline use) and played from memory.

const BASE = "audio/listening/";
const blobs = new Map();
let el = null, token = 0;

/** Fetch a file once; resolves to an object URL. */
export function load(name) {
  if (!blobs.has(name)) {
    blobs.set(name, fetch(`${BASE}${name}.mp3`).then((r) => {
      if (!r.ok) throw new Error(`audio ${name}: ${r.status}`);
      return r.blob();
    }).then((b) => URL.createObjectURL(b)).catch((e) => { blobs.delete(name); throw e; }));
  }
  return blobs.get(name);
}

/** Fetch every file first, so a long recording never stalls on the network. onProgress(done, total). Resolves to the number that failed. */
export async function preload(names, onProgress) {
  const list = [...new Set(names)];
  let done = 0;
  onProgress?.(0, list.length);
  let failed = 0;
  await Promise.all(list.map((n) => load(n).catch(() => { failed++; }).finally(() => onProgress?.(++done, list.length))));
  return failed; // how many files couldn't be downloaded
}

export function stop() {
  token++;
  if (el) { el.pause(); el.removeAttribute("src"); el.load(); }
}

function playUrl(src, my) {
  return new Promise((res, rej) => {
    el ||= new Audio();
    el.src = src;
    el.onended = () => res();
    el.onerror = () => res(); // a broken file shouldn't stop the recording
    const p = el.play();
    if (p) p.catch((e) => { if (my === token) rej(e); else res(); });
  });
}

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

/**
 * Play steps in order: { file: "n5-mock1-l1" } or { pause: ms }. onStep(i) before each, onStep(-1) at the end.
 * Rejects with NotAllowedError if the browser blocks playback before it starts (no user gesture yet).
 */
export async function playlist(steps, onStep) {
  stop();
  const my = token;
  steps.filter((s) => s.file).slice(0, 6).forEach((s) => load(s.file).catch(() => {}));
  for (let i = 0; i < steps.length; i++) {
    if (my !== token) return;
    // keep a few files ahead loading
    const ahead = steps.slice(i + 1).find((s, k) => s.file && k < 8);
    if (ahead) load(ahead.file).catch(() => {});
    onStep?.(i);
    const s = steps[i];
    if (s.pause) { await wait(s.pause); continue; }
    let src;
    try { src = await load(s.file); } catch { continue; }
    if (my !== token) return;
    await playUrl(src, my);
  }
  if (my === token) onStep?.(-1);
}

/** Play one file (for practice questions; can be replayed). */
export function playOne(name, onDone) {
  return playlist([{ file: name }], (k) => { if (k < 0) onDone?.(); });
}

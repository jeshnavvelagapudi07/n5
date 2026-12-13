// Speaking to Sora: Japanese speech recognition through the browser (Web Speech API).
// Chrome, Edge and Safari support it; Firefox doesn't, so the mic button only shows where it works.
// The browser sends the audio to its own speech service (e.g. Google for Chrome); nothing is stored by the site.

const Rec = typeof window !== "undefined" ? window.SpeechRecognition || window.webkitSpeechRecognition : null;

export const supported = () => !!Rec || !!globalThis.__N5_LISTEN__;

let current = null;

/**
 * Listen for one Japanese sentence.
 * @param {(partial: string) => void} [onPartial] live text while speaking
 * @returns {Promise<string>} what was heard ("" when nothing)
 */
export function listen(onPartial) {
  if (globalThis.__N5_LISTEN__) return Promise.resolve(globalThis.__N5_LISTEN__());
  if (!Rec) return Promise.reject(new Error("Speech recognition isn't available in this browser. Try Chrome or Edge."));
  stop();
  return new Promise((resolve, reject) => {
    const r = new Rec();
    current = r;
    r.lang = "ja-JP";
    r.interimResults = true;
    r.maxAlternatives = 1;
    r.continuous = false;
    let text = "";
    r.onresult = (e) => {
      text = Array.from(e.results).map((x) => x[0].transcript).join("");
      onPartial?.(text);
    };
    r.onerror = (e) => {
      current = null;
      if (e.error === "no-speech" || e.error === "aborted") return resolve("");
      reject(new Error(e.error === "not-allowed" || e.error === "service-not-allowed"
        ? "The microphone is blocked. Allow it for this site in your browser's settings."
        : "Couldn't hear that. Check your microphone and try again."));
    };
    r.onend = () => { current = null; resolve(text.trim()); };
    try { r.start(); } catch (err) { current = null; reject(err); }
  });
}

/** Stop listening now (the text heard so far is kept). */
export function stop() { try { current?.stop(); } catch {} current = null; }
export const listening = () => !!current;

import { h, page, btn, bar, crumbs, jp, notFound } from "../ui.js";
import * as voice from "../voice.js";
import * as D from "../data.js";
import { compare } from "../pronunciation.js";

function report({ scores, overall, ref, mine, weak, parts }) {
  const canvas = h("canvas", { width: 700, height: 210, style: "width:100%;background:#fff;border-radius:12px",
    role: "img", "aria-label": "Aligned pitch in semitones relative to each speaker’s middle pitch. Solid blue reference and dashed red recording." });
  const g = canvas.getContext("2d");
  g.strokeStyle = "#bbb"; g.beginPath(); g.moveTo(0,105); g.lineTo(700,105); g.stroke();
  for (const [line, color] of [[ref,"#b93a1c"],[mine,"#ad2b38"]]) {
    g.beginPath(); g.strokeStyle = color; g.lineWidth = 4;
    if (line === mine) g.setLineDash([10,5]);
    let start = true;
    line.forEach((v,i) => {
      if (v === null) { start = true; return; }
      g[start ? "moveTo" : "lineTo"](i*699/(line.length-1), 105-Math.max(-12,Math.min(12,v))*8);
      start = false;
    });
    g.stroke();
  }
  return h("section", { class: "card pitch-result" }, h("h2", {}, "Overall · " + overall + "%"),
    h("p", {}, "Nice practice! Try the highlighted part slowly, then repeat the whole line."),
    h("p", { lang: "ja", class: "ja" }, parts.map((w,i) => i === weak ? h("mark", {}, w) : w)),
    Object.entries(scores).map(([name,n]) => h("div", {}, h("strong", {}, name + " · " + n + "%"), bar(n,name))),
    scores.Words == null ? h("p", {}, "No transcript available. Only pitch and rhythm were scored.") : null,
    h("h3", {}, "Pitch · rising and falling"), canvas,
    h("p", { class: "sub" }, "Solid blue is the reference. Dashed red is you. Silent or unvoiced sounds leave gaps. Scores and word positions are estimates."));
}

export async function score({ n }) {
  const line = (await D.json("shadow.json", "."))[n];
  if (!line) throw notFound("No recording for this lesson.");
  const url = "audio/shadow/" + n + ".mp3";
  const player = h("audio", { controls: true, src: url, "aria-label": "Reference pronunciation", style: "max-width:100%" });
  const status = h("p", { role: "status" }), output = h("div");
  const record = btn("Record", start, "primary", "mic");
  const stop = btn("Stop recording", () => finish(), "ghost");
  stop.hidden = true;
  let recorder, stream, context, timer, transcript;
  const fake = globalThis.__N5_TEST__ && globalThis.__N5_RECORDING__;
  const supported = fake || (navigator.mediaDevices?.getUserMedia && globalThis.MediaRecorder && globalThis.AudioContext);
  function finish() {
    if (recorder?.state === "recording") recorder.stop();
    stream?.getTracks().forEach(t => t.stop());
    voice.stop(); clearTimeout(timer);
    stop.hidden = true;
    window.removeEventListener("hashchange", finish);
  }
  async function start() {
    player.pause(); record.disabled = true; output.replaceChildren();
    status.textContent = "Preparing microphone…";
    try {
      let reference, sample, heard;
      if (fake) {
        ({ reference, sample, heard } = await fake(line));
      } else {
        context = new AudioContext();
        await context.resume();
        stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        if (!record.isConnected) return;
        window.addEventListener("hashchange", finish, { once: true });
        recorder = new MediaRecorder(stream);
        const chunks = [];
        const recorded = new Promise((resolve,reject) => {
          recorder.ondataavailable = e => chunks.push(e.data);
          recorder.onstop = () => resolve(new Blob(chunks, { type: recorder.mimeType }));
          recorder.onerror = () => reject(new Error("Recording failed. Try again."));
        });
        recorder.start();
        transcript = voice.supported() ? voice.listen().catch(() => "") : Promise.resolve("");
        stop.hidden = false; stop.focus();
        status.textContent = "Listening… Press Stop when finished. Maximum 12 seconds.";
        timer = setTimeout(finish,12000);
        const blob = await recorded;
        finish();
        if (!record.isConnected) return;
        status.textContent = "Comparing recordings…";
        const response = await fetch(url);
        if (!response.ok) throw new Error("Could not load reference audio.");
        [reference,sample,heard] = await Promise.all([context.decodeAudioData(await response.arrayBuffer()),
          context.decodeAudioData(await blob.arrayBuffer()), Promise.race([transcript,new Promise(resolve => setTimeout(() => resolve(""),2000))])]);
      }
      output.append(report(compare(reference,sample,line,heard)));
      status.textContent = "Score ready.";
    } catch (err) { status.textContent = err.name === "NotAllowedError" ? "Allow microphone access to record." : err.message; }
    finally { finish(); context?.close(); record.disabled = false; }
  }
  return page("Pronunciation score", crumbs(["#/lesson/" + n, "Lesson " + n], "Pronunciation"),
    h("div", { class: "card" }, jp(line.ja,line.kana), player,
      h("p", {}, "Listen, then record the same sentence. Audio analysis runs here without saving a recording. Your browser may send speech to its recognition service for the words score."),
      supported ? h("div", { class: "row" }, record, stop) : h("p", {}, "Microphone recording is unavailable in this browser."), status), output);
}

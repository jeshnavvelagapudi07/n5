"""Step 2 of the fast free Gemini build: cut each batch recording into one mp3 per item.

A Gemini model gives the time each sentence starts; a cut goes at the pause before the
sentence that best matches the next item's first line near where it should be.

  python3 -I tools/gemini-split.py OUT
"""
import sys, base64, json, importlib.util, os, glob, wave, array, difflib, re
spec = importlib.util.spec_from_file_location("g", os.path.join(os.path.dirname(os.path.abspath(__file__)), "make-audio-gemini.py")); g = importlib.util.module_from_spec(spec); spec.loader.exec_module(g)
import subprocess
SR = 24000
OUT = sys.argv[1]
def save(pcm, path):
    tmp = path[:-4] + ".wav"
    with wave.open(tmp, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-f", "lavfi", "-t", "0.3", "-i", f"anullsrc=r={SR}:cl=mono", "-i", tmp,
                    "-f", "lavfi", "-t", "0.4", "-i", f"anullsrc=r={SR}:cl=mono", "-filter_complex", "[0][1][2]concat=n=3:v=0:a=1,loudnorm=I=-17:TP=-1.5[a]",
                    "-map", "[a]", "-ar", str(SR), "-ac", "1", "-c:a", "libmp3lame", "-b:a", "64k", path], check=True)
def stamps(path):
    d = g.post("gemini-3.5-flash-lite", {"contents": [{"parts": [
        {"inlineData": {"mimeType": "audio/wav", "data": base64.b64encode(open(path, "rb").read()).decode()}},
        {"text": "Transcribe this Japanese audio sentence by sentence. Output JSON: a list of objects {\"start\": seconds with two decimals, \"end\": seconds, \"text\": the sentence in Japanese}."}]}],
        "generationConfig": {"temperature": 0, "responseMimeType": "application/json"}})
    return json.loads(d["candidates"][0]["content"]["parts"][0]["text"])
norm = lambda s: re.sub(r"[\s、。？?！!「」・,.]", "", s)
sim = lambda a, b: difflib.SequenceMatcher(None, norm(a), norm(b)).ratio()
for jp in sorted(glob.glob(f"{OUT}/batch-*.json")):
    meta = json.load(open(jp)); items = meta["items"]
    if all(os.path.exists(f"{OUT}/{n}.mp3") for n, _ in items): continue
    wp = jp[:-5] + ".wav"
    w = wave.open(wp); pcm = array.array("h", w.readframes(10**9)); n = len(pcm)
    fr = SR // 50
    rms = [(sum(x*x for x in pcm[i:i+fr:4]) / max(1, len(pcm[i:i+fr:4]))) ** .5 for i in range(0, n, fr)]
    peak = max(rms); sil = [r < peak * 0.02 for r in rms]
    def snap(t):  # middle of the longest silence within 1.2 s of t (frames)
        c = int(t * 50); best = None
        for i in range(max(1, c - 60), min(len(sil) - 1, c + 60)):
            if sil[i] and not sil[i - 1]:
                j = i
                while j < len(sil) and sil[j]: j += 1
                sc = (j - i) - abs((i + j) / 2 - c) * 0.3
                if best is None or sc > best[0]: best = (sc, (i + j) // 2)
        return best[1] if best else c
    if len(items) == 1:
        cuts = []
    elif all(len(ps) == 1 and ps[0][0] == "Narrator" and len(ps[0][1]) < 12 for _, ps in items):  # one voice, short lines: cut at the longest pauses
        runs, i = [], 0
        while i < len(sil):
            if sil[i]:
                j = i
                while j < len(sil) and sil[j]: j += 1
                if i > 0 and j < len(sil): runs.append((j - i, (i + j) // 2))
                i = j
            else: i += 1
        cuts = sorted(m for _, m in sorted(runs, reverse=True)[:len(items) - 1])
    else:
        ents = stamps(wp)
        cuts, k, prev = [], 0, 0
        for idx in range(1, len(items)):
            first = items[idx][1][0][1]
            # expected share of time by text length
            lens = [sum(len(x) + 6 for _, x in ps) for _, ps in items]
            exp = n / SR * sum(lens[:idx]) / sum(lens)
            cand = [(-9, exp)] + [(max(sim(e["text"], first), sim(e["text"], first[:len(norm(e["text"]))])) - abs(e["start"] - exp) / 4, e["start"]) for e in ents if e["start"] > prev + 1]
            sc, st = max(cand)
            cuts.append(snap(st - 0.15)); prev = st
            print(f"  {items[idx][0]} starts ~{st:.2f}s (expected {exp:.1f}, score {sc:.2f})")
    bounds = [0] + cuts + [len(sil)]
    for (name, _), a, b in zip(items, bounds, bounds[1:]):
        while a < b and sil[a]: a += 1
        while b > a and sil[b - 1]: b -= 1
        save(pcm[max(0, (a - 2) * fr):min(n, (b + 2) * fr)], f"{OUT}/{name}.mp3")
    print(os.path.basename(jp), meta["model"], "split into", len(items), flush=True)

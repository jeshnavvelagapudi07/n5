"""Step 1 of the fast free Gemini build (step 2: gemini-split.py).

Several listening items go in one request, and the batches are spread over every Gemini TTS
model the key can use, since each has its own free daily quota (about 10 requests). Each
batch's whole recording is saved as OUT/batch-<first id>.wav with its item list; run again
the next day to make what is left.

  python3 -I tools/gemini-batch.py OUT [ids...]     (PER=4 items per request, MODELS=a,b,c)

Old one-line summary: Fast free Gemini build: several clips per request, spread over the TTS models' separate free quotas, split at silences."""
import base64, json, os, sys, threading, queue, time, wave, io, array, subprocess, glob, re
import importlib.util
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
spec = importlib.util.spec_from_file_location("g", os.path.join(os.path.dirname(os.path.abspath(__file__)), "make-audio-gemini.py")); g = importlib.util.module_from_spec(spec); spec.loader.exec_module(g)
OUT = sys.argv[1]; os.makedirs(OUT, exist_ok=True)
PER = int(os.environ.get("PER", "3"))
MODELS = os.environ.get("MODELS", "gemini-3.8-flash-tts,gemini-3.8-flash-lite-tts,gemini-3.1-flash-tts-preview,gemini-2.5-flash-preview-tts").split(",")
SR = 24000

def req(model, parts):
    speakers = sorted({p[0] for p in parts})
    if len(speakers) == 1:
        speech = {"voiceConfig": {"prebuiltVoiceConfig": {"voiceName": g.VOICE[speakers[0]]}}}
        contents = [{"text": "\n".join(p[1] for p in parts)}]
    else:
        speech = {"multiSpeakerVoiceConfig": {"speakerVoiceConfigs": [{"speaker": s, "voiceConfig": {"prebuiltVoiceConfig": {"voiceName": g.VOICE[s]}}} for s in speakers]}}
        if model.startswith("gemini-3.8"):
            contents = [{"text": x, "speechMetadata": {"speaker": w}} for w, x in parts]
        else:  # older TTS models take the conversation as one "Speaker: line" transcript
            contents = [{"text": "\n".join(f"{w}: {x}" for w, x in parts)}]
    d = g.post(model, {"contents": [{"parts": contents}], "generationConfig": {"responseModalities": ["AUDIO"], "speechConfig": speech}})
    p = d["candidates"][0]["content"]["parts"][0]["inlineData"]
    raw = base64.b64decode(p["data"])
    if raw[:4] == b"RIFF":
        raw = wave.open(io.BytesIO(raw)).readframes(10**9)
    return array.array("h", raw)

kana = json.load(open(ROOT + "/data/n5/kana.json", encoding="utf-8"))["tests"]
items = []
for f in sorted(glob.glob(ROOT + "/data/n5/listening/*.json")):
    for it in json.load(open(f, encoding="utf-8"))["items"]:
        items.append((it["id"], g.item_parts(it, (kana.get(it["id"]) or {}).get("choices"))[0]))
only = set(sys.argv[2:])
done = {x[0] for p in glob.glob(f'{OUT}/batch-*.json') for x in json.load(open(p))['items']}
batches = []
todo = [x for x in items if (not only or x[0] in only) and not os.path.exists(f"{OUT}/{x[0]}.mp3") or x[0] in done]
for k in range(0, len(todo), PER):
    batches.append(todo[k:k+PER])
if not only:
    ban = [(f"ban-{n}", [("Narrator", f"{n}ばん。")]) for n in range(1, 31)]
    ban = [b for b in ban if not os.path.exists(f"{OUT}/{b[0]}.mp3") or b[0] in done]
    for k in range(0, len(ban), 10): batches.append(ban[k:k+10])
    mon = [(f"mondai-{kind}", [("Narrator", f"もんだい{no}。{g.t(text)}")]) for kind, (no, text) in g.MONDAI.items()]
    batches.append([m for m in mon if not os.path.exists(f"{OUT}/{m[0]}.mp3") or m[0] in done])
batches = [b for b in batches if b]
q = queue.Queue()
for b in batches: q.put(b)
lock = threading.Lock(); failed = []

def run(model):
    while True:
        try: b = q.get_nowait()
        except queue.Empty: return
        parts = [p for _, ps in b for p in ps]
        try:
            pcm = req(model, parts)
        except SystemExit as e:
            q.put(b); print(f"{model}: daily limit, stopping", flush=True); return
        except Exception as e:
            print(f"{model}: error {e}", flush=True); failed.append([x[0] for x in b]); continue
        tag = b[0][0]
        with wave.open(f"{OUT}/batch-{tag}.wav", "wb") as w:
            w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())
        json.dump({"model": model, "items": b}, open(f"{OUT}/batch-{tag}.json", "w"), ensure_ascii=False)
        print(f"{model}: {[x[0] for x in b]} {len(pcm)/SR:.1f}s", flush=True)

ts = [threading.Thread(target=run, args=(m,)) for m in MODELS]
[t.start() for t in ts]; [t.join() for t in ts]
print("left in queue:", q.qsize(), "failed:", failed)

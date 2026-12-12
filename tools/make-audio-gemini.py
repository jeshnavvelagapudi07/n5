"""Make the listening audio (audio/listening/*.mp3) with Gemini TTS, from the scripts in data/n5/listening.

One request per listening item: the narrator, the woman and the man are three speakers in one
conversation, so the dialogue flows naturally. Each clip is then checked: a Gemini model
transcribes it into hiragana, and if that doesn't match the stored kana the clip is made again
(up to 3 times), then from the kana text instead.

The API key is not in this file: requests go through the environment's network secret for
generativelanguage.googleapis.com (header x-goog-api-key). The free tier allows a few requests a
minute; the script waits and retries when it hits the limit.

Run:
  python3 -I tools/make-audio-gemini.py                 # every file
  python3 -I tools/make-audio-gemini.py n5-cp1-l1 ...   # only these
  python3 -I tools/make-audio-gemini.py --limit 10 --out /tmp/x   # a trial
Needs curl and ffmpeg with libmp3lame.
"""
import base64, glob, json, os, re, subprocess, sys, tempfile, time

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
API = "https://generativelanguage.googleapis.com/v1beta/models/"
TTS = "gemini-3.8-flash-tts"
CHECK = "gemini-2.5-flash"
VOICE = {"Narrator": "Kore", "Woman": "Aoede", "Man": "Charon"}
WHO = {"N": "Narrator", "F": "Woman", "M": "Man"}
SR = 24000
log = []

def post(model, body):
    """POST with retries for the free-tier rate limit and passing server errors."""
    with tempfile.NamedTemporaryFile("w", suffix=".json", delete=False, encoding="utf-8") as f:
        json.dump(body, f, ensure_ascii=False)
        path = f.name
    try:
        for attempt in range(40):
            out = subprocess.run(["curl", "-s", "--max-time", "120", "-X", "POST", "-H", "Content-Type: application/json", "--data-binary", f"@{path}",
                                  f"{API}{model}:generateContent"], capture_output=True, text=True).stdout
            try:
                d = json.loads(out)
            except json.JSONDecodeError:
                d = {"error": {"code": 0, "message": out[:200]}}
            err = d.get("error")
            if not err:
                return d
            code, msg = err.get("code"), err.get("message", "")
            quota = ""
            quota = " ".join(v.get("quotaId", "") for x in err.get("details", []) for v in x.get("violations", []))
            if code == 429 and "PerDay" in quota:
                sys.exit(f"Daily free-tier limit reached for {model}. Run again tomorrow; finished files are kept.\n{msg[:300]}")
            if code in (429, 500, 503, 0):
                print(f"  {model}: {code} {quota or msg[:120]!r} — retrying", flush=True)
                time.sleep(21 if code == 429 else 5)
                continue
            raise RuntimeError(f"{model}: {code} {msg[:300]}")
        raise RuntimeError(f"{model}: gave up after retries")
    finally:
        os.remove(path)

t = lambda s: re.sub(r"[ 　]+", "", s or "")

def tts(parts):
    """parts: [(speaker, text)] → WAV bytes."""
    speakers = sorted({p[0] for p in parts})
    speech = ({"voiceConfig": {"prebuiltVoiceConfig": {"voiceName": VOICE[speakers[0]]}}} if len(speakers) == 1 else
              {"multiSpeakerVoiceConfig": {"speakerVoiceConfigs": [{"speaker": s, "voiceConfig": {"prebuiltVoiceConfig": {"voiceName": VOICE[s]}}} for s in speakers]}})
    contents = ([{"text": parts[0][1]}] if len(speakers) == 1 else [{"text": text, "speechMetadata": {"speaker": who}} for who, text in parts])
    if len(speakers) == 1 and len(parts) > 1:
        contents = [{"text": "\n".join(p[1] for p in parts)}]
    d = post(TTS, {"contents": [{"parts": contents}], "generationConfig": {"responseModalities": ["AUDIO"], "speechConfig": speech}})
    return base64.b64decode(d["candidates"][0]["content"]["parts"][0]["inlineData"]["data"])

def kata(s):
    return "".join(chr(ord(c) + 0x60) if "ぁ" <= c <= "ゖ" else c for c in s)

def loose(s):
    s = re.sub(r"[^゠-ヿ0-9]", "", kata(s))
    s = s.replace("ヲ", "オ").replace("ヅ", "ズ").replace("ヂ", "ジ").replace("ハ", "ワ").replace("ヘ", "エ").replace("ー", "")
    s = re.sub(r"(?<=[オコソトノホモヨロゴゾドボポョ])[ウオ]", "", s)
    s = re.sub(r"(?<=[エケセテネヘメレゲゼデベペ])[イエ]", "", s)
    s = re.sub(r"(?<=[アカサタナハマヤラワガザダバパャ])ア", "", s)
    return s.replace("ワ", "").replace("エ", "").replace("ウ", "").replace("イ", "")

def heard(wav):
    """What a listener hears, in hiragana (numbers as digits)."""
    d = post(CHECK, {"contents": [{"parts": [
        {"inlineData": {"mimeType": "audio/wav", "data": base64.b64encode(wav).decode()}},
        {"text": "Transcribe this Japanese audio exactly as spoken, in hiragana and katakana only (no kanji). Write numbers as digits. Output only the transcription."}]}],
        "generationConfig": {"temperature": 0}})
    return d["candidates"][0]["content"]["parts"][0]["text"]

def matches(got, kana_lines):
    want = loose("".join(kana_lines))
    pattern = ".*?".join(re.escape(x) for x in re.split(r"\d+", want))
    return re.fullmatch(pattern, re.sub(r"\d+", "", loose(got))) is not None if re.search(r"\d", want) else loose(got) == want

def make(parts_ja, parts_kana, path):
    """Make one clip; check what it says; fall back to the kana text if the kanji keep being misread."""
    for attempt, parts in enumerate([parts_ja, parts_ja, parts_kana, parts_kana]):
        wav = tts(parts)
        if not all(k for _, k in parts_kana):
            break
        got = heard(wav)
        if matches(got, [k for _, k in parts_kana]):
            break
        log.append(f"{os.path.basename(path)} try {attempt + 1}: heard {got[:80]}")
    else:
        log.append(f"{os.path.basename(path)}: STILL DIFFERENT after 4 tries — listen to it")
    with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as f:
        f.write(wav)
        tmp = f.name
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-f", "lavfi", "-t", "0.3", "-i", f"anullsrc=r={SR}:cl=mono", "-i", tmp,
                    "-f", "lavfi", "-t", "0.4", "-i", f"anullsrc=r={SR}:cl=mono", "-filter_complex", "[0][1][2]concat=n=3:v=0:a=1,loudnorm=I=-17:TP=-1.5[a]",
                    "-map", "[a]", "-ar", str(SR), "-ac", "1", "-c:a", "libmp3lame", "-b:a", "64k", path], check=True)
    os.remove(tmp)

def item_parts(it, kana_choices):
    ja, kana = [], []
    def add(who, j, k):
        ja.append((who, t(j))); kana.append((who, t(k)))
    for key in ("intro", "situation"):
        if it.get(key):
            add("Narrator", it[key]["ja"], it[key]["kana"])
    for l in it["script"]:
        add(WHO[l["speaker"]], l["ja"], l["kana"])
    if it.get("question"):
        add("Narrator", it["question"]["ja"], it["question"]["kana"])
    if it["type"] in ("expression", "response"):
        for n, c in enumerate(it["choices"]):
            k = kana_choices[n] if kana_choices else None
            add("Narrator", f"{n + 1}。{c}", f"{n + 1}。{k}" if k else None)
    # Gemini wants at least two speakers in a conversation request; a one-voice item is read as one text.
    return ja, kana

MONDAI = {
    "task": (1, "もんだい１では、はじめに しつもんを きいて ください。それから はなしを きいて、もんだいようしの １から４の なかから、いちばん いい ものを ひとつ えらんで ください。"),
    "point": (2, "もんだい２では、はじめに しつもんを きいて ください。それから はなしを きいて、もんだいようしの １から４の なかから、いちばん いい ものを ひとつ えらんで ください。"),
    "expression": (3, "もんだい３では、えを みながら しつもんを きいて ください。やじるしの ひとは なんと いいますか。１から３の なかから、いちばん いい ものを ひとつ えらんで ください。"),
    "response": (4, "もんだい４は、えなどが ありません。ぶんを きいて、１から３の なかから、いちばん いい ものを ひとつ えらんで ください。"),
}

def main():
    args = sys.argv[1:]
    out = os.path.join(ROOT, "audio", "listening")
    limit = None
    if "--out" in args:
        i = args.index("--out"); out = args[i + 1]; del args[i:i + 2]
    if "--limit" in args:
        i = args.index("--limit"); limit = int(args[i + 1]); del args[i:i + 2]
    only = set(args)
    os.makedirs(out, exist_ok=True)
    kana = json.load(open(os.path.join(ROOT, "data", "n5", "kana.json"), encoding="utf-8"))["tests"]
    jobs = []
    for f in sorted(glob.glob(os.path.join(ROOT, "data", "n5", "listening", "*.json"))):
        for it in json.load(open(f, encoding="utf-8"))["items"]:
            jobs.append((it["id"], *item_parts(it, (kana.get(it["id"]) or {}).get("choices"))))
    for kind, (no, text) in MONDAI.items():
        jobs.append((f"mondai-{kind}", [("Narrator", f"もんだい{no}。{t(text)}")], [("Narrator", None)]))
    for n in range(1, 31):
        jobs.append((f"ban-{n}", [("Narrator", f"{n}ばん。")], [("Narrator", None)]))
    if only:
        jobs = [j for j in jobs if j[0] in only]
    if limit:
        jobs = jobs[:limit]
    start = time.time()
    for k, (name, ja, kn) in enumerate(jobs, 1):
        make(ja, kn, os.path.join(out, f"{name}.mp3"))
        print(f"{k}/{len(jobs)} {name}  {time.time() - start:.0f}s", flush=True)
    print("\n".join(log) or "every clip matched its script")

if __name__ == "__main__":
    main()

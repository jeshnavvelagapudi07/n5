"""Make the listening audio (audio/listening/*.mp3) with AivisSpeech, from the scripts in data/n{3,4,5}/listening.

Voices (AivisHub models, ACML 1.0 licence, credit required — see ATTRIBUTION.md):
  narrator  morioki ノーマル      "AivisSpeech: morioki"
  women     まお おちつき          "AivisSpeech: まお"
  men       fumifumi ノーマル     "AivisSpeech: fumifumi"

Setup (once): run AivisSpeech Engine (github.com/Aivis-Project/AivisSpeech-Engine, `uv sync` then
`uv run python run.py --port 10101`) and install the morioki and fumifumi models from AivisHub
(POST /aivm_models/install with url=https://hub.aivis-project.com/aivm-models/<uuid>).
Run:
  python3 -I tools/make-audio-aivis.py [ids...]          (AIVIS=http://127.0.0.1:10101)
  python3 -I tools/make-audio-aivis.py --stories [story ids...]
  python3 -I tools/make-audio-aivis.py --shadow [lesson numbers...]
  python3 -I tools/make-audio-aivis.py --n3             (N3 only)
  python3 -I tools/make-audio-aivis.py --n3-openjtalk   (offline N3 recordings, see tools/sets/n3/listening/README.md)
Needs ffmpeg with libmp3lame.
"""
import glob, io, json, os, re, subprocess, sys, tempfile, urllib.parse, urllib.request, wave

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.environ.get("OUT_DIR") or os.path.join(ROOT, "audio", "listening")
API = os.environ.get("AIVIS", "http://127.0.0.1:10101")
VOICES = {"N": ("morioki", "ノーマル"), "F": ("まお", "おちつき"), "M": ("fumifumi", "ノーマル")}
SPEED = {"N": 0.92, "F": 0.95, "M": 0.95}  # N5 recordings are slow and clear
N4_SPEED = 1.0  # N4 conversations go at a natural pace
level_speed = 1.0  # set per item in main()
SR = 24000

def call(path, body=None, **params):
    url = f"{API}{path}?{urllib.parse.urlencode(params)}"
    req = urllib.request.Request(url, method="POST" if body is not None or path != "/speakers" else "GET",
                                 data=json.dumps(body).encode() if body is not None else (b"" if path != "/speakers" else None),
                                 headers={"Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=300) as r:
        return r.read()

OFFLINE = "--n3-openjtalk" in sys.argv
if OFFLINE and ("--stories" in sys.argv or "--shadow" in sys.argv):
    raise SystemExit("Stories require AivisSpeech")
if OFFLINE:
    import numpy as np
    import pyopenjtalk
    from pyopenjtalk.htsengine import HTSEngine

    folder = os.environ.get("HTS_VOICES") or os.path.join(ROOT, "tools", "voices")
    engines = {
        "N": HTSEngine(os.fsencode(os.path.join(folder, "tohoku-f01-neutral.htsvoice"))),
        "F": HTSEngine(os.fsencode(os.path.join(os.path.dirname(pyopenjtalk.__file__), "htsvoice", "mei_normal.htsvoice"))),
        "M": HTSEngine(os.fsencode(os.path.join(folder, "nitech_jp_atr503_m001.htsvoice"))),
    }
    SR = 48000
    assert all(engine.get_sampling_frequency() == SR for engine in engines.values())
else:
    speakers = json.loads(call("/speakers"))
    STYLE = {k: next(st["id"] for sp in speakers if sp["name"] == name for st in sp["styles"] if st["name"] == style)
             for k, (name, style) in VOICES.items() if k == "N" or ("--stories" not in sys.argv and "--shadow" not in sys.argv)}

def kata(s):
    return "".join(chr(ord(c) + 0x60) if "ぁ" <= c <= "ゖ" else c for c in s)

def loose(s):
    """Pronunciation with the differences that don't matter removed (は/わ, long vowels, accent marks…)."""
    s = re.sub(r"[\s　、。，,．.！!？?「」『』…・〜～（）()\-ー'/_]", "", kata(s))
    s = s.replace("ヲ", "オ").replace("ヅ", "ズ").replace("ヂ", "ジ").replace("ハ", "ワ").replace("ヘ", "エ")
    s = re.sub(r"(?<=[オコソトノホモヨロゴゾドボポョ])[ウオ]", "", s)  # どう／どお
    s = re.sub(r"(?<=[エケセテネヘメレゲゼデベペ])[イエ]", "", s)  # せい／せえ
    s = re.sub(r"(?<=[アカサタナハマヤラワガザダバパャ])ア", "", s)  # ラー／ラア
    return s.replace("ワ", "").replace("エ", "").replace("ウ", "").replace("イ", "")

def same_reading(engine_kana, kana):
    """Numbers are written as digits in our kana (10じ), so a digit run matches any reading."""
    want = re.sub(r"^\d+。", "", kana)
    got = loose(engine_kana)
    parts = re.split(r"\d+", loose(want))
    pattern = ".+?".join(re.escape(p) for p in parts)
    if re.match(r"^\d+。", kana):  # "1。…" — the choice number is read as イチ, ニ…
        pattern = ".+?" + pattern
    return re.fullmatch(pattern, got) is not None

misread = []

def tight(s):
    """Our scripts put spaces between words for learners; spoken, each space becomes a break
    (話して います). Remove them so phrases run together like natural speech."""
    return re.sub(r"[ 　]+", "", s) if s else s

def query(ja, kana, who):
    """The kanji text gives the most natural accent, but the dictionary misreads some kanji.
    Use it when its reading matches the stored kana; otherwise read the kana."""
    ja, kana = tight(ja), tight(kana)
    q = json.loads(call("/audio_query", text=ja, speaker=STYLE[who]))
    heard = "".join(m["text"] for a in q["accent_phrases"] for m in a["moras"])
    if kana and not same_reading(heard, kana):
        misread.append((ja, heard, kana))
        q = json.loads(call("/audio_query", text=kana, speaker=STYLE[who]))
    q["speedScale"] = SPEED[who] * level_speed
    q["prePhonemeLength"] = 0.05
    q["postPhonemeLength"] = 0.05
    q["outputSamplingRate"] = SR
    q["outputStereo"] = False
    return q

def synth(ja, kana, who):
    if OFFLINE:
        engine = engines[who]
        text = tight(ja)
        labels = pyopenjtalk.extract_fullcontext(text)
        engine.set_speed(1.0)
        pcm = engine.synthesize(labels)
        engine.refresh()
        return np.clip(pcm, -32768, 32767).astype("<i2").tobytes(), 1
    data = call("/synthesis", query(ja, kana, who), speaker=STYLE[who])
    with wave.open(io.BytesIO(data)) as w:
        assert w.getframerate() == SR and w.getsampwidth() == 2, (w.getframerate(), w.getsampwidth())
        return w.readframes(w.getnframes()), w.getnchannels()

def silence(sec, ch=1):
    return b"\0\0" * int(sec * SR) * ch

def render(parts, path, starts=None):
    """parts: [(ja, kana, speaker) | (None, seconds, None)] → mp3."""
    pcm, ch = [silence(0.3)], 1
    for ja, kana, who in parts:
        if ja is None:
            pcm.append(silence(kana))
            continue
        if starts is not None:
            starts.append(round(sum(map(len, pcm)) / (2 * SR), 3))
        x, ch = synth(ja, kana, who)
        pcm.append(x)
    pcm.append(silence(0.4))
    with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as f:
        tmp = f.name
    with wave.open(tmp, "wb") as w:
        w.setnchannels(ch); w.setsampwidth(2); w.setframerate(SR); w.writeframes(b"".join(pcm))
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", tmp, "-af", "loudnorm=I=-17:TP=-1.5", "-ar", "24000", "-ac", "1",
                    "-c:a", "libmp3lame", "-b:a", "64k", path], check=True)
    os.remove(tmp)

GAP = (None, 0.7, None)

def item_parts(it, kana_choices):
    p = []
    for key in ("intro", "situation"):
        if it.get(key):
            p += [(it[key]["ja"], it[key]["kana"], "N"), (None, 1.0, None)]
    for l in it["script"]:
        p += [(l["ja"], l["kana"], l["speaker"]), GAP]
    if it.get("question"):
        p += [(None, 0.5, None), (it["question"]["ja"], it["question"]["kana"], "N")]
    if it["type"] in ("summary", "expression", "response"):
        for n, c in enumerate(it["choices"]):
            k = kana_choices[n] if kana_choices else None
            p += [(None, 0.8, None), (f"{n + 1}。{c}", f"{n + 1}。{k}" if k else None, "N")]
    return p

MONDAI = {
    "task": (1, "もんだい１では、はじめに しつもんを きいて ください。それから はなしを きいて、もんだいようしの １から４の なかから、いちばん いい ものを ひとつ えらんで ください。"),
    "point": (2, "もんだい２では、はじめに しつもんを きいて ください。それから はなしを きいて、もんだいようしの １から４の なかから、いちばん いい ものを ひとつ えらんで ください。"),
    "expression": (3, "もんだい３では、えを みながら しつもんを きいて ください。やじるしの ひとは なんと いいますか。１から３の なかから、いちばん いい ものを ひとつ えらんで ください。"),
    "response": (4, "もんだい４は、えなどが ありません。ぶんを きいて、１から３の なかから、いちばん いい ものを ひとつ えらんで ください。"),
}

N3_MONDAI = {
    "task": "まず質問を聞いてください。次に会話を聞き、何をすればいいか、用紙の一番から四番までの中から一つ選んでください。",
    "point": "先に質問を聞いて、用紙の選択肢に目を通してください。それから会話を聞いて、一番いい答えを一つ選んでください。",
    "summary": "用紙には何も書いてありません。まず話を聞きます。そのあとで質問と四つの答えを聞いて、最も合うものを一つ選んでください。",
    "expression": "絵の中で、矢印の人は何と言いますか。場面の説明を聞いて、三つの中から一番いい表現を一つ選んでください。",
    "response": "絵も文字もありません。相手の言葉にどう答えますか。続けて聞こえる三つの返事の中から、一番いいものを一つ選んでください。",
}

def stories(only):
    global level_speed
    folder = os.path.join(ROOT, "audio", "stories")
    os.makedirs(folder, exist_ok=True)
    for path in sorted(glob.glob(os.path.join(ROOT, "data", "n[345]", "stories", "story-*.json")), reverse=True):
        with open(path, encoding="utf-8") as src:
            story = json.load(src)
        name = story["id"]
        if only and name not in only:
            continue
        level_speed = 1.0 if story["level"] == "n5" else N4_SPEED / SPEED["N"]
        print(name, flush=True)
        parts = []
        for p in story["paragraphs"]:
            if parts:
                parts.append(GAP)
            parts.append((p["ja"], p["kana"], "N"))
        starts = []
        render(parts, os.path.join(folder, name + ".mp3"), starts)
        story["starts"] = starts
        with open(path, "w", encoding="utf-8") as dest:
            json.dump(story, dest, ensure_ascii=False, indent=2)
            dest.write("\n")
        for ja, got, want in misread:
            print(f"read from kana: {ja}  ({got} ≠ {want})", flush=True)
        misread.clear()


def main():
    only = [a for a in sys.argv[1:] if not a.startswith("-")]
    global level_speed
    if "--shadow" in sys.argv:
        folder = os.path.join(ROOT, "audio", "shadow")
        os.makedirs(folder, exist_ok=True)
        with open(os.path.join(ROOT, "data", "shadow.json"), encoding="utf-8") as src:
            for number, line in json.load(src).items():
                if only and number not in only:
                    continue
                level_speed = 0.92 if int(number) <= 25 else 1.0
                render([(line["ja"], line["kana"], "N")], os.path.join(folder, number + ".mp3"))
        return
    if "--stories" in sys.argv:
        return stories(only)
    os.makedirs(OUT, exist_ok=True)
    kana = json.load(open(os.path.join(ROOT, "data", "n5", "kana.json"), encoding="utf-8"))["tests"]
    jobs = []
    for f in sorted(glob.glob(os.path.join(ROOT, "data", "n[345]", "listening", "*.json"))):
        for it in json.load(open(f, encoding="utf-8"))["items"]:
            jobs.append((it["id"], item_parts(it, (kana.get(it["id"]) or {}).get("choices"))))
    for kind, (no, text) in MONDAI.items():
        jobs.append((f"mondai-{kind}", [(f"もんだい{no}。", None, "N"), (None, 0.6, None), (text, None, "N")]))
    for n in range(1, 31):
        jobs.append((f"ban-{n}", [(f"{n}ばん。", None, "N")]))
    for n, (kind, text) in enumerate(N3_MONDAI.items(), 1):
        jobs.append((f"n3-mondai-{kind}", [(f"問題{n}。", None, "N"), (None, 0.6, None), (text, None, "N")]))
    if OFFLINE or "--n3" in sys.argv:
        jobs = [(name, parts) for name, parts in jobs if name.startswith("n3-")]
    skip = set()
    if "--skip" in sys.argv:  # a file listing ids to leave as they are
        skip = set(open(sys.argv[sys.argv.index("--skip") + 1]).read().split())
        only = [o for o in only if o != sys.argv[sys.argv.index("--skip") + 1]]
    made = 0
    for name, parts in jobs:
        if (only and name not in only) or name in skip:
            continue
        level_speed = N4_SPEED / SPEED["F"] if name.startswith(("n4-", "n3-")) else 1.0
        print(name, flush=True)
        render(parts, os.path.join(OUT, f"{name}.mp3"))
        made += 1
    print(f"{made} files made in {os.path.relpath(OUT, ROOT)}")
    for ja, got, want in misread:
        print(f"read from kana: {ja}  ({got} ≠ {want})")

if __name__ == "__main__":
    main()

"""Make the listening audio (audio/listening/*.mp3) from the scripts in data/n5/listening.

Real recordings for every listening item, so the tests never depend on the device having a
Japanese voice. Speech is synthesised offline with Open JTalk (pyopenjtalk):
  narrator  tohoku-f01 (neutral)       CC BY 4.0, Tohoku University
  women     Mei (MMDAgent)             CC BY 3.0, Nagoya Institute of Technology
  men       NIT ATR503 M001            CC BY 3.0, Nagoya Institute of Technology

Setup (once):
  python3 -m venv .venv-tts && .venv-tts/bin/pip install setuptools wheel cython cmake numpy
  .venv-tts/bin/pip install --no-build-isolation pyopenjtalk
  put the .htsvoice files in tools/voices/ (see ATTRIBUTION.md for where they come from)
Run:
  .venv-tts/bin/python tools/make-audio.py          # only missing files
  .venv-tts/bin/python tools/make-audio.py --all    # everything
Needs ffmpeg with libmp3lame.
"""
import glob, json, os, re, subprocess, sys, tempfile, wave
import numpy as np
import pyopenjtalk
from pyopenjtalk.htsengine import HTSEngine

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "audio", "listening")
VOICES = os.path.join(ROOT, "tools", "voices")
PKG = os.path.dirname(pyopenjtalk.__file__)
SPEED = 0.92  # N5 recordings are slow and clear

def engine(path):
    return HTSEngine(path.encode("utf-8"))

ENGINES = {
    "N": engine(os.path.join(VOICES, "tohoku-f01-neutral.htsvoice")),
    "F": engine(os.path.join(PKG, "htsvoice", "mei_normal.htsvoice")),
    "M": engine(os.path.join(VOICES, "nitech_jp_atr503_m001.htsvoice")),
}

def kata(s):
    return "".join(chr(ord(c) + 0x60) if "ぁ" <= c <= "ゖ" else c for c in s)

def loose(s):
    """Pronunciation with the spelling differences that don't matter removed (は/わ, long vowels…)."""
    s = re.sub(r"[\s　、。，,．.！!？?「」『』…・〜～（）()\-ー]", "", kata(s))
    s = s.replace("ヲ", "オ").replace("ヅ", "ズ").replace("ヂ", "ジ").replace("ハ", "ワ").replace("ヘ", "エ")
    s = re.sub(r"(?<=[オコソトノホモヨロゴゾドボポョ])ウ", "", s)
    s = re.sub(r"(?<=[エケセテネヘメレゲゼデベペ])イ", "", s)
    return s.replace("ワ", "").replace("エ", "").replace("ウ", "").replace("イ", "")

def speakable(ja, kana):
    """The kanji text reads more naturally, but Open JTalk misreads some kanji (降り→おり, 何→なに).
    Use it only when its reading matches the stored kana; otherwise read the kana."""
    if not kana or loose(pyopenjtalk.g2p(ja, kana=True)) == loose(kana):
        return ja
    return kana

def synth(text, who):
    eng = ENGINES[who]
    labels = pyopenjtalk.extract_fullcontext(text)
    eng.set_speed(SPEED)
    x = eng.synthesize(labels)
    eng.refresh()
    sr = eng.get_sampling_frequency()
    return np.clip(x, -32768, 32767).astype(np.int16), sr

def silence(sec, sr):
    return np.zeros(int(sec * sr), dtype=np.int16)

def render(parts, path):
    """parts: [(text, speaker) | ("", seconds)] → mp3."""
    chunks, sr = [], 48000
    for text, who in parts:
        if not text:
            chunks.append(("pause", who))
            continue
        x, sr = synth(text, who)
        chunks.append(("voice", x))
    pcm = []
    for kind, v in chunks:
        pcm.append(silence(v, sr) if kind == "pause" else v)
    pcm = np.concatenate([silence(0.3, sr), *pcm, silence(0.4, sr)])
    with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as f:
        tmp = f.name
    w = wave.open(tmp, "wb"); w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr); w.writeframes(pcm.tobytes()); w.close()
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", tmp, "-af", "loudnorm=I=-18:TP=-2", "-ar", "24000", "-ac", "1",
                    "-c:a", "libmp3lame", "-b:a", "40k", path], check=True)
    os.remove(tmp)

GAP = ("", 0.7)

def item_parts(it, kana_choices):
    p = []
    for key in ("intro", "situation"):
        if it.get(key):
            p += [(speakable(it[key]["ja"], it[key]["kana"]), "N"), ("", 1.0)]
    for l in it["script"]:
        p += [(speakable(l["ja"], l["kana"]), l["speaker"]), GAP]
    if it.get("question"):
        p += [("", 0.5), (speakable(it["question"]["ja"], it["question"]["kana"]), "N")]
    if it["type"] in ("expression", "response"):
        for n, c in enumerate(it["choices"]):
            k = kana_choices[n] if kana_choices else None
            p += [("", 0.8), (f"{n + 1}。{speakable(c, k)}", "N")]
    return p

# Narration used by the mock exam: the instructions of each もんだい and the question numbers.
MONDAI = {
    "task": (1, "もんだい１では、はじめに しつもんを きいて ください。それから はなしを きいて、もんだいようしの １から４の なかから、いちばん いい ものを ひとつ えらんで ください。"),
    "point": (2, "もんだい２では、はじめに しつもんを きいて ください。それから はなしを きいて、もんだいようしの １から４の なかから、いちばん いい ものを ひとつ えらんで ください。"),
    "expression": (3, "もんだい３では、えを みながら しつもんを きいて ください。やじるしの ひとは なんと いいますか。１から３の なかから、いちばん いい ものを ひとつ えらんで ください。"),
    "response": (4, "もんだい４は、えなどが ありません。ぶんを きいて、１から３の なかから、いちばん いい ものを ひとつ えらんで ください。"),
}

def main():
    redo = "--all" in sys.argv
    os.makedirs(OUT, exist_ok=True)
    kana = json.load(open(os.path.join(ROOT, "data", "n5", "kana.json"), encoding="utf-8"))["tests"]
    jobs = []
    for f in sorted(glob.glob(os.path.join(ROOT, "data", "n5", "listening", "*.json"))):
        for it in json.load(open(f, encoding="utf-8"))["items"]:
            jobs.append((it["id"], item_parts(it, (kana.get(it["id"]) or {}).get("choices"))))
    for kind, (no, text) in MONDAI.items():
        jobs.append((f"mondai-{kind}", [(f"もんだい{no}。", "N"), ("", 0.6), (text, "N")]))
    for n in range(1, 31):
        jobs.append((f"ban-{n}", [(f"{n}ばん。", "N")]))
    made = 0
    for name, parts in jobs:
        path = os.path.join(OUT, f"{name}.mp3")
        if os.path.exists(path) and not redo:
            continue
        render(parts, path)
        made += 1
    print(f"{made} files made, {len(jobs)} in total, in {os.path.relpath(OUT, ROOT)}")

if __name__ == "__main__":
    main()

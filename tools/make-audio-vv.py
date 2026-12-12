"""Make the listening audio (audio/listening/*.mp3) with VOICEVOX, from the scripts in data/n5/listening.

Voices (VOICEVOX, credit required — see ATTRIBUTION.md):
  narrator  No.7 アナウンス     "VOICEVOX:No.7" (non-commercial use)
  women     冥鳴ひまり ノーマル  "VOICEVOX:冥鳴ひまり"
  men       玄野武宏 ノーマル    "VOICEVOX:玄野武宏"

Setup (once), in a folder VV_DIR outside the repo, from the official GitHub releases:
  VOICEVOX/voicevox_core 0.16.4: the Python wheel (pip install it into a venv)
  VOICEVOX/onnxruntime-builder voicevox_onnxruntime-1.17.3: voicevox_onnxruntime-linux-x64-1.17.3.tgz (unpack)
  r9y9/open_jtalk v1.11.1: open_jtalk_dic_utf_8-1.11.tar.gz (unpack)
  VOICEVOX/voicevox_vvm 0.16.4: 1.vvm, 4.vvm, 6.vvm
Run:
  VV_DIR=/path/to/vvx venv/bin/python -I tools/make-audio-vv.py
Needs ffmpeg with libmp3lame.
"""
import glob, io, json, os, re, subprocess, sys, tempfile, wave
from voicevox_core.blocking import Onnxruntime, OpenJtalk, Synthesizer, VoiceModelFile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "audio", "listening")
VV = os.environ.get("VV_DIR", "")
STYLE = {"N": 30, "F": 14, "M": 11}
SPEED = {"N": 0.9, "F": 0.92, "M": 0.92}  # N5 recordings are slow and clear
SR = 24000

ort = Onnxruntime.load_once(filename=os.path.join(VV, "voicevox_onnxruntime-linux-x64-1.17.3/lib/libvoicevox_onnxruntime.so.1.17.3"))
syn = Synthesizer(ort, OpenJtalk(os.path.join(VV, "open_jtalk_dic_utf_8-1.11")))
for v in ("1", "4", "6"):
    with VoiceModelFile.open(os.path.join(VV, f"{v}.vvm")) as m:
        syn.load_voice_model(m)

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
    q = syn.create_audio_query(ja, STYLE[who])
    if kana and not same_reading(q.kana, kana):
        misread.append((ja, q.kana, kana))
        q = syn.create_audio_query(kana, STYLE[who])
    q.speed_scale = SPEED[who]
    q.pre_phoneme_length = 0.05
    q.post_phoneme_length = 0.05
    q.output_sampling_rate = SR
    return q

def synth(ja, kana, who):
    data = syn.synthesis(query(ja, kana, who), STYLE[who])
    with wave.open(io.BytesIO(data)) as w:
        assert w.getframerate() == SR and w.getsampwidth() == 2
        return w.readframes(w.getnframes()), w.getnchannels()

def silence(sec, ch=1):
    return b"\0\0" * int(sec * SR) * ch

def render(parts, path):
    """parts: [(ja, kana, speaker) | (None, seconds, None)] → mp3."""
    pcm, ch = [silence(0.3)], 1
    for ja, kana, who in parts:
        if ja is None:
            pcm.append(silence(kana))
            continue
        x, ch = synth(ja, kana, who)
        pcm.append(x)
    pcm.append(silence(0.4))
    with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as f:
        tmp = f.name
    with wave.open(tmp, "wb") as w:
        w.setnchannels(ch); w.setsampwidth(2); w.setframerate(SR); w.writeframes(b"".join(pcm))
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", tmp, "-af", "loudnorm=I=-17:TP=-1.5", "-ar", str(SR), "-ac", "1",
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
    if it["type"] in ("expression", "response"):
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

def main():
    only = [a for a in sys.argv[1:] if not a.startswith("-")]
    os.makedirs(OUT, exist_ok=True)
    kana = json.load(open(os.path.join(ROOT, "data", "n5", "kana.json"), encoding="utf-8"))["tests"]
    jobs = []
    for f in sorted(glob.glob(os.path.join(ROOT, "data", "n5", "listening", "*.json"))):
        for it in json.load(open(f, encoding="utf-8"))["items"]:
            jobs.append((it["id"], item_parts(it, (kana.get(it["id"]) or {}).get("choices"))))
    for kind, (no, text) in MONDAI.items():
        jobs.append((f"mondai-{kind}", [(f"もんだい{no}。", None, "N"), (None, 0.6, None), (text, None, "N")]))
    for n in range(1, 31):
        jobs.append((f"ban-{n}", [(f"{n}ばん。", None, "N")]))
    made = 0
    for name, parts in jobs:
        if only and name not in only:
            continue
        render(parts, os.path.join(OUT, f"{name}.mp3"))
        made += 1
    print(f"{made} files made in {os.path.relpath(OUT, ROOT)}")
    for ja, got, want in misread:
        print(f"read from kana: {ja}  ({got} ≠ {want})")

if __name__ == "__main__":
    main()

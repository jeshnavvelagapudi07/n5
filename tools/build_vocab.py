"""Build per-lesson vocabulary: word list + order from MinnaNoDS, meanings from JMdict.

usage: python3 -I vocab.py <minna-no-ds.yaml> <jmdict-eng.json> <out.json> [unmatched.txt] [n5|n4]
n5 = lessons 1–25 (default), n4 = lessons 26–50.
The MinnaNoDS English text is only used to pick the right JMdict entry/sense;
it is never written to the output.
"""
import json, re, sys, yaml, math, collections

src, jmpath, outpath = sys.argv[1:4]
unmatched_path = sys.argv[4] if len(sys.argv) > 4 else None
LEVEL = sys.argv[5] if len(sys.argv) > 5 else "n5"
FIRST, LAST = (26, 50) if LEVEL == "n4" else (1, 25)
ds = yaml.safe_load(open(src, encoding="utf-8"))
jm = json.load(open(jmpath, encoding="utf-8"))

by_kanji, by_kana = collections.defaultdict(list), collections.defaultdict(list)
for w in jm["words"]:
    for k in w["kanji"]:
        by_kanji[k["text"]].append(w)
    for r in w["kana"]:
        by_kana[r["text"]].append(w)

FW = str.maketrans("０１２３４５６７８９", "0123456789")
NUM = {"1": "一", "2": "二", "3": "三", "4": "四", "5": "五", "6": "六", "7": "七", "8": "八", "9": "九", "10": "十"}

def head(s):
    """Strip book notation down to one plain headword candidate."""
    if not s:
        return None
    s = re.sub(r"［[^］]*］", "", s)          # optional / context parts
    s = re.split(r"[、／]", s)[0]              # first alternative
    s = re.sub(r"（[^）]*）", "", s)           # parenthesised alternative
    s = s.replace("～", "").replace("－", "").replace(" ", "").replace("　", "").strip("。")
    s = s.translate(FW)
    s = re.sub(r"^(10|[1-9])", lambda m: NUM[m.group(1)], s)
    return s or None

I2U = dict(zip("きぎしちにびみりい", "くぐすつぬぶむるう"))

def dict_forms(word):
    """Candidate dictionary forms for a polite ます word, with expected POS prefix."""
    if not word or not word.endswith("ます"):
        return [(word, None)]
    st = word[:-2]
    c = []
    if st.endswith("し"):
        c.append((st[:-1], "vs"))           # 勉強します -> 勉強 (suru noun)
        c.append((st[:-1] + "する", "vs"))
    if st in ("き", "来"):
        c.append(("くる" if st == "き" else "来る", "vk"))
    if st.endswith("来"):
        c.append((st + "る", "vk"))
    c.append((st + "る", "v1"))
    if st and st[-1] in I2U:
        c.append((st[:-1] + I2U[st[-1]], "v5"))
    if st.endswith("き") and len(st) > 1:     # 持って来ます etc.
        c.append((st[:-1] + "くる", "vk"))
    return c

STOP = set("a an the to of be in on at for (something) something someone ～ - / , .".split())

def toks(text):
    return {t for t in re.findall(r"[a-z]+", (text or "").lower()) if t not in STOP and len(t) > 1}

def score_sense(sense, hint):
    g = " ".join(x["text"] for x in sense["gloss"])
    return len(toks(g) & hint)

def best(cands, kana, hint, pos_want):
    scored = []
    for w in cands:
        if kana and not any(r["text"] == kana for r in w["kana"]):
            continue
        senses = w["sense"]
        if pos_want:
            ok = [s for s in senses if any(p.startswith(pos_want) for p in s["partOfSpeech"])]
            if not ok:
                continue
            senses = ok
        s = max(senses, key=lambda s: score_sense(s, hint))
        common = any(x["common"] for x in w["kanji"] + w["kana"])
        scored.append((score_sense(s, hint), common, -int(w["id"]) * 0, w, s))
    if not scored:
        return None
    scored.sort(key=lambda t: (t[0], t[1]), reverse=True)
    return scored[0]

def lookup(entry):
    hint = toks(entry["meaning"].get("en"))
    kj, kn = head(entry["kanji"]), head(entry["kana"])
    kc = dict_forms(kj) if kj else []
    rc = dict_forms(kn)
    # pair candidates that share the same POS guess
    tries = []
    for rf, rp in rc:                 # pairs with a kanji spelling first
        for kf, kp in kc:
            if kp == rp:
                tries.append((kf, rf, rp))
    for rf, rp in rc:
        tries.append((None, rf, rp))
    for kf, rf, rp in tries:
        pool = by_kanji.get(kf, []) if kf else by_kana.get(rf, [])
        r = best(pool, rf, hint, rp)
        if r:
            return r, rp
    for kf, rf, rp in tries:       # kana only, ignore kanji spelling differences
        r = best(by_kana.get(rf, []), rf, hint, rp)
        if r and (r[0] > 0 or r[1]):
            return r, rp
    return None, None

def gloss(sense, pos):
    gs = [g["text"] for g in sense["gloss"]][:3]
    if pos == "vs":
        gs = [g if g.startswith("to ") else "to " + g for g in gs]
    return "; ".join(gs)

out, misses = [], []
for i in range(FIRST, LAST + 1):
    words = [w for w in ds[f"lesson-{i:02d}"] if 2 in w.get("edition", [])]
    parts = max(1, math.ceil(len(words) / 12))
    size = math.ceil(len(words) / parts)
    for n, w in enumerate(words):
        r, pos = lookup(w)
        item = {
            "id": f"{LEVEL}-l{i}-v{n+1}", "lesson": i, "part": n // size + 1, "order": n + 1,
            "kanji": w["kanji"], "kana": w["kana"], "romaji": w.get("romaji"),
            "meaning": None, "pos": None, "jmdict": None,
        }
        if r:
            _, _, _, jw, sense = r
            item["meaning"] = gloss(sense, pos)
            item["pos"] = sense["partOfSpeech"]
            item["jmdict"] = jw["id"]
        else:
            misses.append(item["id"] + "\t" + (w["kanji"] or "") + "\t" + w["kana"])
        out.append(item)

json.dump(out, open(outpath, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print(len(out), "words;", len(misses), "unmatched")
if unmatched_path:
    open(unmatched_path, "w", encoding="utf-8").write("\n".join(misses))

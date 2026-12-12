import json, re, sys, glob, pykakasi
kk = pykakasi.kakasi()
def norm(s):
    s = re.sub(r"[\s、。…？！「」・（）()～\-—,.!?：［］]", "", s)
    return "".join(chr(ord(c) - 0x60) if "ァ" <= c <= "ヶ" else c for c in s).replace("ー", "")
def cmp(tag, ja, kana):
    if re.search(r"[0-9０-９,]", ja): return
    a = norm("".join(x["hira"] for x in kk.convert(ja))).replace("のにん", "のひと").replace("にっぽん", "にほん").replace("ごめし", "ごはん"); b = norm(kana)
    if a != b: print(tag, "|", ja, "\n   mine:", b, "\n   auto:", a)
for f in sorted(glob.glob(sys.argv[1])):
    d = json.load(open(f, encoding="utf-8"))
    for p in d.get("passages", []):
        for ja, ka in zip(p["text"], p["kana"]): cmp(p["id"], ja, ka)
    for it in d.get("items", []):
        for l in it["script"]: cmp(it["id"], l["ja"], l["kana"])
        for k in ("intro", "question", "situation"):
            if k in it: cmp(it["id"], it[k]["ja"], it[k]["kana"])

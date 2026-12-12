"""Compare example kana lines with an automatic reading (pip install pykakasi).
Differences are only hints: the converter itself makes mistakes (e.g. 人 → にん).
usage: python3 tools/check_readings.py "data/n5/grammar/lesson-*.json"
"""
import json, re, sys, glob, pykakasi
kk = pykakasi.kakasi()
def norm(s):
    s = re.sub(r"[\s、。…？！「」・（）()～\-—,.!?]", "", s)
    return "".join(chr(ord(c) - 0x60) if "ァ" <= c <= "ヶ" else c for c in s).replace("ー", "")
for f in sorted(glob.glob(sys.argv[1])):
    for p in json.load(open(f, encoding="utf-8"))["points"]:
        for e in p["examples"]:
            if re.search(r"[0-9０-９,]", e["ja"]): continue   # numbers: check by hand
            auto = norm("".join(x["hira"] for x in kk.convert(e["ja"])))
            mine = norm(e["kana"])
            if auto != mine:
                print(p["id"], "|", e["ja"], "\n   mine:", mine, "\n   auto:", auto)

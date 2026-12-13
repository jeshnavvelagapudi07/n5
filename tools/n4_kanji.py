"""Choose the N4 kanji and place each in a lesson (26–50); write data/n4/kanji.json without examples.

usage: python3 -I tools/n4_kanji.py <kanji-data dir> [repo dir]
then:  python3 -I tools/kanji_examples.py [repo dir] n4   (adds example words)

The set (about 167):
  core  = every kanji on the current N4 list (J. Waller / tanos.co.uk) not already taught in N5
  extra = common kanji that appear again and again in the lessons 26–50 vocabulary
A kanji goes in the first lesson whose words use it, unless that lesson is full (CAP); then the next
lesson that uses it, or the lightest later lesson. Kanji the N4 words never use go to the lightest lessons.
Readings and meanings come from kanji-data (MIT) / KANJIDIC (CC BY-SA 4.0).
"""
import json, sys, pathlib, collections

kd = json.load(open(pathlib.Path(sys.argv[1]) / "kanji.json", encoding="utf-8"))
repo = pathlib.Path(sys.argv[2] if len(sys.argv) > 2 else ".")
n5 = {k["char"] for k in json.load(open(repo / "data/n5/kanji.json", encoding="utf-8"))}
EXTRA = "合様由所番表式付無覚予成太伝相連荷具形昔熱組説参育忘指関申婚温失席調係必命礼化"
core = [c for c, v in kd.items() if v.get("jlpt_new") == 4 and c not in n5]
chosen = core + [c for c in EXTRA if c not in n5 and c not in core]
LESSONS, CAP = range(26, 51), 8

uses = collections.defaultdict(list)  # kanji -> lessons whose (non-name) words use it
for l in LESSONS:
    for w in json.load(open(repo / f"data/n4/vocab/lesson-{l:02d}.json", encoding="utf-8"))["words"]:
        if w["type"] == "name":
            continue
        for ch in set(w["kanji"] or ""):
            if ch in chosen and l not in uses[ch]:
                uses[ch].append(l)

# A few groups read better together than where the algorithm would scatter them.
PLACE = {"春": 44, "夏": 44, "秋": 44, "冬": 44, "兄": 41, "弟": 41, "族": 41, "借": 45, "貸": 45}
place, load = dict(PLACE), collections.Counter(PLACE.values())
# Kanji with fewer choices first, so the common ones fill in around them.
for c in sorted(chosen, key=lambda c: (len(uses[c]) or 99, uses[c][:1])):
    if not uses[c] or c in place:
        continue
    free = [l for l in uses[c] if load[l] < CAP]
    l = free[0] if free else min((x for x in LESSONS if x >= uses[c][0]), key=lambda x: (load[x], x))
    place[c] = l; load[l] += 1
for c in chosen:
    if c not in place:
        l = min(range(36, 51), key=lambda x: (load[x], x))
        place[c] = l; load[l] += 1

def entry(c):
    v = kd[c]
    return {"char": c, "lesson": place[c], "list": "core" if c in core else "extra", "strokes": v["strokes"],
            "meanings": [m for m in v["meanings"] if "radical" not in m.lower()][:4],
            "on": v["readings_on"], "kun": v["readings_kun"], "examples": []}

kanji = sorted((entry(c) for c in chosen), key=lambda k: (k["lesson"], chosen.index(k["char"])))
json.dump(kanji, open(repo / "data/n4/kanji.json", "w", encoding="utf-8"), ensure_ascii=False, indent=2)
print(len(kanji), "kanji;", {l: load[l] for l in LESSONS})

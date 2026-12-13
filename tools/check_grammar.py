"""Validate data/<level>/grammar/*.json against data/<level>/lessons.json (N5 and N4).

usage: python3 -I tools/check_grammar.py [repo dir]
"""
import json, re, sys, pathlib
repo = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else ".")
lessons = {l["id"]: l for lv in ("n5", "n4") for l in json.load(open(repo / f"data/{lv}/lessons.json", encoding="utf-8"))}
KANJI = re.compile(r"[一-鿿々]")
errors, done = [], 0
for f in sorted((repo / "data/n5/grammar").glob("lesson-*.json")) + sorted((repo / "data/n4/grammar").glob("lesson-*.json")):
    d = json.load(open(f, encoding="utf-8"))
    want = [g["id"] for g in lessons[d["lesson"]]["grammar"]]
    got = [p["id"] for p in d["points"]]
    if want != got:
        errors.append(f"{f.name}: ids {got} != syllabus {want}")
    for p in d["points"]:
        for k in ("pattern", "title", "formation", "explanation", "examples"):
            if not p.get(k):
                errors.append(f"{p['id']}: missing {k}")
        if len(p.get("examples", [])) < 2:
            errors.append(f"{p['id']}: fewer than 2 examples")
        for e in p.get("examples", []):
            if KANJI.search(e["kana"]):
                errors.append(f"{p['id']}: kanji in kana line: {e['kana']}")
            if not e["en"] or not e["ja"]:
                errors.append(f"{p['id']}: empty example field")
    done += 1
print(f"{done} lesson files checked")
print("\n".join(errors) or "OK")
sys.exit(1 if errors else 0)

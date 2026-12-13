"""Validate data/n5/tests/*.json and data/n4/tests/*.json.

usage: python3 -I tools/check_tests.py [repo dir]
"""
import json, sys, pathlib
repo = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else ".")
gids = {g["id"] for lv in ("n5", "n4") for l in json.load(open(repo / f"data/{lv}/lessons.json", encoding="utf-8")) for g in l["grammar"]}
errors, n = [], 0
for f in sorted((repo / "data/n5/tests").glob("lesson-*.json")) + sorted((repo / "data/n4/tests").glob("lesson-*.json")):
    d = json.load(open(f, encoding="utf-8"))
    lv = f.parent.parent.name
    seen = set()
    for i, q in enumerate(d["questions"], 1):
        n += 1
        qid = q["id"]
        if qid != f"{lv}-l{d['lesson']}-q{i}": errors.append(f"{qid}: expected id {lv}-l{d['lesson']}-q{i}")
        if qid in seen: errors.append(f"{qid}: duplicate")
        seen.add(qid)
        for g in q.get("grammar", []):
            if g not in gids: errors.append(f"{qid}: unknown grammar id {g}")
            elif int(g.split("-l")[1].split("-")[0]) > d["lesson"]: errors.append(f"{qid}: tests grammar from a later lesson {g}")
        if q["type"] in ("grammar", "vocab"):
            if q["q"].count("（　）") != 1: errors.append(f"{qid}: needs exactly one （　）")
            if len(q["choices"]) != 4 or len(set(q["choices"])) != 4: errors.append(f"{qid}: needs 4 different choices")
            if not 0 <= q["answer"] < 4: errors.append(f"{qid}: bad answer index")
        elif q["type"] == "order":
            if q["q"].count("＿＿") != 3 or q["q"].count("★") != 1: errors.append(f"{qid}: needs 3 ＿＿ and one ★")
            if len(q["pieces"]) != 4 or sorted(q["order"]) != [0, 1, 2, 3]: errors.append(f"{qid}: pieces/order must cover 4 pieces")
            if any(p.strip("。、 ") == "" for p in q["pieces"]): errors.append(f"{qid}: a piece is only punctuation")
            if len(set(q["pieces"])) != len(q["pieces"]): errors.append(f"{qid}: pieces must all be different")
            blanks = [t for t in q["q"].replace("★", " ★ ").split() if t in ("＿＿", "★")]
            if blanks.index("★") != q["star"]: errors.append(f"{qid}: star is blank {blanks.index('★')}, data says {q['star']}")
            if len({q["pieces"][i] for i in range(4)} ) < 4 and q["pieces"][q["order"][q["star"]]] in [p for k, p in enumerate(q["pieces"]) if k != q["order"][q["star"]]]:
                errors.append(f"{qid}: ★ answer is ambiguous (duplicate piece)")
        else:
            errors.append(f"{qid}: unknown type {q['type']}")
        if not q.get("why"): errors.append(f"{qid}: missing why")
print(f"{n} questions checked")
print("\n".join(errors) or "OK")
sys.exit(1 if errors else 0)

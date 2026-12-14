"""Validate data/{n5,n4,n3}/reading/*.json and data/{n5,n4,n3}/listening/*.json.
With --shuffle, also shuffle choices once per question (seeded by id).

usage: python3 -I tools/check_sets.py [--shuffle]
"""
import json, random, re, sys, pathlib
repo = pathlib.Path(".")
KANJI = re.compile(r"[一-鿿々]")
shuffle = "--shuffle" in sys.argv
errors, ids, counts = [], set(), {"passages": 0, "reading questions": 0, "listening items": 0}

def mix(q):
    if not shuffle or q.get("shuffled"):
        return
    right = q["choices"][q["answer"]]
    random.Random(q["id"]).shuffle(q["choices"])
    q["answer"] = q["choices"].index(right)
    q["shuffled"] = True

def check_q(q, n):
    if q["id"] in ids: errors.append(f"{q['id']}: duplicate id")
    ids.add(q["id"])
    if len(q["choices"]) != n or len(set(q["choices"])) != n: errors.append(f"{q['id']}: needs {n} different choices")
    if not 0 <= q["answer"] < len(q["choices"]): errors.append(f"{q['id']}: bad answer")
    if not q.get("why"): errors.append(f"{q['id']}: missing why")

def kana_ok(where, s):
    if KANJI.search(s): errors.append(f"{where}: kanji in kana line: {s}")

for f in sorted(repo.glob("data/n[345]/reading/*.json")):
    d = json.load(open(f, encoding="utf-8"))
    for p in d["passages"]:
        counts["passages"] += 1
        if not (len(p["text"]) == len(p["kana"]) == len(p["en"])): errors.append(f"{p['id']}: text/kana/en line counts differ")
        for s in p["kana"]: kana_ok(p["id"], s)
        if p["type"] == "text-grammar":
            for i in range(1, len(p["questions"]) + 1):
                if f"［{i}］".translate(str.maketrans("0123456789", "０１２３４５６７８９")) not in "".join(p["text"]): errors.append(f"{p['id']}: blank ［{i}］ missing in text")
        for q in p["questions"]:
            counts["reading questions"] += 1
            check_q(q, 4); mix(q)
    if shuffle: f.write_text(json.dumps(d, ensure_ascii=False, indent=1), encoding="utf-8")

for f in sorted(repo.glob("data/n[345]/listening/*.json")):
    d = json.load(open(f, encoding="utf-8"))
    for it in d["items"]:
        counts["listening items"] += 1
        n = 4 if it["type"] in ("task", "point", "summary") else 3
        check_q(it, n); mix(it)
        for line in it["script"]:
            kana_ok(it["id"], line["kana"])
            if line["speaker"] not in ("M", "F", "N"): errors.append(f"{it['id']}: unknown speaker {line['speaker']}")
        for k in ("intro", "question", "situation"):
            if k in it: kana_ok(it["id"], it[k]["kana"])
        if it["type"] in ("task", "point") and not (it.get("intro") and it.get("question")): errors.append(f"{it['id']}: task/point need intro and question")
        if it["type"] == "expression" and not it.get("situation"): errors.append(f"{it['id']}: expression needs situation")
        if it["type"] == "response" and len(it["script"]) != 1: errors.append(f"{it['id']}: response needs exactly one line")
    if shuffle: f.write_text(json.dumps(d, ensure_ascii=False, indent=1), encoding="utf-8")

print(counts)
print("\n".join(errors) or "OK")
sys.exit(1 if errors else 0)

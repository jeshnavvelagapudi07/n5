"""Rewrite data/n5/tests/*.json: one question per line, and shuffle choice/piece
order deterministically (seeded by question id) so the answer isn't always first.
Safe to run repeatedly: questions marked "shuffled": true are left alone.

usage: python3 -I tools/format_tests.py [repo dir] [n5|n4]
"""
import json, random, sys, pathlib
repo = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else ".")
LEVEL = sys.argv[2] if len(sys.argv) > 2 else "n5"
for f in sorted((repo / f"data/{LEVEL}/tests").glob("lesson-*.json")):
    d = json.load(open(f, encoding="utf-8"))
    for q in d["questions"]:
        if q.get("shuffled"):
            continue
        rng = random.Random(q["id"])
        if q["type"] in ("grammar", "vocab"):
            right = q["choices"][q["answer"]]
            rng.shuffle(q["choices"])
            q["answer"] = q["choices"].index(right)
        elif q["type"] == "order":
            sentence = [q["pieces"][i] for i in q["order"]]
            idx = list(range(4))
            rng.shuffle(idx)
            q["pieces"] = [q["pieces"][i] for i in idx]
            new_pos = {old: new for new, old in enumerate(idx)}
            q["order"] = [new_pos[i] for i in q["order"]]
            assert [q["pieces"][i] for i in q["order"]] == sentence
        q["shuffled"] = True
    lines = ",\n".join("  " + json.dumps(q, ensure_ascii=False) for q in d["questions"])
    f.write_text(f'{{\n "lesson": {d["lesson"]},\n "questions": [\n{lines}\n ]\n}}\n', encoding="utf-8")
print("formatted")

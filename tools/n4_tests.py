"""Build data/n4/tests/lesson-NN.json from the question sources in tools/n4tests/lNN.py.

Each source file defines Q = [...] with
  G(points, "sentence with （　）", ["right", "wrong", "wrong", "wrong"], "why")   # grammar fill-in
  O(points, "before", ["piece1", "piece2", "piece3", "piece4"], star, "after", "why")  # ★ sentence order
points are grammar numbers in this lesson (1 → n4-lNN-g1) or full ids from earlier lessons.
Choices and pieces are written in the right order here; tools/format_tests.py shuffles them.

usage: python3 -I tools/n4_tests.py [repo dir]   then   python3 -I tools/format_tests.py . n4
"""
import json, sys, pathlib, runpy

repo = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else ".")
src = pathlib.Path(__file__).parent / "n4tests"
out = repo / "data" / "n4" / "tests"; out.mkdir(parents=True, exist_ok=True)

def G(points, q, choices, why):
    return {"type": "grammar", "points": points, "q": q, "choices": choices, "answer": 0, "why": why}

def O(points, before, pieces, star, after, why):
    blanks = ["★" if i == star else "＿＿" for i in range(4)]
    q = (before + " " if before else "") + " ".join(blanks) + after
    return {"type": "order", "points": points, "q": q, "pieces": pieces, "order": [0, 1, 2, 3], "star": star, "why": why}

total = 0
for f in sorted(src.glob("l*.py")):
    n = int(f.stem[1:])
    qs = runpy.run_path(str(f), init_globals={"G": G, "O": O})["Q"]
    done = []
    for i, q in enumerate(qs, 1):
        q = dict(q)
        pts = q.pop("points")
        q["grammar"] = [p if isinstance(p, str) else f"n4-l{n}-g{p}" for p in (pts if isinstance(pts, list) else [pts])]
        done.append({"id": f"n4-l{n}-q{i}", "type": q.pop("type"), "grammar": q.pop("grammar"), **q})
    old = out / f"lesson-{n:02d}.json"
    if old.exists():  # keep the shuffled order of questions that didn't change
        prev = {(p["q"], p["why"]): p for p in json.load(open(old, encoding="utf-8"))["questions"]}
        done = [prev.get((q["q"], q["why"]), q) if prev.get((q["q"], q["why"]), {}).get("id") == q["id"] else q for q in done]
        done.extend(q for q in prev.values() if q.get("practice"))
    json.dump({"lesson": n, "questions": done}, open(old, "w", encoding="utf-8"), ensure_ascii=False)
    total += len(done)
print(total, "questions")

"""Build lesson tests from tools/n3tests/lNN.py with a stable shuffle.

Use python3 -I tools/n3_tests.py [repo dir]. G takes the correct answer first.
O takes the fragments in reading order and a zero-based star position.
"""
import json
import pathlib
import random
import runpy
import sys


def G(point, q, choices, why):
    return dict(type="grammar", point=point, q=q, choices=choices, why=why)


def O(point, before, pieces, star, after, why):
    blanks = ["★" if i == star else "＿＿" for i in range(4)]
    q = ((before + " ") if before else "") + " ".join(blanks) + after
    return dict(type="order", point=point, q=q, pieces=pieces, star=star, why=why)


def build(source, out):
    lesson = int(source.stem[1:])
    qs = runpy.run_path(str(source), init_globals={"G": G, "O": O})["Q"]
    questions = []
    for i, q in enumerate(qs, 1):
        qid = f"n3-l{lesson}-q{i}"
        point = q.pop("point")
        q = {"id": qid, "grammar": [f"n3-l{lesson}-g{point}"], **q}
        field = "pieces" if q["type"] == "order" else "choices"
        items = q[field]
        if len(items) != 4 or len(set(items)) != 4:
            raise ValueError(f"{qid} needs four different options")
        shuffled = items.copy()
        rng = random.Random(qid)
        rng.shuffle(shuffled)
        if field == "pieces":
            while shuffled == items:
                rng.shuffle(shuffled)
            q["order"] = [shuffled.index(piece) for piece in items]
        else:
            q["answer"] = shuffled.index(items[0])
        q[field] = shuffled
        q["shuffled"] = True
        questions.append(json.dumps(q, ensure_ascii=False))
    bank = out / f"lesson-{lesson}.json"
    if bank.exists():
        questions.extend(json.dumps(q, ensure_ascii=False) for q in json.loads(bank.read_text())["questions"] if q.get("practice"))
    body = ",\n  ".join(questions)
    output = f'{{\n "lesson": {lesson},\n "questions": [\n  {body}\n ]\n}}\n'
    (out / f"lesson-{lesson}.json").write_text(output, encoding="utf-8")
    return len(questions)


if __name__ == "__main__":
    repo = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else ".")
    out = repo / "data/n3/tests"
    out.mkdir(parents=True, exist_ok=True)
    sources = pathlib.Path(__file__).parent / "n3tests"
    print(sum(build(f, out) for f in sorted(sources.glob("l*.py"))), "questions")

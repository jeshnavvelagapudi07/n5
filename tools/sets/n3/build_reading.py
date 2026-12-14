"""Build N3 reading and vocabulary question sets from original sources.

Run python3 -I tools/sets/n3/build_reading.py. In reading/*.txt, # introduces
a passage, followed by Japanese|kana|translation lines, then questions
?prompt|correct|distractor|distractor|distractor|explanation. In vocab.txt
each # introduces a pool and *...* marks text to underline. A row ends with
five kana fields for the prompt and choices. Keep the order stable for IDs.
"""
import json
from pathlib import Path
import random
import re

HERE = Path(__file__).resolve().parent
OUT = HERE.parents[2] / "data/n3"
MOCK = [("text-grammar", 5), *(("short", 1),) * 4, ("mid", 3), ("mid", 3),
        ("long", 4), ("info", 2)]
CHECKPOINT = [("text-grammar", 5), ("short", 1), ("short", 1), ("mid", 2), ("info", 1)]


def write(path, data):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(data, ensure_ascii=False, indent=1), encoding="utf-8")


def question(qid, row, shuffle=True):
    prompt, *choices, why = row
    assert all(row) and len(choices) == len(set(choices)) == 4, qid
    right = choices[0]
    if shuffle:
        random.Random(qid).shuffle(choices)
    return dict(id=qid, q=prompt, choices=choices, answer=choices.index(right), why=why)


def reading(name, prefix, upto, spec):
    passages = []
    for line in (HERE / "reading" / f"{name}.txt").read_text(encoding="utf-8").splitlines():
        if line.startswith("# "):
            kind, title = line[2:].split(" ", 1)
            pid = f"n3-{prefix}-r{len(passages) + 1}"
            qs = []
            p = dict(id=pid, type=kind, title=title, text=[], kana=[], en=[], questions=qs)
            passages.append(p)
        elif line.startswith("?"):
            q = question(f"{pid}-q{len(qs) + 1}", line[1:].split("|"))
            qs.append(dict(q, shuffled=True))
        elif line:
            ja, kana, en = line.split("|")
            assert ja and kana and en and not re.search(r"[一-鿿々]", kana), pid
            p["text"].append(ja)
            p["kana"].append(kana)
            p["en"].append(en)
    assert [(p["type"], len(p["questions"])) for p in passages] == spec, name
    for p in passages:
        assert p["text"], p["id"]
        if p["type"] == "text-grammar":
            gaps = [q["q"] for q in p["questions"]]
            for key in ("text", "kana"):
                assert re.findall(r"［.］", "".join(p[key])) == gaps, p["id"]
    target = OUT / "reading" / f"{name}.json"
    if target.exists():
        passages.extend(p for p in json.loads(target.read_text())["passages"] if p.get("practice"))
    write(target, dict(set=name, uptoLesson=upto, passages=passages))


def vocabulary():
    pools = {"context": [], "paraphrase": [], "usage": []}
    for line in (HERE / "reading/vocab.txt").read_text(encoding="utf-8").splitlines():
        if line.startswith("# "):
            kind = line[2:]
            pool = pools[kind]
        elif line:
            fields = line.split("|")
            q = question(f"n3-v{kind[0]}{len(pool) + 1}", fields[:6], shuffle=False)
            kana, *choices = fields[6:]
            assert len(choices) == 4 and not re.search(r"[一-鿿々]", "".join(fields[6:])), q["id"]
            if kind == "usage":
                q["word"] = q.pop("q")
            elif kind == "paraphrase":
                _, q["u"], _ = q["q"].split("*")
                q["q"] = q["q"].replace("*", "")
            else:
                assert q["q"].count("（　）") == 1, q["id"]
            k = "word" if kind == "usage" else "q"
            q["kana"] = {k: kana.replace("*", ""), "choices": choices}
            pool.append(q)
    assert [len(p) for p in pools.values()] == [55, 25, 25]
    write(OUT / "vocab-questions.json", {
        "about": "Original N3 practice. Each mock has 11 context, 5 paraphrase and 5 usage questions. The exam shuffles the choices.",
        **pools,
    })


if __name__ == "__main__":
    for n in range(1, 6):
        reading(f"mock-{n}", f"mock{n}", 75, MOCK)
        reading(f"checkpoint-{10 + n}", f"cp{10 + n}", 50 + 5 * n, CHECKPOINT)
    vocabulary()

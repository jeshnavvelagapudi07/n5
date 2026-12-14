"""Build the intermediate kana-only display table with fugashi and unidic-lite."""
import json
import re
import runpy
from pathlib import Path

base = Path("data/n3")
convert = runpy.run_path("tools/sets/n3/build_listening.py")["kana"]
strings, tests = {}, {}


def read(path):
    return json.loads(path.read_text(encoding="utf-8"))


def kana(s):
    return re.sub(r"[ぁ-ヿ一-鿿々]+", lambda m: convert(m[0]), s)


def add(*lines):
    for s in lines:
        if re.search("[一-鿿々]", s):
            strings[s] = kana(s)


def question(q):
    tests[q["id"]] = {k: [kana(c) for c in v] if isinstance(v, list) else kana(v)
                      for k, v in q.items() if k in ("q", "choices", "pieces", "why")}


for lesson in read(base / "lessons.json"):
    for g in lesson["grammar"]:
        add(g["pattern"], g["function"])
    filename = f"lesson-{lesson['id']}.json"
    for p in read(base / "grammar" / filename)["points"]:
        add(p["pattern"], p["title"], p["formation"], p["explanation"], *p["notes"])
    for q in read(base / "tests" / filename)["questions"]:
        question(q)
    sentences = base / "sentences" / filename
    if sentences.exists():  # fill-in sentences are written with kanji; kana mode shows these readings
        for q in read(sentences)["questions"]:
            add(q["q"])
for path in sorted(base.glob("reading/*.json")):
    for passage in read(path)["passages"]:
        add(passage["title"])
        for q in passage["questions"]:
            question(q)
for path in sorted(base.glob("listening/*.json")):
    for item in read(path)["items"]:
        question(item)
(base / "kana.json").write_text(json.dumps(dict(strings=strings, tests=tests), ensure_ascii=False, indent=1)+"\n", encoding="utf-8")

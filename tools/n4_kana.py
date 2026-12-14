"""Build the N4 kana-mode test and checkpoint table with fugashi and unidic-lite."""
import json
import runpy
from pathlib import Path

base = Path("data/n4")
convert = runpy.run_path("tools/sets/n3/build_listening.py")["kana"]

def kana(text):
    for word, reading in [("十分ほど", "じゅっぷんほど"), ("今日", "きょう"), ("昨日", "きのう"),
                          ("明日", "あした"), ("五人", "ごにん"), ("三日", "みっか"),
                          ("一週間", "いっしゅうかん"), ("一行", "いちぎょう"), ("一人", "ひとり")]:
        text = text.replace(word, reading)
    return convert(text)

def questions():
    for path in sorted(base.glob("tests/*.json")):
        yield from json.loads(path.read_text())["questions"]
    for path in sorted(base.glob("reading/*.json")):
        for passage in json.loads(path.read_text())["passages"]:
            yield from passage["questions"]
    for path in sorted(base.glob("listening/*.json")):
        yield from json.loads(path.read_text())["items"]

tests = {}
for q in questions():
    tests[q["id"]] = {key: [kana(c) for c in v] if isinstance(v, list) else kana(v)
                      for key, v in q.items() if key in ("q", "choices", "pieces", "why")}
(base / "kana.json").write_text(json.dumps({"strings": {}, "tests": tests}, ensure_ascii=False, indent=1) + "\n")

"""Validate supplemental questions separately from the fixed 40-question tests."""
import json
import re
from pathlib import Path
from collections import defaultdict

def read(path):
    return json.loads(path.read_text(encoding="utf-8"))

pools = defaultdict(set)
# Surface forms by earliest lesson, including conjugations, particles and names.
forms = {form: int(n) for n, words in read(Path("tools/review-forms.json")).items() for form in words}
width = max(map(len, forms))

def check_level(text, lesson, qid):
    ends = {0}
    for i in range(len(text)):
        if i in ends:
            for j in range(i+1, min(len(text), i+width)+1):
                if forms.get(text[i:j], 100) <= lesson:
                    ends.add(j)
    assert len(text) in ends, (qid, text[max(ends):])

ids = set()
for level in ("n5", "n4", "n3"):
    root = Path("data", level)
    lessons = {p["id"]: d["lesson"] for f in (root/"grammar").glob("lesson-*.json")
               for d in [read(f)] for p in d["points"]}
    for path in (root/"tests").glob("lesson-*.json"):
        for t in read(path)["questions"]:
            if t["type"] == "grammar":
                for key in t["grammar"]:
                    if lessons.get(key) == int(path.stem[-2:]):
                        pools[key].add("".join(t["q"].split()))
    for t in read(root/"grammar-reviews.json"):
        key, = t["grammar"]
        qid = t["id"]
        assert key in lessons and qid.startswith(key+"-review") and qid not in ids, qid
        ids.add(qid)
        check_level(t["q"].replace("（　）", t["choices"][t["answer"]]), lessons[key], qid)
        assert t["type"] == "grammar" and t["why"] and t["answer"] in range(4), qid
        for item in [t, t["kana"]]:
            assert item["q"].count("（　）") == 1 and len(set(item["choices"])) == len(item["choices"]) == 4, qid
            scripts = [bool(re.search("[一-鿿]", c)) for c in item["choices"]]
            assert scripts.count(scripts[t["answer"]]) > 1, qid
        prompt = "".join(t["q"].split())
        assert prompt not in pools[key], qid
        pools[key].add(prompt)
    for key in lessons:
        assert len(pools[key]) >= 6, (key, len(pools[key]))
print("Grammar reviews checked:", len(pools), "points and", len(ids), "supplemental questions")

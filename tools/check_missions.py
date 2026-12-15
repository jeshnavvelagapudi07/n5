"""Check authored lines against reviewed forms and real lesson IDs."""
from pathlib import Path
import json

def read(p):
    return json.loads(Path(p).read_text())

forms = {word: int(n) for n, words in read("tools/mission-forms.json").items() for word in words}
words = {w["id"]: d["lesson"] for p in Path("data").glob("n?/vocab/lesson-*.json")
         for d in [read(p)] for w in d["words"]}
missions = read("data/missions.json")
assert len(missions) == len({m["id"] for m in missions}) == 30
for lv, limit in [("n5",25), ("n4",50), ("n3",75)]:
    items = [m for m in missions if m["level"] == lv]
    assert len(items) == 10
    for m in items:
        n = m["after"]
        assert limit-25 < n <= limit and 2 <= len(m["goals"]) <= 4
        assert 5 <= len(set(m["useful"])) <= 8 and all(words[w] <= n for w in m["useful"]), m["id"]
        assert m["opening_ja"] == m["dialogue"][0] and len(m["dialogue"]) >= 4
        for line in m["dialogue"]:
            ends = {0}
            for i in range(len(line)):
                if i in ends:
                    ends.update(j for j in range(i+1,len(line)+1) if forms.get(line[i:j], 100) <= n)
            assert len(line) in ends, (m["id"],line)
            assert n >= 50 or not any(x in line for x in ("いただけませんか","てしまいました","いっぽうで"))
print("Checked 30 missions and their dialogues")

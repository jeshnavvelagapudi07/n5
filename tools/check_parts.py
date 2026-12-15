"""Validate the component index and English memory prompts against the course."""
import json
import unicodedata
from pathlib import Path


def read(path):
    return json.loads((Path("data") / path).read_text(encoding="utf8"))


data = read("kanji-parts.json")
entries = data["entries"]
known = set(data["parts"])
kanji = {k["char"]: k for lv in ("n5", "n4", "n3") for k in read(f"{lv}/kanji.json")}
assert set(entries) == set(kanji)
assert known == {p for e in entries.values() for p in e["parts"]}
assert all(len(p) == 1 and (p == "マ" or unicodedata.name(p).startswith("CJK")) for p in known)
for char, k in kanji.items():
    parts, story = entries[char]["parts"], entries[char]["story"]
    assert parts and len(set(parts)) == len(parts) and set(parts) <= known, char
    assert story.endswith(".") and len(story) <= 140, char
    assert any(m.lower() in story.lower() for m in k["meanings"]), char
print(f"Checked {len(entries)} kanji memory stories and {len(known)} components")

"""Build N3 word lists. Run with Python 3, pykakasi 2.3.0 and the path to
scriptin/jmdict-simplified jmdict-eng-3.6.2.json (2026-12-08). The TSV fixes
lesson, spelling, reading, JMdict entry ID and zero-based sense for each word.
"""
import json
import sys
from pathlib import Path
import pykakasi

romaji = pykakasi.kakasi()
out = Path("data/n3/vocab")
out.mkdir(parents=True, exist_ok=True)
source = Path("tools/n3_words.tsv").read_text(encoding="utf-8").splitlines()
groups = {n: [] for n in range(51, 76)}
ids = set()
for row in source:
    lesson, form, reading, entry, sense = row.split("\t")
    assert entry not in ids
    ids.add(entry)
    groups[int(lesson)].append((form, reading, entry, int(sense)))
for f in Path("data").glob("n[45]/vocab/lesson-*.json"):
    for w in json.loads(f.read_text())["words"]:
        assert str(w.get("jmdict")) not in ids
dictionary = {w["id"]: w for w in json.loads(Path(sys.argv[1]).read_text(encoding="utf-8"))["words"] if w["id"] in ids}
doc = ["# N3 vocabulary", "", "Meanings adapted from JMdict, © EDRDG, CC BY-SA 4.0. See [credits](../ATTRIBUTION.md)."]
for n, group in groups.items():
    words = []
    doc += ["", f"## Lesson {n}", "", "| Part | Word | Reading | Meaning |", "| --- | --- | --- | --- |"]
    for i, (form, reading, entry, index) in enumerate(group):
        item = dictionary[entry]
        assert any(k["text"] == reading for k in item["kana"])
        sense = item["sense"][index]
        tags = sense["partOfSpeech"]
        kind = "verb" if any(t.startswith(("v1", "v5", "vk")) for t in tags) else "i-adjective" if "adj-i" in tags else "na-adjective" if "adj-na" in tags else "adverb" if "adv" in tags else "expression" if "exp" in tags else "noun"
        meaning = "; ".join(g["text"] for g in sense["gloss"][:3])
        part = 1 + 4*i//len(group)
        words.append(dict(id=f"n3-l{n}-v{i+1}", part=part, kanji=form if form != reading else None,
                          kana=reading, romaji="".join(s["hepburn"] for s in romaji.convert(reading)),
                          meaning=meaning, type=kind, meaningSource="jmdict", jmdict=entry))
        doc.append(f"| {part} | {form} | {reading} | {meaning} |")
    (out / f"lesson-{n}.json").write_text(json.dumps(dict(lesson=n, parts=4, words=words), ensure_ascii=False, indent=1)+"\n", encoding="utf-8")
Path("docs/n3-vocabulary.md").write_text("\n".join(doc)+"\n", encoding="utf-8")
print(len(ids), "words")

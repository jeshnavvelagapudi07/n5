"""Generate N3 listening sets from listening/*.txt, keeping IDs and spoken choice order stable.
See listening/README.md for dependencies, input format and recording commands.
"""
import json
import random
import re
import sys
from pathlib import Path

import fugashi

HERE = Path(__file__).resolve().parent
OUT = HERE.parents[2] / "data/n3/listening"
TAGGER = fugashi.Tagger()
KANJI = re.compile("[一-鿿々]")
TYPES = ("task", "point", "summary", "expression", "response")


FIXES = {"わたくし": "わたし", "なんを": "なにを", "なんが": "なにが", "なんも": "なにも", "にっぽん": "にほん",
         "こんにちちゅう": "きょうじゅう", "いちにちちゅう": "いちにちじゅう", "せかいちゅう": "せかいじゅう",
         # found by the AivisSpeech reading check, 2026-12-14
         "いちかげつ": "いっかげつ", "いちかい": "いっかい", "ふたかしか": "ふつかしか", "さんぶん": "さんぷん",
         "なんふんご": "なんぷんご", "じゅうこも": "じゅっこも", "せんたくぶつ": "せんたくもの", "きょうのまえで": "かがみのまえで",
         "いつにつく": "なんじにつく", "しじょうに": "いちばに", "きざはし": "かい", "このごで": "このあとで",
         "おちちさん": "おとうさん", "いちどやに": "いちどいえに", "にちようひ": "にちようび", "ちょっとでもつらい": "ちょっとでもからい",
         "ぜんぜんつらくない": "ぜんぜんからくない", "よるきゅうじ": "よるくじ", "なんぽん": "なんぼん", "よんかも": "よっかも",
         "おこなったこと": "いったこと", "しゅをわけて": "たねをわけて"}


def kana(ja):
    pieces = []
    for word in TAGGER(ja):
        reading = word.feature.kana if KANJI.search(word.surface) else None
        pieces.append("".join(chr(ord(c) - 96) if "ァ" <= c <= "ヶ" else c for c in reading)
                      if reading else word.surface)
    result = "".join(pieces)
    # unidic-lite's readings that are wrong in everyday Japanese (私→わたくし, 何を→なんを, 日本→にっぽん …)
    for bad, good in FIXES.items():
        result = result.replace(bad, good)
    assert not KANJI.search(result), (ja, result)
    return result


def line(ja):
    return {"ja": ja, "kana": kana(ja)}


def item(qid, kind, row):
    q = dict(id=qid, type=kind, script=[])
    *fields, why = row.split("|")
    n = 3 if kind in ("expression", "response") else 4
    fields, choices = fields[:-n], fields[-n:]
    assert all(choices) and len(set(choices)) == n and why, qid
    if kind == "expression":
        situation, en = fields
        q["situation"] = dict(**line(situation + "何と言いますか。"), en=en)
    else:
        if kind == "response":
            script, = fields
            assert "/" not in script, qid
        else:
            intro, question, script = fields
            # Summary comprehension asks its question only after the passage.
            q["intro"] = line(intro if kind == "summary" else intro + question)
            q["question"] = line(question)
        for turn in script.split("/"):
            assert turn[0] in "FM" and len(turn) > 1, qid
            q["script"].append(dict(speaker=turn[0], **line(turn[1:])))
    right = choices[0]
    random.Random(qid).shuffle(choices)
    q.update(choices=choices, answer=choices.index(right), why=why, shuffled=True)
    return q


def generate(src):
    name = src.stem
    prefix = name.replace("checkpoint", "cp").replace("-", "")
    mock = prefix.startswith("mock")
    upto = 75 if mock else int(prefix[2:]) * 5
    items = []
    for row in src.read_text(encoding="utf-8").splitlines():
        if row.startswith("# "):
            kind = row[2:]
            assert kind in TYPES, row
        elif row:
            items.append(item(f"n3-{prefix}-l{len(items)+1}", kind, row))
    counts = (6, 6, 3, 4, 9) if mock else (2, 2, 1, 1, 3)
    assert [q["type"] for q in items] == [t for t, n in zip(TYPES, counts) for _ in range(n)], name
    OUT.mkdir(parents=True, exist_ok=True)
    data = {"set": name, "uptoLesson": upto, "items": items}
    (OUT / src.name.replace(".txt", ".json")).write_text(json.dumps(data, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print(name, len(items), "listening items")


if __name__ == "__main__":
    for path in sorted((HERE / "listening").glob("*.txt")):
        if len(sys.argv) == 1 or path.stem in sys.argv[1:]:
            generate(path)

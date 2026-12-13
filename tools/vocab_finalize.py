"""Merge automatic JMdict meanings with hand-written ones; write one file per lesson.

usage: python3 -I finalize.py <vocab_raw.json> <unmatched.txt> <out dir>
The level (n5 or n4) is the out dir's parent folder name (data/n4/vocab -> n4).
"""
import json, math, sys, pathlib, collections
sys.path.insert(0, str(pathlib.Path(__file__).parent))
out = pathlib.Path(sys.argv[3])
LEVEL = out.parent.name
if LEVEL == "n4":
    from vocab_manual_n4 import M, DROP
else:
    from vocab_manual import M, DROP

raw = json.load(open(sys.argv[1], encoding="utf-8"))
unmatched = {l.split("\t")[0] for l in open(sys.argv[2], encoding="utf-8").read().splitlines() if l}
missing = unmatched - set(M) - DROP
assert not missing, missing
out.mkdir(parents=True, exist_ok=True)

def simple_pos(p):
    p = p or []
    for pre, name in (("v", "verb"), ("adj-i", "i-adj"), ("adj-na", "na-adj"), ("adv", "adverb"),
                      ("exp", "phrase"), ("int", "interjection"), ("pn", "pronoun"), ("ctr", "counter"),
                      ("suf", "suffix"), ("pref", "prefix"), ("n", "noun"), ("conj", "conjunction"),
                      ("prt", "particle"), ("adj-pn", "pre-noun adj")):
        if any(x == pre or x.startswith(pre + "-") or (pre == "v" and x.startswith("v")) for x in p):
            return name
    return p[0] if p else None

lessons = collections.defaultdict(list)
for x in raw:
    if x["id"] in DROP:
        continue
    if x["id"] in M:
        typ, meaning = M[x["id"]]
        src = "own"
    else:
        pos = x["pos"] or []
        if not (x["kana"] or "").split("［")[0].rstrip("。").endswith("ます"):
            pos = [p for p in pos if not p.startswith("v")] or pos  # 会話 is a noun here, not かいわする
        meaning, typ, src = x["meaning"], simple_pos(pos), "jmdict"
    # na-adjectives and します words: make type obvious from the book's notation
    if "［な］" in (x["kana"] or "") and typ == "noun":
        typ = "na-adj"
    if (x["kana"] or "").split("［")[0].endswith("ます"):
        typ = "verb"
    lessons[x["lesson"]].append({
        "kanji": x["kanji"], "kana": x["kana"], "romaji": x["romaji"],
        "meaning": meaning, "type": typ, "meaningSource": src, "jmdict": x["jmdict"] if src == "jmdict" else None,
    })

summary = {}
for l, words in sorted(lessons.items()):
    parts = max(1, math.ceil(len(words) / 12))
    size = math.ceil(len(words) / parts)
    for n, w in enumerate(words):
        w["id"] = f"{LEVEL}-l{l}-v{n+1}"
        w["part"] = n // size + 1
    words = [{k: w[k] for k in ("id", "part", "kanji", "kana", "romaji", "meaning", "type", "meaningSource", "jmdict")} for w in words]
    json.dump({"lesson": l, "parts": parts, "words": words},
              open(out / f"lesson-{l:02d}.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    summary[l] = (len(words), parts)
print(summary, sum(c for c, _ in summary.values()))

# Human-readable copy for browsing on GitHub
BOOK = "*Minna no Nihongo Shokyu II* lessons 26–50" if LEVEL == "n4" else "*Minna no Nihongo Shokyu I* lessons 1–25"
md = [f"# {LEVEL.upper()} vocabulary — lesson by lesson", "",
      f"Word lists follow {BOOK} in the book's order, split into parts of about 12 words.",
      "Meanings come from [JMdict](https://www.edrdg.org/jmdict/j_jmdict.html) (CC BY-SA 4.0), except those marked ✎, which we wrote ourselves.",
      f"Generated from `data/{LEVEL}/vocab/` by `tools/vocab_finalize.py` — don't edit by hand.", ""]
for l, (count, parts) in sorted(summary.items()):
    d = json.load(open(out / f"lesson-{l:02d}.json", encoding="utf-8"))
    md += [f"## Lesson {l} — {count} words", ""]
    for p in range(1, parts + 1):
        md += [f"### Part {p}", "", "| Kanji | Kana | Meaning | Type |", "|---|---|---|---|"]
        for w in d["words"]:
            if w["part"] == p:
                mark = " ✎" if w["meaningSource"] == "own" else ""
                md.append(f"| {w['kanji'] or ''} | {w['kana']} | {w['meaning'].replace('|', '/')}{mark} | {w['type'] or ''} |")
        md.append("")
(out.parent.parent.parent / "docs" / f"{LEVEL}-vocabulary.md").write_text("\n".join(md), encoding="utf-8")

"""Build the N3 kanji list with KANJIDIC readings and course vocabulary examples.

Run python3 -I tools/n3_kanji.py /path/to/kanji-data from the repo root.
Use kanji.json from https://github.com/davidluzgouveia/kanji-data (see ATTRIBUTION.md).
The level grouping is a study list, not a list published by the JLPT.
Rerunning without --reassign retains the lesson and order of previously published characters.
"""
import argparse
import json
import subprocess
import sys
from collections import Counter, defaultdict
from pathlib import Path

N3 = Path("data/n3")
OUT = N3 / "kanji.json"
LESSONS = range(51, 76)


def read(path):
    return json.loads(path.read_text(encoding="utf-8"))


def assign(kd):
    taught = {item["char"] for lv in ("n5", "n4") for item in read(Path("data") / lv / "kanji.json")}
    uses = defaultdict(list)
    freq = Counter()
    for n in LESSONS:
        for word in read(N3 / f"vocab/lesson-{n}.json")["words"]:
            for char in dict.fromkeys(word["kanji"] or ""):
                if char in kd and char not in taught:
                    freq[char] += 1
                    if n not in uses[char]:
                        uses[char].append(n)
    core = [ch for ch in kd if ch not in taught and kd[ch].get("jlpt_new") == 3]
    # Finish the set with frequent kanji from the actual course vocabulary.
    extra = sorted((ch for ch in freq if ch not in core and kd[ch]["meanings"]),
                   key=lambda ch: (-freq[ch], kd[ch]["freq"] or 9999, ch))
    selected = core + extra[:370-len(core)]
    # Place characters with few possible lessons first. Use the first matching
    # lesson with space. Reserve unused characters to balance the lightest units.
    loads = Counter()
    assigned = {}
    for ch in sorted(selected, key=lambda ch: (len(uses[ch]) or 999, uses[ch][:1])):
        matches = [n for n in uses[ch] if loads[n] < 17]
        n = matches[0] if matches else min(LESSONS, key=lambda i: (loads[i], i))
        assigned[ch] = n
        loads[n] += 1
    return [(ch, assigned[ch], "core" if ch in core else "extra")
            for ch in sorted(selected, key=assigned.get)]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("dictionary", type=Path)
    parser.add_argument("--reassign", action="store_true", help="Recompute the initial mapping before release")
    args = parser.parse_args()
    kd = read(args.dictionary / "kanji.json")
    entries = ([(k["char"], k["lesson"], k["list"]) for k in read(OUT)]
               if OUT.exists() and not args.reassign else assign(kd))
    kanji = []
    for ch, lesson, group in entries:
        v = kd[ch]
        kanji.append({"char": ch, "lesson": lesson, "list": group, "strokes": v["strokes"],
                      "meanings": [m for m in v["meanings"] if "radical" not in m.lower()][:4],
                      "on": v["readings_on"], "kun": v["readings_kun"], "examples": []})
    assert len(kanji) == 370 and set(k["lesson"] for k in kanji) == set(LESSONS)
    OUT.write_text(json.dumps(kanji, ensure_ascii=False, indent=2), encoding="utf-8")
    subprocess.run([sys.executable, "-I", "tools/kanji_examples.py", ".", "n3"], check=True)


if __name__ == "__main__":
    main()

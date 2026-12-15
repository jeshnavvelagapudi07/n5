"""Check the reading index and each story against its lesson and recorded track."""
import json
import re
from pathlib import Path

def load(path):
    return Path(path).read_text(encoding="utf-8")

def check(ok, context):
    if not ok:
        raise ValueError(context)

# Reviewed surface forms grouped by earliest lesson, including inflections,
# counters, particles, names and alternate spellings. Unknown forms fail closed.
forms = {form: int(n) for n, words in json.loads(load("tools/story-forms.json")).items() for form in words}
width = max(map(len, forms))
patterns = {14: "てください", 18: "ことができ", 21: "と思いま", 23: "とき、", 25: "たら、", 36: "ようになった", 40: "かどうか", 43: "そうに見える", 47: "そうだ。"}

def check_text(text, after, where):
    for lesson, pattern in patterns.items():
        check(after >= lesson or pattern not in text, f"{where} grammar {pattern} needs lesson {lesson}")
    # A compound or an inflection can have several valid divisions.
    ends = {0}
    for i in range(len(text)):
        if i not in ends:
            continue
        for j in range(i + 1, min(len(text), i + width) + 1):
            if forms.get(text[i:j], 100) <= after:
                ends.add(j)
    check(len(text) in ends, f"{where} unknown or later form near {text[max(ends):max(ends)+14]}")

def main():
    index = json.loads(load("data/stories.json"))
    vocab = {w["id"]: d["lesson"] for path in Path("data").glob("n?/vocab/lesson-*.json")
             for d in [json.loads(load(path))] for w in d["words"]}
    ids, questions = set(), set()
    for level, first, low, high in [("n5", 1, 150, 300), ("n4", 26, 300, 600), ("n3", 51, 600, 1000)]:
        for i in range(1, 16):
            sid = f"{level}-story-{i:02}"
            ids.add(sid)
            s = json.loads(load(f"data/{level}/stories/story-{i:02}.json"))
            meta = next(m for m in index if m["id"] == sid)
            check(s["level"] == level and all(s[k] == v for k,v in meta.items()), sid + " index")
            n = s["after"]
            check(first <= n < first+25 and s["minutes"] > 0 and s["summary_en"], sid + " metadata")
            paragraphs = s["paragraphs"]
            size = sum(len(p["ja"]) for p in paragraphs)
            check(low <= size <= high and size == s["length"], sid + " length")
            check(5 <= len(set(s["words"])) == len(s["words"]) <= 10 and all(vocab[w] <= n for w in s["words"]), sid + " vocabulary")
            for p in [s["title"], *paragraphs]:
                check(p["en"] and p["ja"] and p["kana"] and not re.search("[一-鿿]", p["kana"]), sid + " readings")
                check_text(p["ja"], n, sid)
            check(3 <= len(s["questions"]) <= 5, sid + " questions")
            for q in s["questions"]:
                check(q["id"] not in questions and q["q"] and q["why"] and q["kana"], sid + " question")
                questions.add(q["id"])
                check(len(set(q["choices"])) == len(q["choices"]) == len(set(q["kanaChoices"])) == 4 and q["answer"] in range(4), q["id"])
                for text in [q["q"], *q["choices"]]:
                    check_text(text, n, q["id"])
            audio = Path(f"audio/stories/{sid}.mp3")
            check(audio.stat().st_size > 16000, sid + " missing narration")
            starts = s["starts"]
            check(len(starts) == len(paragraphs) and sorted(set(starts)) == starts and 0 <= starts[0] < 1 and starts[-1] < audio.stat().st_size/8000, sid + " timing")
    check(len(index) == len(ids) == 45, "reading index size")
    print(f"Reading library checked: {len(ids)} stories, {len(questions)} questions and narration")

if __name__ == "__main__":
    main()

"""Write data/n4/lessons.json (the lesson list the site reads) from what exists so far.

usage: python3 -I tools/n4_lessons.py [repo dir]
Run again after each N4 stage: it picks up grammar files, kanji and checkpoints as they are added.
"""
import json, sys, pathlib

root = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else ".")
d = root / "data" / "n4"
outline = json.load(open(d / "outline.json", encoding="utf-8"))
kanji = json.load(open(d / "kanji.json", encoding="utf-8")) if (d / "kanji.json").exists() else []

lessons = []
for o in outline["lessons"]:
    n = o["id"]
    v = json.load(open(d / "vocab" / f"lesson-{n:02d}.json", encoding="utf-8"))
    gfile = d / "grammar" / f"lesson-{n:02d}.json"
    written = {p["id"] for p in json.load(open(gfile, encoding="utf-8"))["points"]} if gfile.exists() else set()
    cp = (n - 1) // 5 + 1  # checkpoint number after this lesson (6..10)
    lessons.append({
        "id": n, "level": "N4", "theme": o["theme"], "canDo": o["canDo"],
        "vocab": {"count": len(v["words"]), "parts": v["parts"], "file": f"vocab/lesson-{n:02d}.json"},
        "grammar": [{**g, **({"file": f"grammar/lesson-{n:02d}.json"} if g["id"] in written else {})} for g in o["grammar"]],
        "kanji": [x["char"] for x in kanji if x["lesson"] == n],
        "files": [k for k in ("grammar", "tests", "sentences") if (d / k / f"lesson-{n:02d}.json").exists()],
        "checkpointAfter": n % 5 == 0 and (d / "reading" / f"checkpoint-{cp}.json").exists(),
    })
json.dump(lessons, open(d / "lessons.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print(len(lessons), "lessons;", sum(l["vocab"]["count"] for l in lessons), "words;",
      sum(len(l["grammar"]) for l in lessons), "grammar points;", sum(len(l["kanji"]) for l in lessons), "kanji")

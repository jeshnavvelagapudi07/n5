"""Build the N3 course map from its outline and the actual course files.
Run python3 -I tools/n3_lessons.py at the repository root.
"""
import json
from pathlib import Path

ROOT = Path("data/n3")


def load(name):
    return json.loads((ROOT / name).read_text(encoding="utf-8"))


def build():
    lessons = load("outline.json")["lessons"]
    kanji = load("kanji.json")
    for lesson in lessons:
        n = lesson["id"]
        name = f"lesson-{n}.json"
        vocab = load(f"vocab/{name}")
        lesson["vocab"] = {"count": len(vocab["words"]), "parts": vocab["parts"], "file": f"vocab/{name}"}
        lesson["files"] = [kind for kind in ("grammar", "tests", "sentences") if (ROOT / kind / name).is_file()]
        if "grammar" in lesson["files"]:
            points = load(f"grammar/{name}")["points"]
            for g, point in zip(lesson["grammar"], points, strict=True):
                if g["id"] != point["id"] or g["pattern"] != point["pattern"]:
                    raise ValueError(f"Check {g['id']}: {g['pattern']} vs {point['pattern']}")
                g["file"] = f"grammar/{name}"
        lesson["kanji"] = [k["char"] for k in kanji if k["lesson"] == n]
        lesson["checkpointAfter"] = n % 5 == 0 and all(
            (ROOT / kind / f"checkpoint-{n // 5}.json").is_file() for kind in ("reading", "listening"))
    (ROOT / "lessons.json").write_text(json.dumps(lessons, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print(len(lessons), "lessons,", sum(l["vocab"]["count"] for l in lessons), "words,",
          sum(len(l["grammar"]) for l in lessons), "grammar points,", len(kanji), "kanji")


if __name__ == "__main__":
    build()

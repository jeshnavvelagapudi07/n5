import json
import re
from pathlib import Path

ids = set()
for level in ("n5", "n4", "n3"):
    for lesson in json.loads(Path(f"data/{level}/lessons.json").read_text()):
        title = lesson.get("theme", "").strip()
        title = re.sub(r"^lesson\s*\d+\s*[:·-]?\s*", "", title, flags=re.I)
        if not title or re.fullmatch(r"(lesson( goal)?|goal|test|practice|vocabulary|grammar|kanji|review|untitled|lesson test|mixed practice)( \d+)?", title, re.I):
            raise ValueError(f"Lesson {lesson['id']} needs a descriptive title")
        ids.add(lesson["id"])
assert ids == set(range(1,76))
print("Checked 75 lesson titles")

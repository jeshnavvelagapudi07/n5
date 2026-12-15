"""Each recording must match a real example from that lesson."""
from pathlib import Path
import json

lines = json.loads(Path("data/shadow.json").read_text())
assert len(lines) == 75
for i in range(1,76):
    line = lines[str(i)]
    path = Path(f"data/n{5-(i-1)//25}/grammar/lesson-{i:02}.json")
    bank = json.loads(path.read_text())["points"]
    assert any(e["ja"] == line["ja"] and e["kana"] == line["kana"] for g in bank for e in g["examples"]), i
    assert Path(f"audio/shadow/{i}.mp3").stat().st_size > 5000, i
print("75 pronunciation recordings matched to course examples")

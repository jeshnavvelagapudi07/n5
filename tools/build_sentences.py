"""Build data/n5|n4|n3/sentences/lesson-XX.json from tools/sentences/*.txt and check them.

N5 lines are in l*.txt, N4 lines in n4-*.txt and N3 lines in n3-*.txt (the word id says which level).

Line format: word-id | sentence with （　） | answer | wrong1 | wrong2 | wrong3 | English
Run: python3 -I tools/build_sentences.py
"""
import json, re, sys, pathlib
ROOT = pathlib.Path(__file__).resolve().parent.parent
words = {}
for f in sorted(ROOT.glob("data/n[345]/vocab/lesson-*.json")):
    for w in json.loads(f.read_text())["words"]:
        words[w["id"]] = w
KANJI = re.compile(r"[一-鿿]")
norm = lambda s: re.sub(r"[\s～〜－\-［］\[\]（）()。、？]", "", s)
by_lesson, errors, warnings, seen = {}, [], [], set()
for f in sorted((ROOT / "tools/sentences").glob("*.txt")):
    for n, line in enumerate(f.read_text().splitlines(), 1):
        if not line.strip() or line.startswith("#"):
            continue
        parts = [p.strip() for p in line.split("|")]
        where = f"{f.name}:{n}"
        if len(parts) != 7:
            errors.append(f"{where}: expected 7 fields, got {len(parts)}"); continue
        wid, q, ans, *wrong, en = parts
        if wid not in words: errors.append(f"{where}: unknown word id {wid}"); continue
        if wid in seen: errors.append(f"{where}: duplicate {wid}")
        seen.add(wid)
        if q.count("（　）") != 1: errors.append(f"{where}: sentence needs exactly one （　）")
        choices = [ans, *wrong]
        if len(set(choices)) != 4 or any(not c for c in choices): errors.append(f"{where}: 4 different choices needed: {choices}")
        # N3 prompts use textbook kanji. Answers and distractors stay in kana.
        kana_fields = choices if wid.startswith("n3-") else [q, *choices]
        for t in kana_fields:
            if KANJI.search(t): errors.append(f"{where}: kanji in {t!r} (kana only)")
        w = words[wid]
        a, k = norm(ans), norm(w["kana"])
        if not (a and (a in k or k in a or a[:2] == k[:2])):
            warnings.append(f"{where}: answer {ans!r} vs word {w['kana']!r}")
        lesson = int(wid.split("-l")[1].split("-")[0])
        by_lesson.setdefault(lesson, []).append({"id": f"s-{wid}", "word": wid, "q": q, "choices": choices, "answer": 0, "en": en})
for msg in warnings: print("warn:", msg)
if errors:
    print("\n".join(errors)); sys.exit(1)
for level, first, last in (("n5", 1, 25), ("n4", 26, 50), ("n3", 51, 75)):
    out = ROOT / f"data/{level}/sentences"; out.mkdir(exist_ok=True)
    for lesson in range(first, last + 1):
        qs = by_lesson.get(lesson, [])
        if level != "n5" and not qs:
            continue  # N3 and N4 lessons list their files; only write lessons that have sentences
        total = sum(1 for w in words.values() if w["id"].startswith(f"{level}-l{lesson}-"))
        (out / f"lesson-{lesson:02d}.json").write_text(json.dumps({"lesson": lesson, "about": "Original fill-in-the-blank sentences, one per word. choices[answer] is right; shuffle when shown.", "questions": qs}, ensure_ascii=False, indent=1) + "\n")
        print(f"lesson {lesson}: {len(qs)}/{total} words")

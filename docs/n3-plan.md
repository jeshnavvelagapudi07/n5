# N3 course plan

Continue the existing course with lessons 51–75. All new items use stable IDs.
Keep the N5 and N4 courses, their data and saved progress intact. The site changes
are developed alongside the content and published together once the new routes
have complete data. See the [syllabus](n3-syllabus.md) for exam conventions.

| Stage | Deliverable | Status |
| --- | --- | --- |
| 0 | Plan and exam format research | Draft ready. Official site check pending |
| 1 | 25 lessons with themes, goals and six grammar points each | ✅ |
| 2 | Four vocabulary parts per lesson with JMdict references | ✅ 1,687 words |
| 3 | Course card, course page and shared lesson routes | ✅ |
| 4 | Grammar explanations and three original examples per point | ✅ |
| 5 | Kanji, vocabulary examples and stroke paths | ✅ 370 characters |
| 6 | Lesson questions and sentence ordering | ✅ |
| 7 | Vocabulary fill-in exercises | ✅ 1,687 exercises |
| 8 | Checkpoints 11–15 with reading and listening | ✅ 50 reading questions and 45 listening items |
| 9 | Five mock exams, drills and three scoring sections | ✅ |
| 10 | Placement, plans, progress, search, reminders, admin and regression tests | Implemented. Firestore emulator check pending |

## Maintaining N3

The course starts at `#/n3`. Keep lesson and question IDs stable so saved
progress and review history continue to point to the same items.

- For word changes, see `tools/n3_words.tsv` and the dictionary version in
  `tools/vocab_n3.py`. Keep the matching exercise in `tools/sentences/n3-lNN.txt`.
  Run `python3 -I tools/build_sentences.py` to rebuild sentence files.
- Edit mock and checkpoint sources under `tools/sets/n3/`. Run
  `python3 -I tools/sets/n3/build_reading.py` for reading and mock vocabulary.
  The [listening instructions](../tools/sets/n3/listening/README.md) cover
  scripts, voices and audio regeneration. The first release uses Open JTalk.
- With fugashi and unidic-lite installed, run `python3 -I tools/n3_kana.py`
  after changing question text. Run `python3 -I tools/n3_lessons.py` to refresh
  the course index. Run `npm run check:data`, `npm run lint` and `npm test`.

## Review still needed

The [syllabus](n3-syllabus.md) documents the practice scoring and the outstanding
official format check. A fluent speaker should review generated kana readings,
distractors and synthesized speech. Some listening prompts share a dialogue
structure. Most fill-in answers show the target word's reading and English
meaning. Others include a full translation of the example.

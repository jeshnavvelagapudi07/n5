# N4 — build plan

N4 reuses everything N5 has (lesson steps, reviews, tests, checkpoints, mock exams, pictures, audio, AI help).
It is built in stages; each stage is tested and pushed on its own.

| # | Stage | Status |
|---|---|---|
| 1 | Outline: themes, goals and grammar points for lessons 26–50 (`data/n4/outline.json`, [n4-syllabus.md](n4-syllabus.md)) | ✅ done |
| 2 | Vocabulary for lessons 26–50 (book order from MinnaNoDS, meanings from JMdict), split into parts (`data/n4/vocab/`, [n4-vocabulary.md](n4-vocabulary.md)) | ✅ done — 1129 words |
| 3 | Site: N4 level unlocked on the level picker, N4 course page and lesson pages using the N4 data | ✅ done — lessons 26–50 load from `data/n4/`; `tools/n4_lessons.py` rebuilds `lessons.json` |
| 4 | Grammar explanations and original examples, 5 lessons at a time | ✅ done — all 97 points (checked by `tools/check_grammar.py`) |
| 5 | N4 kanji (about 170 more) with example words, per lesson | ✅ done — 166 kanji (`tools/n4_kanji.py`, examples by `tools/kanji_examples.py . n4`) |
| 6 | Lesson tests (JLPT-style questions) for every grammar point | ✅ done — 228 questions, lessons 26–50 (`tools/n4tests/`, built by `tools/n4_tests.py`) |
| 7 | Checkpoints 6–10: reading passages and recorded listening (`tools/sets/n4/`) | ✅ done — checkpoints 6–10, 50 reading questions and 45 recorded listening items |
| 8 | N4 mock exams in the real N4 format (timing, scoring) | ✅ done — mock 1 with its own reading (13 questions) and 28 recorded listening items, a random exam, drills for every もんだい, and N4 vocabulary questions (`data/n4/vocab-questions.json`); the booklet is kanji only, no furigana |
| 9 | A fill-in sentence for every word, used in part quizzes, lesson tests, reviews and checkpoints | ✅ done — 1129 sentences (`tools/sentences/n4-*.txt`, built by `tools/build_sentences.py` into `data/n4/sentences/`) |

Rules as for N5: original sentences, questions, passages and recordings only; the book's word order is followed,
but its translations, sentences and conversations are never copied.

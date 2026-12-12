# n5 — a structured path to learn Japanese

A website that takes learners from zero to **JLPT N5**, then on to N4 and beyond.
It follows the lesson order of *Minna no Nihongo*. In each lesson you learn the
**vocabulary**, then the **grammar**, then the **kanji**, and finish with a
**JLPT-style self-assessment**.

## Status

Planning. No website code yet.

| File | What's in it |
|---|---|
| [docs/research.md](docs/research.md) | Research notes: Minna no Nihongo L1–25, the JLPT N5 format, how WaniKani / Bunpro / Duolingo / Marugoto structure learning, copyright notes |
| [docs/learning-structure.md](docs/learning-structure.md) | The proposed learner journey: lesson steps, reviews, tests, progress |
| [docs/n5-syllabus.md](docs/n5-syllabus.md) | Lessons 1–25: theme, can-do goal, grammar points, kanji, vocabulary size |
| [data/n5/lessons.json](data/n5/lessons.json) | The same syllabus as data, for the site to read |
| [docs/n5-vocabulary.md](docs/n5-vocabulary.md) | All 1,027 words for lessons 1–25, in the book's order, split into parts |
| [data/n5/vocab/](data/n5/vocab/) | One vocabulary file per lesson (`lesson-01.json` …) |
| [data/n5/grammar/](data/n5/grammar/) | 134 grammar points: pattern, how to form it, explanation, notes, and original example sentences (kanji / kana / English) |
| [data/n5/kanji.json](data/n5/kanji.json) | 120 N5 kanji with readings, meanings, strokes, lesson, and which list each comes from |
| [tools/](tools/) | Scripts that regenerate the data (`build_vocab.py` → `vocab_finalize.py` → `build_n5.py`) |

## Decisions

- **Vocabulary and grammar follow Minna no Nihongo, lesson by lesson.** Each lesson uses the book's word list in the book's order, split into parts of about 12 words. English meanings come from JMdict (a free dictionary) or are written by us. We don't copy the book's translations, example sentences or conversations.
- Made-up shop and company names from the book's stories are left out. Real places and people are kept and marked as `name`.

## Next

- The website itself

See [ATTRIBUTION.md](ATTRIBUTION.md) for data sources and licences.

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
| [data/n5/kanji.json](data/n5/kanji.json) | 120 N5 kanji with readings, meanings, strokes, lesson, and which list each comes from |
| [tools/build_n5.py](tools/build_n5.py) | Script that regenerates the files above |

## Open decisions

1. **Where the per-word vocabulary comes from.** The book's word lists and translations are copyrighted. Choose one:
   - our own lists, following each lesson's topics, with meanings from JMdict (open licence), or
   - a "companion to the book" site that is free and non-commercial.
2. **Tech stack** for the website.

See [ATTRIBUTION.md](ATTRIBUTION.md) for data sources and licences.

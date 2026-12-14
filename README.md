# Nihongo Michi (日本語の道) — a structured path to learn Japanese

A website that takes learners from zero to **JLPT N5**, then on to **N4 and N3**.
The first 50 lessons follow *Minna no Nihongo*. N3 adds 25 original themed lessons. In each lesson you learn the
**vocabulary**, then the **grammar**, then the **kanji**, and finish with a
**JLPT-style self-assessment**.

## Status

**The site includes all 75 lessons across N5, N4 and N3.** It runs from these files with no build step.

### Use it

- **Online:** https://jeshnavvelagapudi07.github.io/n5/ (GitHub Pages, `main` / root).
- **Accounts:** learners sign up and log in; each person's progress is saved to their own account (Firebase). Setup: [docs/accounts.md](docs/accounts.md). Firebase project: `n5-japanese-38ab9`.
- **Owner to-do:** the steps only the site owner can do (Firebase, GitHub, legal), in order: [docs/OWNER_TODO.md](docs/OWNER_TODO.md).
- **Styles:** the Michi design system in `app/css/ds/*.css` (tokens, base, components, shell, pages, exam, motion), described in [docs/design-system.md](docs/design-system.md) and shown live at `#/styleguide`. Tailwind v4 provides only the CSS reset. Run `npm install` once and `npm run build:css` after editing (the compiled `app/css/app.css` is committed, so the site still needs no build to run).
- **AI help:** explanations of wrong answers, questions about grammar, and Sora, an AI conversation tutor you can speak to (Talk topics and a mission for every lesson), using Google's free Gemini through Firebase AI Logic or a learner's own free key. Setup: [docs/ai.md](docs/ai.md).
- **On your computer:** run `npm start` (or `python3 -m http.server 8000`) in this folder and open http://localhost:8000/.

N5 starts with 25 lessons in Minna no Nihongo order (vocabulary → grammar → practice → lesson test → kanji → kanji test → self-check). Words, grammar and the lesson tests are in hiragana and katakana only; kanji are taught and tested separately in each lesson's kanji step (a setting can show kanji everywhere). Also: spaced-repetition reviews, 5 timed checkpoints with reading and listening, a full N5 mock exam with real scoring, search across all words, grammar and kanji, Japanese audio, dark mode, offline use, and progress export/import. How it's built: [docs/site.md](docs/site.md).

N4 continues the same way with lessons 26–50: 1,129 words, 97 grammar points, 166 new kanji, 228 lesson-test questions, checkpoints 6–10 with their own reading and recorded listening, and a JLPT N4 mock exam in the real N4 format (with もんだい5 usage questions, pass mark 90/180).

| File | What's in it |
|---|---|
| [docs/research.md](docs/research.md) | Research notes: Minna no Nihongo L1–25, the JLPT N5 format, how WaniKani / Bunpro / Duolingo / Marugoto structure learning, copyright notes |
| [docs/learning-structure.md](docs/learning-structure.md) | The proposed learner journey: lesson steps, reviews, tests, progress |
| [docs/n5-syllabus.md](docs/n5-syllabus.md) | Lessons 1–25: theme, can-do goal, grammar points, kanji, vocabulary size |
| [data/n5/lessons.json](data/n5/lessons.json) | The same syllabus as data, for the site to read |
| [docs/n5-vocabulary.md](docs/n5-vocabulary.md) | All 1,027 words for lessons 1–25, in the book's order, split into parts |
| [data/n5/vocab/](data/n5/vocab/) | One vocabulary file per lesson (`lesson-01.json` …) |
| [data/n5/grammar/](data/n5/grammar/) | 134 grammar points: pattern, how to form it, explanation, notes, and original example sentences (kanji / kana / English) |
| [data/n5/kanji.json](data/n5/kanji.json) | 120 N5 kanji with readings, meanings, strokes, lesson, which list each comes from, and 1–3 example words |
| [data/n5/tests/](data/n5/tests/) | 266 hand-written JLPT-style questions (grammar, ★ sentence order, vocabulary in context), at least one for every grammar point |
| [data/n5/reading/](data/n5/reading/) | Original reading passages for checkpoints 1–5 and the N5 mock exam (text grammar, short, mid and information passages, 61 questions) |
| [data/n5/listening/](data/n5/listening/) | Original listening scripts for checkpoints 1–5 and the mock exam (task, point, expression and quick-response; 69 items) |
| [audio/listening/](audio/listening/) | Recorded audio for every listening item, plus the mock exam's spoken instructions (made with AivisSpeech by [tools/make-audio-aivis.py](tools/make-audio-aivis.py); voices AivisSpeech: morioki, まお, fumifumi) |
| [data/n3/](data/n3/) | Lessons 51–75, 1,687 words with fill-in exercises, 150 grammar points, 370 kanji, checkpoints 11–15 and five timed mock exams. See the [N3 plan](docs/n3-plan.md) and [practice format](docs/n3-syllabus.md). |
| [data/n4/](data/n4/) | The N4 course (lessons 26–50): `lessons.json`, `vocab/`, `grammar/`, `kanji.json`, `tests/`, `sentences/` (a fill-in sentence for every word), `reading/` and `listening/` (checkpoints 6–10 and mock 1), and `vocab-questions.json` for the mock exam. Sources for the hand-written parts are in [tools/n4tests/](tools/n4tests/), [tools/sentences/](tools/sentences/) and [tools/sets/n4/](tools/sets/n4/) |
| [docs/tests.md](docs/tests.md) | Test formats: lesson tests, generated questions, checkpoints, and how the N5 mock exam is put together and scored |
| [index.html](index.html), [app/](app/) | The website (see [docs/site.md](docs/site.md)) |
| [tests/](tests/) | Unit tests and browser tests |
| [tools/](tools/) | Scripts that regenerate the data (`build_vocab.py` → `vocab_finalize.py` → `build_n5.py`) |

## Production readiness

The audit of security, privacy, capacity, operations and licences is in [docs/audit/](docs/audit/README.md) and, for the agents continuing the work, [docs/production/](docs/production/AGENT_HANDOVER.md): a register of 76 checkpoints ([register.json](docs/audit/register.json), readable as [MASTER_CHECKLIST.md](docs/production/MASTER_CHECKLIST.md)), the capacity and cost model, and the operations runbooks. Current classification: ready for a controlled beta, not for public launch.

## Decisions

- **Vocabulary and grammar follow Minna no Nihongo, lesson by lesson.** Each lesson uses the book's word list in the book's order, split into parts of about 12 words. English meanings come from JMdict (a free dictionary) or are written by us. We don't copy the book's translations, example sentences or conversations.
- Made-up shop and company names from the book's stories are left out. Real places and people are kept and marked as `name`.

## Next

- Switch on Firebase AI Logic for the site (see [docs/ai.md](docs/ai.md))
- Level N4: more mock exams with their own reading and listening, and word-in-context questions for the lesson tests (see [docs/n4-plan.md](docs/n4-plan.md))

## Checking the data

```bash
npm run check:data
npm test
```

See [ATTRIBUTION.md](ATTRIBUTION.md) for data sources and licences.

# How a learner moves through the site

This structure combines the best parts of WaniKani (spaced repetition), Bunpro (grammar in real sentences), Duolingo (short steps on a clear path) and Marugoto (can-do goals). The research behind it is in [research.md](research.md).

## The path

```
Level N5
 ├─ Lesson 1 … Lesson 5
 ├─ ✅ Checkpoint test 1 (lessons 1–5)
 ├─ Lesson 6 … Lesson 10
 ├─ ✅ Checkpoint test 2
 ├─ … (every 5 lessons)
 ├─ ✅ Checkpoint test 5 (lessons 21–25)
 └─ 🎓 N5 mock exam (full JLPT format) → unlocks Level N4
```

## Inside one lesson

Each lesson is a short series of steps. Each step takes about 5–15 minutes.

| # | Step | What the learner does | Finished when |
|---|---|---|---|
| 0 | **Lesson goal** | Reads the can-do goal (e.g. "Introduce yourself: name, country, job, age") | Opened |
| 1 | **Vocabulary part A, B, C…** (≈12 words each) | Word cards: kana, kanji, meaning, audio, romaji toggle → quick quiz: meaning (multiple choice) → reading (typed) | ≥ 80% on the part quiz |
| 2 | **Grammar 1…n** | Short explanation → 3–5 original example sentences with audio → mini-drill (fill the particle/form, build the sentence) | ≥ 80% on the drill |
| 3 | **Kanji** (2–8 per lesson) | Meaning, readings, stroke count, example words from this lesson's vocabulary → reading/meaning quiz | ≥ 80% |
| 4 | **Mixed practice** | Vocab, grammar and kanji questions mixed together | Done once |
| 5 | **Lesson test** (JLPT style, ~20 questions) | Kanji reading, orthography, context, paraphrase, grammar form, ★ sentence ordering, a short reading | **≥ 70% passes; ≥ 90% = "mastered" ⭐** |
| 6 | **Self-check** | "Can I do it?" yes / not yet, for the can-do goal | — |

**Unlocking:** the next lesson is *recommended* once the lesson test is passed. Learners can still open any lesson; we nudge them, we don't lock them out.

## Reviews (spaced repetition)

- Every word, grammar point and kanji the learner finishes goes into their review queue.
- Stages follow WaniKani's timing: **4h → 8h → 1d → 2d → 1w → 2w → 1mo → 4mo → done**. A wrong answer moves the item back a stage (two stages once it's past the first week).
- **Daily cap** of about 100 reviews and 20 new items, so the pile never gets overwhelming.
- Review types:
  - vocabulary: meaning ↔ word, typed reading
  - grammar: fill the gap in a new sentence
  - kanji: reading and meaning

## Tests

| Test | Covers | Format | Pass |
|---|---|---|---|
| Lesson test | 1 lesson | ~20 questions, no timer | 70% |
| Checkpoint test | 5 lessons, cumulative | ~40 questions, timed, JLPT question types | 70% |
| N5 mock exam | Lessons 1–25 | Full JLPT N5: vocabulary 20 min, grammar & reading 40 min, listening 30 min | 80/180, with ≥ 38 on language/reading and ≥ 19 on listening (the real JLPT rules) |

After every test we show:
- the score for each question type (e.g. "Kanji reading 9/10, ★ ordering 3/6")
- which lesson to go back to for each mistake

Listening questions start with the browser's built-in Japanese voice. Recorded audio can come later.

## Progress & motivation

- Path map showing lessons as nodes, colored by status (new / in progress / passed / mastered ⭐)
- Daily streak and a "reviews due" counter
- Stats on the dashboard: words learned, kanji learned, grammar points, predicted N5 readiness
- Progress is saved in the browser at first, so no account is needed. Accounts and sync come later.

## Content rules

- Lesson order and grammar sequence follow Minna no Nihongo Shokyu I.
- All explanations, example sentences and test questions are **original**. Nothing is copied from the book or from official JLPT papers.
- Each item lists the lesson it belongs to, so learners who own the book can study the two side by side.

## Data model (first version)

```
data/n5/lessons.json   lessons: theme, canDo, grammar[], kanji[], bonusKanji[], vocab counts
data/n5/kanji.json     kanji: readings, meanings, strokes, lesson
data/n5/vocab/lesson-NN.json   words for each lesson: kanji, kana, romaji, meaning, type, part
data/n5/grammar/…      (to do) explanation + examples for each grammar id
data/n5/tests/…        (to do) questions tagged by lesson, JLPT question type, grammar/kanji/vocab id
```

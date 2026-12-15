# Idea: no repeated questions (N5–N3)

## Status on 2026-12-15

- Done — learner history, cloud merging, unseen-first selection and format rotation. The history is bounded. Once a pool is exhausted, the oldest items can return.
- Done — 40 stored questions in each of the 75 lessons. Each attempt draws ten from the lesson bank and adds ten generated vocabulary questions. The 2,256 practice prompts were rewritten after the Stage 2 review. In kana mode, reading questions use the course’s existing context sentences, so those sentences can recur.
- Done — two extra short passages per checkpoint. The checkpoint draws two of four. Longer passages and recordings can still repeat when every item of a required type is needed.
- Done — drills pool eligible material across the level. After all five numbered exams, the random paper is labelled Fresh practice exam. It uses the same section sizes and timing. Numbered papers exclude the additions marked `practice`.
- Pending — two new listening items per checkpoint. AivisHub denied the engine's startup downloads with HTTP 403. Use the required voices in [the audio guide](audio-howto-codex.md) before publishing these items.
- Editorial review is still needed for naturalness, exact lesson boundaries, readings and unique answers. Automated checks cover structure and selection.

## The idea (from the owner)

A learner should never see the same question twice in quizzes, lesson tests, checkpoints, drills
or mock exams, from N5 to N3. Every attempt should bring new questions, so learners get much
more practice.

## Before implementation

| Part | Where the questions come from | Repeats? |
|---|---|---|
| Lesson vocab quizzes, kanji tests | made at random from words/kanji (`app/js/gen.js`) | yes: the same word can come back with the same choices |
| Lesson tests | fixed sets, about 10 per lesson (`data/<level>/tests/lesson-NN.json`: N5 266, N4 228, N3 250) | yes, identical each time |
| Checkpoints | fixed reading/listening sets (`data/<level>/reading|listening/checkpoint-N.json`) | yes |
| Mondai drills | drawn from the mock and test pools | partly |
| Mock exams | 5 fixed exams per level (`mock-1..5`) | yes, by design. A real mock should stay fixed, but a learner can be offered a fresh one |

## Other ideas logged on 2026-12-14

- **Done:** the Words, Kanji and Grammar tiles on Progress open lists of what you've learned (`#/progress/words|kanji|grammar`), grouped by lesson, with a filter. Tap an item to revise it.
- **Done:** "Mock exams" was removed from the sidebar. Mocks open from the N5, N4 and N3 course pages.
- **Done:** "Search" was renamed "Dictionary".
- The implementation status is at the top of this file.

## Codex prompt (copy everything in the box)

```text
Repository: jeshnavvelagapudi07/n5 (static Japanese-learning site, vanilla ES modules, data in data/n5, data/n4, data/n3).
Read docs/PROJECT_GUIDE_0_TO_100.md first and follow every house rule: original content only (never copy textbooks, JLPT, NAT or other sites), N4 and N3 tests use no furigana, kana mode must still work (data/<level>/kana.json via tools/*kana*.py), no secrets, no model names in commits. Commit and push to main after each stage below, with `git pull --rebase origin main` if a push is rejected.

GOAL: a learner should (almost) never see the same question twice anywhere, from N5 to N3: lesson vocab quizzes, kanji tests, lesson tests, checkpoints, Mondai drills and practice/mock exams. Each attempt should bring new questions.

STAGE 1 — "seen questions" tracking (do this first, small and tested)
- Give every question a stable id (fixed questions: their file id + index or an explicit "id"; generated questions: a hash of type + item id + answer + sorted choices).
- In app/js/store.js keep `seen: { [questionId]: lastSeenTimestamp }` per learner. Sync it with the existing cloud progress (app/js/sync.js / cloud.js), and cap it at about 20,000 entries (drop the oldest).
- Add one helper, e.g. `pickFresh(pool, n, r)` in app/js/gen.js: prefer questions never seen, then the ones seen longest ago. Use it everywhere questions are chosen (gen.js generatedFor / lessonVocabQs / kanjiTestQs, the lesson test view, checkpoints, drills in app/js/views/exam.js and jlpt.js).
- For generated vocab/kanji questions, also vary the format (meaning, reverse, reading, orthography, sentence fill-in) and the distractors, so the same word comes back as a different question.
- Unit tests in tests/unit.test.mjs: pickFresh never repeats until the pool is used up; ids are stable across reloads. One e2e test in tests/e2e.mjs: take the same lesson test twice, and the second attempt has no question from the first while the pool is large enough.

STAGE 2 — bigger question banks (original writing, per lesson)
- Lesson tests: raise every lesson from about 10 to at least 40 questions in data/<level>/tests/lesson-NN.json (N5 lessons 1–25, N4 26–50, N3 51–75). Keep the existing format and the existing question types (kanji reading, orthography, context vocab, paraphrase, usage, grammar form, sentence order, text grammar). Use only words, kanji and grammar taught up to that lesson. Do it in batches of 5 lessons per commit.
- Checkpoints: add 2 more original reading passages and 2 more listening items per checkpoint for every level (reading/listening checkpoint-N.json). Listening needs audio: make it with AivisSpeech exactly as described in docs/audio-howto-codex.md (tools/make-audio-aivis.py; never the Open JTalk fallback), and keep the scripts hidden during tests.
- Drills: each Mondai drill should draw from all lesson-test, checkpoint and mock questions of that type for its level, through pickFresh.
- Mock exams: keep mock-1..5 exactly as they are. After a learner has finished all five, offer a "fresh practice exam" built by pickFresh from unseen questions of each section, using the same section sizes and timing. Label it clearly as not an official-style fixed mock.

RULES FOR THE NEW CONTENT
- Every question has exactly one correct answer and plausible distractors at the right level. Japanese must be natural. N5 uses N5 vocabulary only, and so on.
- Grammar explanations for wrong answers follow the style already used in data/<level>/tests.
- Update kana data, the font subset (tools/subset-fonts.sh if new kanji appear), sw.js VERSION, and docs/production/PROGRESS.md (newest entry first). Update docs/no-repeat-questions.md: mark what is done.

CHECKS BEFORE EVERY PUSH (all must pass, do not weaken any test)
npm run lint && npm run check:data && npm test && python3 -I tools/audit_checklist.py --check
Report: number of questions per level and section before and after, the tests you ran with their results, and anything you could not finish.
```

## After Codex finishes

Ask Claude to "check now". The review should cover ids, the no-repeat behaviour, a sample of the new questions for correctness and level, kana mode, fonts and the tests.

## Review of Stage 2 (2026-12-14) and fix prompt

The following figures describe the earlier bank, before the 2026-12-15 rewrite. The new validator counts questions whose correct option is a standalone particle, including mixed distractor sets. Across the 3,000 questions, 105 match that rule and no lesson exceeds six. Earlier-level grammar tags and translation quotes in prompts are both at zero.

Codex added 2,256 questions marked `"practice": true` (N5 734, N4 772, N3 750). Problems found:
- 2,069 have the English translation inside the question. For vocabulary this gives the answer away ("I made holes in **paper**" → かみ).
- Without the English, many vocabulary questions have several correct answers (「（　）に パソコンで メールを おくりました」: せんせい, ともだち and がくせい all fit).
- 1,209 are "pick the particle" questions. 470 N4/N3 questions test N5 grammar, which is too easy for those levels.

Codex prompt:

```text
Repository: jeshnavvelagapudi07/n5. Read docs/PROJECT_GUIDE_0_TO_100.md and docs/no-repeat-questions.md (section "Review of Stage 2").
TASK: rewrite the questions marked "practice": true in data/n5|n4|n3/tests/lesson-NN.json so that each is a real test question at its level. Keep ids, the file format and the 40-per-lesson count. Do 5 lessons per commit.
RULES
1. No English translation inside "q". Put the translation at the end of "why" instead.
2. Each question must have exactly ONE correct answer from the Japanese alone. The sentence context must rule out every distractor (e.g. 「先生に 宿題を（　）」 with 出しました / 書きました / 読みました only works if the context forces one). If you cannot make it unique, write a different question.
3. Level: in N4 lessons at most 4 of the 40 may test N5 grammar; in N3 lessons at most 4 may test N5/N4 grammar. Particle-only questions: at most 6 per lesson. The rest test that lesson's own grammar (grammar ids of the lesson, e.g. n3-l62-g1…g6) and vocabulary, using the existing types: grammar form, sentence order (★), context vocab, paraphrase, usage, kanji reading/orthography.
4. N3: write words with kanji the learner has met up to that lesson (no 「りれきしょ」 if 履歴書 is taught), no furigana. N5: kana spacing as in the existing questions.
5. Distractors: same word class and plausible but clearly wrong in the context.
6. Original sentences only. Rebuild kana data (tools/*kana*.py), and check the fonts if new kanji appear.
7. Add a check to tools/check_tests.py (run by npm run check:data): fail if a "q" contains “ or " translation quotes, and report particle-only counts per lesson against rule 3.
CHECKS: npm run lint && npm run check:data && npm test && python3 -I tools/audit_checklist.py --check. Report counts per rule before/after.
```

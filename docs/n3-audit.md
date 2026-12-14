# N3 audit (2026-12-14) — review of the N3 work done by Codex

Checked: every N3 data file, the code changes to shared files, the exam format and scoring, tests, audio, fonts
and credits. Codex's commits: `51fe1e9` … `d055ae3`.

## What is correct ✅
- **Structure**: lessons 51–75, `data/n3/` in the same formats as N4; `levelOf`, `kanjiFor`, routes, home card,
  Mock tab, placement, progress, admin dashboard and content editor all extended to 75 lessons.
- **Vocabulary**: 1,687 words, none repeating N5/N4, no duplicate ids, all fields filled, JMdict ids kept.
- **Kanji**: 370, none repeating N5/N4, every one has examples and KanjiVG stroke paths with matching stroke counts.
- **Grammar**: 150 points, none repeating N4, 3 examples each. **Lesson tests**: 250 (150 choice + 100 ★ order),
  answers spread over positions 1–4.
- **Mock exams**: 5 mocks, each with the N3 layout: 文字・語彙 30 min (8/6/11/5/5), 文法・読解 70 min
  (13/5/5 + 4 short, 2 mid ×3, 1 long ×4, 1 info ×2), 聴解 40 min (6/6/3/4/9). Three sections scored 0–60,
  pass = total ≥ 95 and each section ≥ 19. Every listening item has its MP3 (190 files).
- **Audio** is synthesised from the kanji text (so the kana mistakes below did not affect what is heard).
  Credits for the Open JTalk voices are in `ATTRIBUTION.md`.
- N5 and N4 data unchanged; all existing tests still pass.

## Problems found and fixed in this review 🔧
1. **369 N3 kanji were missing from the site's subset web fonts**, so they were drawn in a different fallback font
   (or as empty boxes on devices without Japanese fonts). Fonts rebuilt with `tools/subset-fonts.sh`; a new unit
   test fails if any character used in `data/` or `app/js/` is not in the fonts.
2. **351 wrong kana readings** made by the automatic reader (unidic): 私→わたくし (114), 何を/何が/何も→なん…
   (≈110), 日本→にっぽん, 今日中→こんにちちゅう, 世界中→せかいちゅう, 一日中→いちにちちゅう. Fixed in `data/n3` and in
   the source files `tools/sets/n3/`, `tools/sentences/n3-*`; `tools/sets/n3/build_listening.py` now corrects
   these readings so they don't come back.
3. `tests/n3-exam-browser.mjs` imported Playwright in a way that only works when Playwright is installed in the
   project folder; it now loads it like `tests/e2e.mjs`.
4. Footer: N3 voice credits (Open JTalk, HTS voices Mei/Tohoku/NIT) and KanjiVG added; the "Minna no Nihongo
   order" line now says it applies to N5 and N4 only.

## Original findings before revisions (items 1–3 now complete)
1. **Sentence questions are weak** (`tools/sentences/n3-l*.txt`, 1,687 lines):
   - 1,518 of 1,687 "English" fields are only the word's dictionary meaning
     (`いんしょう (inshou) — impression`), not a translation of the sentence;
   - 1,128 sentences are very short fragments (under 14 characters, e.g. `さんぽが（　）だ。`);
   - all are in kana without spaces and with no kanji, which is hard to read at N3.
2. **Listening scripts are short**: N3 task/point/summary scripts average 60–70 characters; N4's task scripts
   average 105, and real N3 conversations are much longer, with a distractor before the answer.
3. **Grammar explanations** are one short sentence each (N4 has a paragraph with notes on usage).
4. 59 kanji have no example word from their own lesson (examples come from other lessons).
5. Nobody fluent has checked the Japanese yet, and the official JLPT format page could not be opened from
   Codex's environment (the counts used match the published N3 format as far as this review can tell).

## Progress on the open problems
- Sentences done for lessons 51–75. All 1,687 prompts have kana entries and none use the old word-only gloss format.
- Listening done for all five mocks and checkpoints 11–15. The 25 revised checkpoint scripts run from 163 to 196 characters, with a tempting alternative before the answer. Their Open JTalk recordings were regenerated.
- Grammar done for lessons 51–75. All 150 points have expanded explanations and mistake notes.
- Review fix: sentence prompts with kanji were not converted in kana mode (the default). `gen.sentenceQ` now uses
  the kana table, and `tools/n3_kana.py` adds every sentence. **After each sentence batch, rebuild the table** (below).

## Original repair instructions for reference

**Fix 1 — sentence questions (do 5 lessons per prompt: 51–55, 56–60, 61–65, 66–70, 71–75)**
> Read docs/n3-audit.md. Rewrite tools/sentences/n3-l51.txt … n3-l55.txt. Keep every line's word id and answer
> word. Each sentence: a natural, original N3-level sentence of 15–40 characters, written with kanji like an N3
> textbook (kanji for words learners have met in N5–N3, kana otherwise), with exactly one （　） where the answer
> goes; the answer and the 3 wrong choices stay in kana (the quiz checks the kana) and the wrong choices must not
> fit the sentence. The English field must be a full translation of the whole sentence. Check how
> tools/build_sentences.py reads N4/N3 lines before changing anything, and update its checks if kanji in the
> sentence trigger warnings. Run `npm run check:data` (rebuilds data/n3/sentences) and
> `node --test tests/unit.test.mjs tests/n3-exams.test.mjs`. Then rebuild the kana table: `python3 -I tools/n3_kana.py`
> (needs fugashi + unidic-lite; if unidic-lite won't build, use a venv with `pip install "setuptools<70" wheel fugashi`
> then `pip install --no-build-isolation unidic-lite`), and check that data/n3/kana.json has every new sentence.
> If new kanji appear, run `bash tools/subset-fonts.sh`.
> Commit and push.

**Fix 2 — longer listening scripts (one mock per prompt, then checkpoints 11–15)**
> In tools/sets/n3/listening/, rewrite N3 mock N's task, point and summary items so each conversation is
> 150–300 characters, natural spoken Japanese, with at least one tempting wrong answer mentioned before the real
> answer (as in the real N3). Keep ids, question types and the answer keys' positions logic. Rebuild the JSON,
> regenerate only those MP3s (`python3 -I tools/make-audio-aivis.py --n3-openjtalk <ids>`), run tests, push.

**Fix 3 — grammar explanations (5 lessons per prompt)**
> For data/n3/grammar/lesson-51…55.json, expand each point's explanation to 2–4 sentences in simple English
> (meaning, when to use it, nuance vs similar patterns), and add 1–2 notes about common mistakes. Keep ids,
> pattern, formation and examples. Run `python3 tools/check_grammar.py` and tests; push.

## Review 2026-12-14 (lessons 56–75, checkpoint listening)

Content prompts 1–5 are done and verified (see docs/production/PROGRESS.md). The only open N3 item is the
audio: all N3 clips are Open JTalk. Use the prompt in docs/audio-howto-codex.md.

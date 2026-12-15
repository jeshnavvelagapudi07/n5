# Roadmap: ideas 1–10 (spec for Codex)

Written 2026-12-15 by Claude for the owner. Each stage is one Codex task. Do them **in this order**: later
stages reuse earlier ones. Mark each stage **Done (commit)** here when it is finished.

| Order | Stage | Idea |
|---|---|---|
| A | Tap any word (popup dictionary) — **Done** (`cfdd563`, `9f96559`, `8948cc0`) | 2 |
| B | Graded reading library — **Done** (`19c4fb6`) | 1 |
| C | Grammar reviews — **Done** (`f57ba8b`) | 3 |
| D | Kanji building blocks and memory stories — **Done** (`a3125cc`) | 4 |
| E | Daily goal, XP, badges, weekly league — **Done** (`09c8dcd`) | 5 |
| F | AI role-play missions — **Done** (`ef24865`) | 6 |
| G | AI diary corrections — **Done** (`1d2a98b`) | 7 |
| H | Pronunciation score — **Done** (`3d42cbe`) | 8 |
| I | AI weekly study coach — **Done** (`8e2b5d6`) | 9 |
| J | Make practice from your own text — **Done** (`9892e11`) | 10 |

---

## RULES FOR EVERY STAGE (read before any code)

**Project**
- Static SPA: vanilla ES modules in `app/js`, hash router (`route`, `go` in router.js), `h()` DOM helper
  (never innerHTML with data), lazy views in main.js, Tailwind build (`npm run build:css` after any CSS change),
  design tokens in `app/css/ds/` (see docs/design-system.md). Light and dark themes must both look right.
- Learner state lives in `app/js/store.js` (synced to the cloud by sync.js/cloud.js as one JSON string under
  ~890 KB). New state goes in a new top-level key, with a `fresh()` default, `migrate()` and `merge()` handling
  (merge must combine two devices without losing data, like `seen` and `srs`). Keep new state small: cap lists.
- Reviews use `app/js/srs.js` (`store.learnItems(keys)`, keys `v:`, `k:`, `g:`). Reuse it, don't add a second
  scheduler.
- Kana mode (`settings.script`, `T()` in kana.js) must work on every new page. N4/N3 content uses kanji with
  no furigana in tests. In reading and learning pages, "both" mode can show readings.
- AI goes **only** through `app/js/ai.js` `ask()`, which uses Google's free Gemini tier (the site's quota or the
  learner's own key). Every AI feature must: work only when `ai.available()`, hide its buttons otherwise (as the
  current AI features do), catch `AIError` and show its message, use `schema` for JSON answers, and use
  `cacheKey` where an answer can be reused. Keep prompts short: the site quota is 60 requests per browser per day.
  Never put an API key in the repo.
- Audio: new recordings only with AivisSpeech as in docs/audio-howto-codex.md. If the engine can't run, stop
  and report. Never use Open JTalk, Gemini TTS or the browser voice for stored audio.

**Content**
- 100% original writing. Never copy or paraphrase textbooks (Minna no Nihongo, Genki, Tobira…), JLPT or NAT
  papers, WaniKani mnemonics or radical names, Satori Reader, Bunpro, Tofugu or any other site.
- Level discipline: N5 content uses only N5 words and grammar taught up to that lesson, and so on for N4 and N3.
  Use `D.vocabRange`, `D.grammarRange` and `kanji.json` to check, and write a checker script that fails on
  out-of-level words.
- Natural Japanese, one correct answer per question, plausible distractors, English that matches.
- Rebuild kana data (`tools/build_kana.py`, `tools/n3_kana.py`) and fonts (`tools/subset-fonts.sh`) whenever
  new Japanese text or kanji are added.

**Quality bar**
- Mobile first (360 px wide) and desktop, keyboard usable, screen-reader labels, no axe serious/critical issues.
- No new paid services, no trials, no credit cards, no tracking. Everything free.
- Privacy: learner text sent to AI is only what they typed for that feature. Say so in one line on the page.
- Every stage adds unit tests (tests/unit.test.mjs) for its logic, and at least one e2e test (tests/e2e.mjs)
  for its main flow. AI e2e tests use the existing fake model (`globalThis.__N5_AI__`, see the
  "AI: explain a wrong answer" test). Wait for elements before counting them. Never weaken or skip a test.
- Bump `sw.js` VERSION, and add new files to the service worker list if it has one.
- Docs: newest-first entry in docs/production/PROGRESS.md, a line in docs/PROJECT_GUIDE_0_TO_100.md, and
  mark the stage Done in this file.

**Process**
- Small commits, push to main after each working step (`git pull --rebase origin main` if rejected).
  No model names in commit messages.
- Before every push: `npm run lint && npm run check:data && npm test && python3 -I tools/audit_checklist.py --check`.
- Final report: what was built, files changed, numbers (items written, tests added), test results, and what is
  not done. Don't claim something works without a test or a screenshot.

---

## A. Tap any word (popup dictionary)

**Goal:** every Japanese word shown in learning pages (lesson pages, grammar examples, reading stories,
chat replies, mistake notebook) can be tapped to see its meaning.

**Build**
- `app/js/lookup.js`: `wordsIn(text, level)` splits Japanese text into words by longest match against all
  vocab (kanji and kana forms, plus conjugated verb and adjective forms: ます/ました/ません/て/た/ない/
  たい/くて/かった/etc. back to the dictionary form). Build the index once, lazily, from data/n5–n3 vocab.
  No external libraries.
- `enhance(root)`: wraps matched words in `<button class="w" data-id=…>`. Unknown words stay plain text.
  Never run inside tests/exams (`body.in-exam`) or on answer choices, which would leak answers.
- Popup (accessible dialog/popover, closes on Esc and outside tap): word, reading, meaning, lesson link, level
  badge, ▶ audio if the word has one, and **Add to my reviews** (`store.learnItems(["v:"+id])`) showing
  "In your reviews" if already there.
- Setting: "Tap words for meanings" on/off (default on).

**Tests:** unit for splitting/deconjugation (20+ cases across levels, including 食べました→食べる,
行かない→行く, 高くて→高い); e2e: tap a word on a grammar page, see the popup, add it to reviews; no
popup buttons inside an exam.

## B. Graded reading library

**Goal:** a free library of short original stories for reading practice, like a graded reader.

**Content**
- `data/<level>/stories/story-NN.json` and an index `data/stories.json`. Write **15 stories per level (45)**:
  N5 150–300 characters, N4 300–600, N3 600–1,000. Each story is tagged with the lesson it unlocks after
  (`after: 12`), and uses only words/grammar up to that lesson.
- Varied genres: daily life, a short mystery, letters/messages, a trip, work, a folk-tale style story you invent,
  a short dialogue play. Recurring characters across stories give learners a reason to continue.
- Each story: `id, level, after, title {ja,en}, summary_en, minutes, paragraphs [{ja, kana, en}]`,
  `words` (5–10 key vocab ids), and `questions` (3–5 comprehension questions, same format as reading tests).
- Audio: one MP3 per story with AivisSpeech (narrator voice, level speed as in make-audio-aivis.py). Add a
  `--stories` mode to the existing script, don't write a new generator.

**Build**
- `#/read` (sidebar: **Reading**) lists stories by level with lock state (unlocked when the `after` lesson is
  done), length, and read/unread.
- `#/read/:id`: the story with tap-a-word (stage A), toggles to show English per paragraph and readings,
  ▶ audio with the current paragraph highlighted, comprehension questions at the end. Finishing a story
  records it in the store (`reading: {id: {done, score, at}}`) and counts toward the daily goal (stage E).
- Checker: `tools/check_stories.py` (level words, lengths, question format, audio exists). Add it to check:data.

**Tests:** unit for unlock logic; e2e: open a story, tap a word, answer questions, story marked read.

## C. Grammar reviews

**Goal:** grammar points enter the review queue like words, and each review asks a **new** sentence.

**Build**
- When a grammar lesson step is passed, add `g:<grammarId>` to SRS (check what already happens; reuse it).
- In Reviews, a `g:` item shows a fill-in question for that grammar point, chosen with `pickFresh` from all
  lesson-test questions whose `grammar` list includes the id. Correct answer: SRS up, wrong: down, and the
  explanation plus a link to the grammar page.
- If a point has fewer than 6 questions, write more (original, at level) so each has at least 6.
- Progress → Grammar list (already exists) shows the strength.

**Tests:** unit: the picker returns a question for every grammar id at every level; e2e: a due grammar item
is asked and rescheduled.

## D. Kanji building blocks and memory stories

**Goal:** help learners remember kanji by their parts.

**Content**
- `data/kanji-parts.json`: for every kanji in N5–N3, its parts (use standard component characters such as
  亻 木 氵 口 日; you may give each part **your own** English name; do not copy WaniKani's radical names)
  and an original one-sentence memory story linking the parts to the meaning (e.g. 休: "A person 亻 leans
  on a tree 木 to rest."). Stories must be original, short, and not rude.
- A check script: every kanji in kanji.json has an entry, the parts exist, and the story mentions the meaning.

**Build**
- Kanji card and lesson kanji page: show parts (each part links to "other kanji with this part") and the story.
- `#/kanji/part/:p`: all kanji containing that part, with meanings.
- Kanji reviews: after a wrong answer, show the story.

**Tests:** unit for data completeness; e2e: open a kanji, see its parts, follow one to the part page.

## E. Daily goal, XP, badges, weekly league

**Goal:** a reason to come back every day, without being annoying.

**Build**
- XP: correct review answer 1, lesson step passed 10, story read 15, mock exam finished 50, diary entry 10.
  One function `store.addXP(kind, n)`, stored per day (`xp: {"2026-12-15": 40}`, keep 400 days).
- Daily goal (Settings: 20/50/100 XP, default 50): a ring on Home, a small celebration when reached
  (respect reduced motion), streak only grows on goal days. Streak freeze: earn 1 per 7-day streak, max 2,
  used automatically on a missed day.
- Badges (`data/badges.json`): ~20, e.g. first lesson, first N5 mock passed, 100 words mastered, 7/30/100-day
  streak, 10 stories read, every kanji of N5. Badge page under Progress.
- Weekly league (optional, opt-in in Settings, off by default, needs an account): a Firestore collection
  `league/<weekId>/players/<uid>` with display name and weekly XP only. Update rules in firestore.rules
  (own doc only, size limits, XP can only go up and by a sane amount) and add rules tests to `npm run test:rules`.
  Show the top 30 and your rank. No emails or real names.

**Tests:** unit for XP, goal, streak/freeze logic (time zones, missed days); rules tests for the league;
e2e: earn XP, goal ring fills, badge appears.

## F. AI role-play missions

**Goal:** speaking/writing practice with a purpose: complete a real task in Japanese.

**Content:** `data/missions.json`, 30 original missions (N5 10, N4 10, N3 10), e.g. order at a ramen shop and
ask for no green onions; ask a station worker which platform; call to change a dentist appointment. Each has:
`id, level, after (lesson), title, scene_en, role_ai (who the AI plays), goals [2–4 checkable goals in English],
useful [5–8 word/grammar ids], opening_ja` (the AI's first line).

**Build**
- `#/missions` list and `#/missions/:id` chat (reuse the Talk chat UI and voice input from voice.js).
- System prompt: stay in role, use only the learner's level, short replies, never switch to English unless
  asked. After each learner turn, ask the model with a `schema` for `{reply_ja, reply_kana, goals_met:[ids],
  correction?: {original, better, why_en}}`. Show the goals as a checklist that ticks live.
- End screen: goals met, corrections (save each to the mistake notebook), XP, "try again".
- Without AI available: show the mission with the model dialogue (write one per mission) instead of chat.

**Tests:** fake-model e2e: goals tick, the correction appears, the mission completes.

## G. AI diary corrections

**Goal:** daily writing practice with feedback.

**Build**
- `#/diary`: a prompt of the day (rotating, at the learner's level, `data/diary-prompts.json`, 60 original
  prompts), a text box (Japanese IME or kana), 3–5 sentences.
- Ask the model with a `schema`: `{corrected_ja, sentences:[{original, corrected, ok, notes_en,
  grammar_id?}], praise_en, score_0_100}`. Grammar ids must be validated against the real list (drop unknown
  ones). Show a side-by-side diff (word level), notes, links to the grammar pages.
- Save entries in the store (`diary`, cap 200, text only), with a calendar view. Mistakes go to the notebook.
- Line on the page: "Your text is sent to Google's Gemini to be checked."

**Tests:** unit for the diff and grammar-id validation; fake-model e2e for a full entry.

## H. Pronunciation score

**Goal:** turn shadowing into measurable practice.

**Build** (browser only, no server)
- Record with MediaRecorder. Compare with the reference MP3:
  1. **Words:** use the existing speech recognition path (shadow.js `shadowScore`) for what was said.
  2. **Rhythm:** energy envelopes of both clips (Web Audio, 10 ms frames), aligned with DTW; score timing.
  3. **Pitch:** autocorrelation (YIN-style) F0 contour for voiced frames, normalised per speaker (semitones from
     their median), compared after DTW alignment; this shows rising/falling accent patterns.
- Result: three bars (words, rhythm, pitch), an overall score, and two pitch lines drawn together (yours vs model)
  on a canvas, with the weakest word highlighted. Keep it encouraging.
- Works on Chrome/Edge/Safari; if recognition isn't available, show rhythm and pitch only.

**Tests:** unit for DTW, YIN on synthetic sine waves, normalisation; e2e with a fake recording (inject audio
buffers) that renders all three scores.

## I. AI weekly study coach

**Goal:** a personal plan based on real data, not generic advice.

**Build**
- `app/js/coach.js` builds a compact summary from the store (no personal data): lessons done, SRS counts by
  stage and type, overdue reviews, last 4 weeks of XP, mock results per section and mondai type, top 10 weak
  items from the mistake notebook, exam date if set.
- Rules first: compute the plan without AI (weakest section, overdue reviews, next lessons, a balanced week with
  the daily goal). Then, if AI is available, ask the model with a `schema` to rewrite it as a friendly message
  with 3–5 concrete tasks, each mapped to a real link (validate every link against existing routes).
- Home card "This week's plan" with checkboxes, refreshed weekly (cached, one AI call per week).

**Tests:** unit for the summary and the rule plan (several learner profiles); fake-model e2e for the card.

## J. Make practice from your own text

**Goal:** learners paste any Japanese text (a song, a news article, a message) and get practice from it.

**Build**
- `#/import`: paste text (cap 2,000 characters). Without AI: use lookup.js (stage A) to list known site words
  in the text by level, with "add to reviews", plus a tap-a-word reading view. With AI: ask with a `schema` for
  `{level_estimate, summary_en, words:[{surface, dictionary_form, reading, meaning_en}], questions:[5 multiple
  choice comprehension questions]}`. Words not in the site's vocab can be saved as personal cards in a new
  `custom` store key (cap 500) and reviewed with SRS keys `c:<id>`.
- Warn that the text is sent to Google's Gemini, and don't store pasted text beyond the session unless the
  learner presses Save.

**Tests:** unit for the non-AI word listing and custom-card storage/merge; fake-model e2e for the AI path.

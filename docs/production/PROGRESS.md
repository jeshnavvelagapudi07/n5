# Progress log (production readiness)

Updated incrementally. Newest entry first.

## Version 83 — Yesterday's reviews on installed devices

Compute the queue from local study dates, show yesterday's date, and keep historical totals in Progress. Reload the idle review screen when an updated worker takes control. Fetch fresh files when installing a release. Regression coverage includes 838 old reviews and a stale due date.

## Version 82 — Quiz explanations and next-day reviews

Keep English spacing during kana conversion. Wrap long feedback before Next. Study items appear for the next local calendar day only, through 11:59 p.m. Answers leave the queue immediately. Expiration preserves learning records and recall statistics.

## 2026-12-16 — Home and Practice polish

Version 81 aligns all three Today headings, shows the suggested mission title and level, and encourages learners to start a streak. Practice keeps two compact columns on phones. Browser tests check alignment, labels and the two-screen layout.

## 2026-12-15 — Simpler navigation and study dashboard

Version 80 gives beginners a welcome card and returning learners a next step, daily progress and one suggestion. Courses has a fixed order. Practice groups study activities, and Progress holds the weekly plan and exam goal. Shared controls use three variants and a warm palette. Browser coverage checks both themes, card spacing, viewport fit, navigation and computed colours. See `screenshots/ux2/`.

## 2026-12-15 — Home, Courses, Diary and startup

Reordered Home, compacted course cards and exam dates, added a Courses directory and weekly task controls, and clarified button styles. Diary now supports romaji, katakana and one to five sentences with accessible feedback. Added lesson title validation, converter cases and browser coverage across themes and widths. Version 78 reuses cached assets and lets the app open after the progress merge while uploads finish in the background. Screenshots are in `screenshots/ux/`.

## 2026-12-15 — Stage J, Make practice from your own text

Reading → Practice with your own text finds course words locally and optionally adds a five-question AI quiz.

The local reader accepts up to 2,000 characters. Only explicit saves keep passages (latest 10) or personal cards (up to 500). Personal cards use the existing review queue. Tests cover grouping, device merges, lookup, AI questions, storage boundaries and a review session.

## 2026-12-15 — Stage I, AI weekly study coach

Home shows a weekly checklist based on study history. Optional AI personalization uses anonymous study statistics.

The rules cover reviews, lesson progress, missed items, mock performance and daily goals. New mock attempts retain scores by question type. The weekly summary excludes learner text. The optional rewrite is cached and limited to the supplied routes. Tests cover different study profiles, link validation, saved checks and repeat visits.

## 2026-12-15 — Stage H, Pronunciation score

Choose Pronunciation score in lesson speaking practice to compare a recording with an AivisSpeech example.

Added 75 reference clips and a --shadow option to the audio tool. Rhythm uses 10 ms energy frames and dynamic time warping. Pitch uses voiced frames relative to the speaker median. Word similarity uses recognition where supported. The highlighted word is an estimate. Unit tests use tones and browser tests inject buffers with and without transcripts.

## 2026-12-15 — Stage G, AI diary corrections

Diary rotates 60 prompts across three levels and lets you save writing with or without AI feedback.

Write 3–5 sentences (up to 400 characters). Optional feedback shows a word-level comparison, notes and validated grammar links. The calendar retains the latest 200 text entries. Saving earns 10 XP. Tests cover diffs, links, merged entries, feedback and the notebook.

## 2026-12-15 — Stage F, AI role-play missions

Open Talk → Practice missions for 30 role-plays with goals, useful words and offline examples.

Each level has ten original scenes with four-line sample dialogues, two goals and five linked course words. Practice with voice or text when AI is available. Validated goals update the checklist and corrections enter the notebook. A first completion earns 10 XP. Added a content checker and unit and browser coverage including offline mode.

## 2026-12-15 — Stage E, Daily goal, XP, badges, weekly league

Choose a daily goal of 20, 50 or 100 XP in Settings. Find badges under Progress and optionally join the weekly league with an account.

The home ring tracks daily XP. First step passes and first story completions earn XP alongside correct reviews and completed mocks. The diary award is available for Stage G. Daily counters merge per installation and retain 400 dates. Goal days extend the streak with up to two freezes. Added 21 badges and an optional weekly leaderboard with generated aliases and shared ranks. League scores are limited to 14,000 per week and 2,000 per write. Run npm run test:rules against the emulator and deploy firestore.rules before enabling league access in production.

## 2026-12-15 — Stage D, Kanji building blocks and memory stories

Kanji cards show components and a memory story. Select a part to see related kanji and their meanings.

Added 656 original memory stories, a component index, a dedicated font subset and a checker for coverage and meanings. Missed kanji reviews show the story. Tests cover the data and the path from a card to the shared-component list.

## 2026-12-15 — Stage C, Grammar reviews

Grammar reviews draw fresh fill-in sentences and link back to the lesson explanation.

All 381 points have six or more distinct fills, including 562 new supplemental questions. The checker validates lesson and surface-form coverage, IDs, answer choices and question counts. Tests exercise every pool, correct and incorrect rescheduling and study links. Fixed exams and the scheduler are unchanged.

## 2026-12-15 — Stage B, Graded reading library

Reading opens 45 original stories as you complete lessons. Listen to each story, tap words, reveal English and answer three questions.

The library includes 15 stories per level, 135 questions and 45 paragraph-timed AivisSpeech tracks (47 minutes 20 seconds). Each story has eight key words. The index, story files and lesson vocabulary checks run in check:data. The browser test covers gating, lookup, translations, playback position, completion and reopening. Read status merges by story.

## 2026-12-15 — Stage A, tap words for meanings

- Expanded the N5–N3 lookup index with common spellings, potential forms and verb exceptions. Kept particles and polite endings separate from similar-sounding nouns. Lesson pages limit matches to vocabulary through that lesson.
- Added an accessible dialog to lessons, kana readings, chat and the mistake notebook. It links to the source lesson, plays available audio or a Japanese device voice and adds the existing vocabulary ID to Reviews. The default-on preference uses the existing settings sync.
- Disabled lookup in exams, quizzes, answer choices and hidden-meaning cards. Added sentence, sync, touch, keyboard, theme and exam regression tests. Updated the offline cache to v68.
- Lookup uses longest matches from the course. Unrecognized text remains plain. When readings coincide, vocabulary cards use the exact ID and ordinary text prefers the earliest lesson.

## 2026-12-15 — Lesson practice revisions

- Rewrote 2,256 practice questions across lessons 1–75. Retained question IDs, fixed questions and 40 questions per lesson. English translations follow the explanations.
- Rebuilt kana tables. N3 reading prompts use the corresponding course sentence in kana mode to avoid displaying the answer.
- Added prompt quote, particle answer and earlier-level grammar checks to the data validator. Bumped the offline cache to v65.

## 2026-12-14 — N3 audio with AivisSpeech; review of Codex's question banks

- All 190 N3 listening clips were made again with AivisSpeech (morioki, まお, fumifumi), like N5 and N4. Every file decodes, and none is under 2 s.
- The reading check found 22 wrong kana in N3 listening (お父さん→おちちさん, 日曜日→にちようひ, 辛い→つらい for spicy, 家→や, 一か月→いちかげつ, 四日→よんか, 九時→きゅうじ, この後で→このごで…). They are fixed in FIXES (build_listening.py), the data and data/n3/kana.json are rebuilt, and those 24 clips were made again.
- Codex's Stage 2 banks (2,256 "practice" questions) have quality problems: English in the question gives the answer away, many vocab items have several correct answers, and there are too many N5 particle drills at N4/N3. See "Review of Stage 2" and its fix prompt in docs/no-repeat-questions.md.
- Codex's full `npm test` had one failure: the AI e2e timed out while the machine was busy. It passes alone.

## 2026-12-14 — larger practice banks

- Expanded 75 lessons to 3,000 stored questions and added 30 checkpoint reading passages. Existing course examples also support new bilingual cloze and order exercises. Added N4 kana data and refreshed N5 and N3 readings.
- Drills and fresh practice exams use the expanded pools. The 15 numbered papers retain their selections. The listening expansion and N3 voice replacement remain blocked by AivisHub HTTP 403 during startup.

## 2026-12-14 — review of Codex's N3 lessons 56–75, checkpoint listening and question history

- Checked: 1,687 N3 sentence questions (lessons 51–75) all use kanji, are 16–34 characters long, have one blank, 4 different choices, an answer that matches the word and an English translation, with no duplicates. 150 grammar points, explanations 121–268 characters (lessons 66–75 went from about 85 to about 170). Checkpoint 11–15 listening: 45 items, conversations 100–196 characters. A sampled answer was right.
- Fixed in Codex's question history (44aaaea): a sentence question that had been seen was never asked again, so after one pass the lesson test and vocab practice lost their sentence questions. Now unseen sentences come first and seen ones still return. New unit test (fails before the fix, passes after). sw n5-v62.
- Still open: N3 audio is Open JTalk; the AivisSpeech prompt is in docs/audio-howto-codex.md. Stage 2 of docs/no-repeat-questions.md (bigger banks) is not started.
- Checks: lint, check:data, audit checklist, full `npm test` passed on Codex's push. After the fix: unit 37/37, the lesson e2e tests and the "two lesson tests" e2e passed.

## 2026-12-14 — question history

- Lesson tests, checkpoints, drills and random exams now prefer unseen material. Progress merges the latest timestamps across devices and retains up to 20,000 entries. Fixed papers keep their seeded selections.

## 2026-12-14 — N3 lessons and checkpoint listening

- Completed the sentence and grammar revisions through lesson 75. All 1,687 prompts have kana entries.
- Rewrote the 25 task, point and summary scripts in checkpoints 11–15 and regenerated their MP3s. Answer positions are unchanged.

## 2026-12-14 — progress lists, Dictionary, no Mock tab

- The Words, Kanji and Grammar tiles on Progress open `#/progress/words|kanji|grammar`. Each list shows what you've learned, grouped by lesson, with its strength and a filter. Tap an item to open it for revision.
- The sidebar has no "Mock exams" link: mocks open from the N5, N4 and N3 course pages. "Search" is now "Dictionary". sw n5-v60.
- Planned: no repeated questions N5–N3 (bigger banks + per-learner seen tracking). The idea and the Codex prompt are in docs/no-repeat-questions.md.
- Checks: lint, full `npm test` (unit + all browser tests + N3 exam browser) passed. The new e2e test covers tiles, lists, filter, Dictionary and the missing Mock tab.

## 2026-12-14 — N3 audit (review of Codex's work)

See docs/n3-audit.md. Fixed: 369 N3 kanji missing from the subset fonts (rebuilt + unit test), 351 wrong kana readings (私→わたくし, 何を→なんを, 日本→にっぽん…) in data and sources + converter fix, n3-exam-browser Playwright import, footer credits. Open: weak N3 sentence questions, short listening scripts, short grammar explanations (prompts in the audit file).

## 2026-12-14 — N3 lessons 51–75

N3 follows the existing course flow. The 25 lessons include 1,687 words with
fill-in practice, 150 grammar points, 250 lesson questions and 370 kanji.
Checkpoints 11–15 lead to five timed practice exams and 17 drills. Shared
placement, study plans, search, progress, reminders and admin views support the
new level. The N5 and N4 course data stayed unchanged.

- Passed 33 unit tests, 57 browser tests and the separate N3 exam browser suite.
- Lint, course data checks, audit checklist and CSS comparison passed. All 190
  N3 audio files decoded successfully with ffmpeg.
- The Firestore emulator download failed, so the rules suite could not start.
  Official JLPT format verification and language review remain open. See the
  [N3 plan](../n3-plan.md) and [syllabus](../n3-syllabus.md).

## 2026-12-14 — session 9: admin mode + content editor

- **Admin mode**: the admin account (admins/{uid}, checked with `documents:batchGet` so learners get no 404) sees only Dashboard, Content and Preview site, also after a reload (cached per account in `n5-admin`, re-checked in the background; logout forgets it). Fixes "reload shows the learner site".
- **Content editor** (`#/admin/content`, docs/admin.md): search all data, edit any field, add/duplicate/delete items, validation, review of changes, publish as one commit via the GitHub API with the owner's fine-grained key (browser-only). `app/js/jsonfmt.js` patches only the edited lines (unit test: every data file, random edits). Sentence questions also update `tools/sentences/*.txt` (checked identical to `build_sentences.py`). CSP: `api.github.com` added to connect-src.
- Tests: e2e "admin mode", "admin content editor" (fake GitHub), unit jsonfmt.

## 2026-12-13 — session 8: admin dashboard + four learner features

- **Admin dashboard** (`#/admin`, docs/admin.md): `tools/admin-stats.mjs` (GitHub Actions every 6 h) writes totals only to `admin/stats`; the `ADMIN_EMAIL` secret marks `admins/{uid}`; rules let only that account read. Charts: active learners and sign-ups per day, lesson funnel, streaks, goals, tests, hardest items, site health. Tests: unit (logic), emulator (job + rules), e2e.
- **Placement test** (`#/placement`): 10 stages × 5 questions; stops at the first stage below 4/5; sets "studied before" and the level. Linked from Home (new learners) and Settings.
- **Writing practice** (`#/lesson/:n/write`, `#/kana/:s/:u/write`): draw each stroke; checked for place, shape, direction, order (`app/js/handwriting.js`, unit-tested matcher).
- **Mistake notebook** (`#/mistakes`): misses from lesson quizzes, tests, checkpoints and mocks (`store.noteAnswer`, 150 max, synced and merged); two right answers clear one. Placement and reviews don't add to it.
- **Speaking practice** (`#/lesson/:n/speak`): shadowing the lesson's grammar examples with browser speech recognition; match score from `app/js/shadow.js`.
- Also: App Check status check in Settings; accounts 13+; Search Console tag; voice licences saved (IP-03 PASS); password-policy error message.
- Owner steps added: paste the new `firestore.rules`, add `ADMIN_EMAIL`, run "admin stats" (OWNER_TODO 8b).

## 2026-12-13 — session 7b: owner setup, App Check

- Owner: rules deployed, reminder secrets added (both test runs green), Brevo sender set, notification key live.
- **App Check (T-09):** `app/js/appcheck.js` (reCAPTCHA v3 → `exchangeRecaptchaV3Token` → `X-Firebase-AppCheck` on Firestore and AI Logic requests; token cached until 5 min before expiry; loaded only when a logged-in or AI request needs it; works without a token until enforcement). Site key set; **off until the owner sends the Firebase App ID**. CSP allows reCAPTCHA. e2e: fake reCAPTCHA + exchange, every Firestore request carries the token, not loaded for logged-out visitors.
- Privacy policy and terms: contact email, reCAPTCHA notice; Settings shows the reCAPTCHA notice (badge hidden). Search Console verification tag added.
- Tests: unit 22, all browser tests pass.

## 2026-12-13 — session 7: Phases 7 and 8, owner to-do list

- **Exams (T-11):** a refresh or closed tab resumes the mock (answers, 見直し marks, section, timer; 2 h; this tab only); missing listening clips are announced before the recording with Retry / Start anyway; "Report a problem with this question" (GitHub issue, question only).
- **Accessibility (T-13):** axe-core in e2e on 12 pages in light and dark, no serious/critical issues; the import file input got a label. **SEO:** canonical, Open Graph, robots.txt, sitemap.xml. Lazy views not done.
- **Privacy and terms (T-14):** privacy.html rewritten (reminders, Brevo, push, Google sign-in, Gemini free-tier use, microphone, retention, rights, children); new terms.html; linked from footer, sign-up and Settings; both marked draft until legal review.
- **Deploy gate:** deploy job after tests in test.yml, off until the owner sets Pages → GitHub Actions and `DEPLOY_FROM_ACTIONS=true`.
- Removed a committed emulator log. New: docs/OWNER_TODO.md (everything only the owner can do, in order).
- Tests: unit 22; all browser tests incl. new exam-resume and accessibility tests — pass.

## 2026-12-13 — session 6c: Phase 6 (CI and monitoring)

- Actions pinned to commit SHAs, `permissions: contents: read`, Playwright pinned (1.63.0), `npm run lint` (ESLint 9: undefined names, unused code, no innerHTML) in CI; 13 unused imports/variables removed.
- `.github/dependabot.yml` (npm + actions, monthly); `.github/workflows/uptime.yml` (daily; opens one issue when the live site or its lesson data fails).
- Not done: gated deploy (owner O-06), client error reports.

## 2026-12-13 — session 6b: email links fixed, Phase 5 (CSP, fonts), T-07

- **Email links:** checked: the API key's website restriction refuses Firebase's own action page (`…firebaseapp.com`, "Permission denied") while the site's origin works, so Firebase's page always says "expired or already used" though the link is unused. The confirm-email and reset pages now take the pasted link and use it on the site. Owner fix: set the action URL, or allow the firebaseapp.com origin on the key (docs/accounts.md).
- **T-06:** meta CSP (no inline script: `app/js/boot.js`; skip-link handler in main.js), referrer policy, fonts self-hosted and subset (1.6 MB for 7 files, 970 kanji; `tools/subset-fonts.sh`), privacy.html CSP. e2e: any CSP violation or Google Fonts request fails the test.
- **T-07:** broken hash → Page not found; import over 850,000 chars refused; cloud save over 890,000 chars refused with a clear message.
- Tests: unit 22, all browser tests (CSP check on every page), pass.
- App Check (T-09) still blocked on the owner (O-05).

## 2026-12-13 — session 6: Phase 4 (reminders) + sign-up confirms email

- **Streak reminders:** Settings → time, notifications on this device (standard Web Push with VAPID keys, no Firebase Cloud Messaging needed), email. Saved to `remind/{uid}` (rules: field/type checks, ≤10 devices, the sender-only fields can't be written by the app, 10 s throttle). Hourly GitHub Actions workflow `reminders.yml` runs `tools/reminders.mjs`: streak at risk, daily nudge, come-back after 3/7/14 days, exam eve; one a day; email only to confirmed addresses (Brevo free plan). Dead push subscriptions are removed. Not done: milestone messages, weekly summary.
- **Sign-up:** "Continue with Google" or "Continue with email"; email accounts see "Confirm your email" and can't go on until the link is clicked (resend with a 60 s wait; auto-check when the tab comes back). Accounts made before 2026-12-13 are not asked. The Account page banner is gone. Our link page says "already confirmed" for a spent link instead of an error.
- The "expired or already used" page the owner saw is Firebase's own page (action URL not set yet): see docs/accounts.md, step 3.
- Tests: unit 21; rules 5 + sender 1 (emulator, local HTTPS push service); all browser tests incl. the new confirm-email gate.
- Owner: docs/reminders.md (VAPID keys, service account, GitHub secrets, Brevo) and docs/accounts.md step 3.

## 2026-12-13 — session 5b: Phase 3 (accounts) + N4 listening pictures

- **Continue with Google** (no SDK): Google's sign-in page → ID token (state + nonce checked) → `accounts:signInWithIdp`. An existing password account is never taken over: the learner logs in with the password, then **Connect Google** on Account. Button appears once the owner sets `GOOGLE_CLIENT_ID` (docs/accounts.md).
- Own pages for Firebase email links (`?mode=resetPassword|verifyEmail|verifyAndChangeEmail&oobCode=…` → `#/action`): choose a new password, email confirmed.
- Account page: email-confirmed status + resend; change name, email (verified link), password; Google connect; delete now needs the password (or the email for Google-only accounts) and changes nothing if wrong (T-05). Logging in asks before adding guest progress to an existing account (T-05). Confirm-email sent on sign-up (T-10).
- N4 listening: all 18 もんだい1 questions now have pictures (was 3); 10 more Fluent Emoji (MIT) added. New e2e checks every もんだい1 question in N5 and N4 has a picture panel.
- Tests: 20 unit, all browser tests (3 new account tests + pictures), 4 rules tests — pass.
- Owner: steps in docs/accounts.md "Extra setup" (deploy rules, Google provider + client ID, email action URL).

## 2026-12-13 — session 5: Phase 2 (data integrity) + plan prediction

- Study goal: the card no longer asks "studied before" (still optional in Settings). The plan gets the learner's own pace on the site (lessons passed since first study day) and shows a **Prediction** (AI, or a plain one from the pace when AI is off).
- **Phase 2 done (T-03 + T-04):** saves are `documents:commit` with a version precondition (`currentDocument.updateTime`/`exists:false`) and a server-time stamp `at`; on conflict or a too-early save the app pulls, merges and saves again after 10.5 s (≤3, then backoff); waits out the 10 s gap instead of being refused; skips saves that would change nothing; remembers the last save time across reloads; settings merge by server time (CLK-01).
- Rules: only own doc; keys progress/updated/at; `at == request.time`; updates only > 10 s after the last; legacy docs without `at` allowed once. `tests/rules.test.mjs` on the emulator (`npm run test:rules`, in CI with Java 21): 4 tests pass. REST request shape and error statuses checked against the emulator.
- Tests: unit 20, all browser tests (new "two devices open at once keep both devices' progress"), rules 4 — all pass.
- **Owner must deploy the rules (O-07):** `npx firebase-tools deploy --only firestore:rules --project n5-japanese-38ab9`. Until then the app falls back to saving without the stamp (old rules refuse the `at` field).
- Next: Phase 3 (accounts).

## 2026-12-13 — session 4b: logo, 5 N4 mocks, streak freeze, IP note

- New logo for site and app: 道 seal on a three-station line (`app/icon.svg`, PNGs, maskable), drawn from the IPAGothic outline so no font is needed (`tools/make_icons.py`, `tools/make-icon-png.mjs`; ATTRIBUTION.md). Manifest name/description now say N5 and N4.
- N4 mock exams: 5 fixed + random (was 1 + random). Format checked against jlpt.jp (115 min: vocabulary 25, grammar/reading 55, listening 35). Mock 1 has its own reading/listening; mocks 2–5 have their own language-knowledge questions and use checkpoint 7–10's reading/listening plus a mix. **Open:** own reading + recorded listening for N4 mocks 2–5 (needs AivisSpeech engine for audio).
- Streak freezes: earned every 7 days (max 2), each covers one missed day; shown on Home and course pages. Unit test added (20 unit tests).
- docs/legal/PATENT_AND_IP.md: honest patent assessment (likely not grantable; already public) + invention disclosure + better options (copyright, trademark).
- Phase 2 (T-03/T-04) not started this prompt: deferred to keep within the owner's token budget.

## 2026-12-13 — session 4: phase plan + Phase 1 (study goal)

- Remaining work is now split into phases, one per owner prompt: see [PHASES.md](PHASES.md).
- **Phase 1 done:** pick the JLPT level (N5/N4), then the date; "studied before up to lesson n" (those lessons count as done and show "Studied before"); pace by the day and by the week; an AI week-by-week study plan, made once per goal and checked (each lesson left exactly once, in order), with an even-pace fallback. New: `app/js/studyplan.js`; changed: store.js (settings.examLevel, settings.known, plan), plan.js (paceWords), views/home.js, settings.js, progress.js, CSS.
- Tests: unit 19 (new "study plan: …"); e2e: exam goal test updated + new "exam goal: N4 with 12 lessons studied before; the AI plans once …".
- **Next:** Phase 2 (T-03 + T-04).

## 2026-12-13 — session 3 (handover phase)

- **Current task:** none — handover complete.
- **Done earlier today:** audit + register (commit 12581f3), Batch 1 (3dfc890), Batch 2 (070197f). Baseline tests at fdc9618: 16 unit / 49 e2e pass. After Batch 2: 18 unit / 52 e2e pass, `npm run check:data` pass.
- **Next action:** follow docs/production/AGENT_HANDOVER.md; continue from **T-03** (Prompt 1).

### 2026-12-13 — new finding fixed: SYNC-01 push before pull (data loss)
- `app/js/sync.js`: if the first cloud read failed (offline, 5xx, read quota exhausted), the retry pushed this device's copy without merging the cloud copy, overwriting newer progress from other devices. Now nothing is pushed until a pull+merge succeeded in this session (`pulled`, `pullMerge()`); also fixed an unhandled rejection from the internal `pushing` promise.
- Test: e2e "accounts: a device that couldn't read the cloud never overwrites newer cloud progress" — fails on the old code ("the cloud still has lesson 1 …"), passes now. Full suite running.
- Docs written: CODEBASE_CONTEXT.md, SECURITY_AUDIT.md, SCALABILITY_PLAN.md (moved from docs/audit/capacity.md + §7–9). Checklist now generated as docs/production/MASTER_CHECKLIST.md. Next: ARCHITECTURE_BLUEPRINT, IMPLEMENTATION_TASKS, AGENT_HANDOVER.
- Full suite after SYNC-01 fix: unit 18/18, all browser tests passed (EXIT 0). Committing now.

### 2026-12-13 — handover complete
- Added IMPLEMENTATION_TASKS.md (T-01…T-14, O-01…O-10, L-01…L-04), AGENT_HANDOVER.md (order, commands, 5 ready-to-use prompts). docs/audit/HANDOFF.md removed (superseded).
- Modified files this session: app/js/{ai,auth,cloud,main,store,sync,tutor}.js, app/js/views/{account,exam,jlpt,settings}.js, tests/{e2e,unit.test}.mjs, tools/{audit_checklist.py,measure_sync.mjs}, docs/audit/*, docs/production/*, SECURITY.md, README.md, .github/workflows/test.yml.
- Tests: last full run after the SYNC-01 fix — unit 18/18, browser 54/54 ("all browser tests passed"), check:data pass. Docs-only changes after that.
- Blockers: owner console steps O-01…O-10; legal L-01…L-04; Blaze decision.
- Remaining risks: API-02 lost updates across two open devices; quota drain by a script (AZ-02, SEC-06); no backups; no load test.

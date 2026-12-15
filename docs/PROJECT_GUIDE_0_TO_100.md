# Nihongo Michi (日本語の道) — the complete guide, from 0 to 100

> **December 2026 update** — Lessons 51–75 are now available. Sections 13 and 14 below record the original N3 brief. See the [N3 plan](n3-plan.md) for implementation status and remaining verification.

This one file explains the whole project: what it is, what was built and how, where every file and
setting lives, which keys exist and where they are kept, how to run and test it, and **exactly what to do
next (JLPT N3)**, step by step, for another AI coding agent (OpenAI Codex, Google Antigravity) or a person.

> Full prompt-by-prompt history: `docs/PROJECT_HISTORY.md`.
>
> **Agent: read this file first, then `docs/production/AGENT_HANDOVER.md`, then the file for your task.**
> Follow section 12 ("Rules") always. Section 14 is the N3 plan with ready-to-paste prompts.

Last updated: 2026-12-14 (after the admin mode + content editor, commit `e681fbb`).

---

## 1. What the project is

- A free website to learn Japanese: **kana → JLPT N5 → JLPT N4**. N3, N2 and N1 show "Coming soon".
- Live site: **https://jeshnavvelagapudi07.github.io/n5/**
- Code: **https://github.com/jeshnavvelagapudi07/n5** (branch `main`; every push to `main` goes live).
- Owner contact on the privacy and terms pages: jeshnavvelagapudi07@gmail.com. Minimum age: 13.
- Lessons follow the **order** of the Minna no Nihongo textbook (lessons 1–25 = N5, 26–50 = N4), but all
  explanations, sentences, questions, passages and recordings are **original**. Nothing is copied from the
  textbook, the JLPT, NAT-TEST or any other site.
- Everything is **free**: GitHub Pages hosting, Firebase free (Spark) plan, GitHub Actions, Gemini free tier,
  Brevo free tier. No credit card anywhere. Never click "Start free trial", "Upgrade" or "Blaze".

### What a learner gets
- Reading → Practice with your own text finds course words locally and optionally adds a five-question AI quiz.
- Home shows a weekly checklist based on study history. Optional AI personalization uses anonymous study statistics.
- Choose Pronunciation score in lesson speaking practice to compare a recording with an AivisSpeech example.
- Diary rotates 60 prompts across three levels and lets you save writing with or without AI feedback.
- Open Talk → Practice missions for 30 role-plays with goals, useful words and offline examples.
- Choose a daily goal of 20, 50 or 100 XP in Settings. Find badges under Progress and optionally join the weekly league with an account.
- Kanji cards show components and a memory story. Select a part to see related kanji and their meanings.
- Grammar reviews draw fresh fill-in sentences and link back to the lesson explanation.
- Reading opens 45 original stories as you complete lessons. Listen to each story, tap words, reveal English and answer three questions.
- **Tap words for meanings** is on by default in Settings. On learning pages, select an underlined word to see its reading, meaning, level and lesson. Add it to Reviews or listen when audio is available. The dictionary uses local course data and stays off during quizzes and exams.
- **Kana course**: hiragana and katakana units, practice, tests with typing, speed reading (`#/kana`).
- **50 lessons** (`#/lesson/1` … `#/lesson/50`). Each lesson: goal → words (in parts) → grammar points →
  practice → lesson test → kanji → kanji test → self-check. Plus **Write** (kanji handwriting,
  `#/lesson/:n/write`), **Speak** (shadowing with speech recognition, `#/lesson/:n/speak`) and **Talk**
  (AI tutor Sora, `#/lesson/:n/talk`).
- **Reviews** (`#/reviews`): spaced repetition (4 h → 8 h → 1 d → 2 d → 1 w → 2 w → 1 mo → 4 mo → done).
- **Mistake notebook** (`#/mistakes`): every wrong answer, to practise again.
- **Checkpoints** after every 5 lessons (`#/checkpoint/1` … `/10`): reading + recorded listening.
- **Mock exams** in the real JLPT format, with timer and scoring: N5 mocks 1–5 (`#/mock/1`…), N4 mock 1
  plus a random exam (`#/n4/mock/…`), and drills for each もんだい type. N4 mocks have **no furigana**.
- **Placement test** (`#/placement`), exam date countdown + study plan, streaks, progress page
  (`#/progress`), search (`#/search`), settings (`#/settings`: theme, kana/kanji display, voice…).
- **Accounts**: email + password or Google; progress saved to the cloud and merged across devices.
- **Streak reminders** by web push and email.
- **AI help** (Gemini): "Explain with AI" under wrong answers, "Ask the AI about this grammar", Sora chat.
- Installable app (PWA), works offline once loaded, light and dark mode.

### What the owner (admin) gets
- Log in with the admin account → only the admin pages: **Dashboard** (`#/admin`, totals every 6 hours),
  **Content** (`#/admin/content`, edit everything and publish to GitHub), **Preview site**. See `docs/admin.md`.

---

## 2. Technology (frameworks and tools)

| Part | What is used | Notes |
|---|---|---|
| Front end | **Plain JavaScript ES modules**, no framework (no React/Vue) | `app/js/`. A tiny `h()` helper makes DOM elements (`app/js/ui.js`). `innerHTML` is banned by ESLint (security). |
| Routing | Own **hash router** (`app/js/router.js`) | URLs look like `#/lesson/3/vocab/2`. Works on any static host. |
| Styles | **Tailwind CSS v4** CLI + own design system (`app/css/ds/*.css`) | Source `app/css/src.css` → built `app/css/app.css` (committed). Run `npm run build:css` after any CSS edit. Design rules: `docs/design-system.md`. |
| Animation | **Motion 12** (vendored, `app/vendor/motion.js`) | Rebuild with `npm run vendor:motion`. |
| Data | **JSON files** in `data/` | Loaded at run time by `app/js/data.js`. |
| Offline | **Service worker** `sw.js` | Network first, cache as fallback. **Bump `VERSION` and add new eagerly-loaded JS files to `SHELL` when you change app files.** |
| Accounts | **Firebase Authentication** (REST API, no SDK) | `app/js/auth.js`. Email/password + Google (own OAuth flow). |
| Cloud progress | **Cloud Firestore** (REST API) | One document per learner `users/{uid}` (`app/js/cloud.js`, `sync.js`). Rules in `firestore.rules`. |
| Abuse protection | **Firebase App Check** with reCAPTCHA Enterprise | `app/js/appcheck.js`. Currently *monitoring*, not enforced. |
| AI | **Google Gemini** (via Firebase AI Logic / Gemini API) | `app/js/ai.js`, `tutor.js`, `aiui.js`. `docs/ai.md`. |
| Speech | Browser **Web Speech API** (speak + recognise) | `app/js/tts.js`, `voice.js`, `shadow.js`. |
| Listening audio | **AivisSpeech** engine (free, local) → MP3 | `tools/make-audio-aivis.py`. Voices: morioki, まお, fumifumi (ACML 1.0 licence, credited in the footer and `ATTRIBUTION.md`, records in `docs/legal/voices/`). |
| Stroke order | **KanjiVG** paths | `data/strokes.json`, made by `tools/make-strokes.mjs`. |
| Dictionary | **JMdict** (EDRDG, CC BY-SA 4.0) | Word meanings. |
| Word order | **MinnaNoDS** word lists | For the book's word order only. |
| Pictures | **Fluent Emoji** (Microsoft, MIT) | Listening pictures. |
| Reminders | **GitHub Actions** cron + **web-push** (VAPID) + **Brevo** email | `tools/reminders.mjs`, `docs/reminders.md`. |
| Admin stats | **GitHub Actions** cron + **firebase-admin** | `tools/admin-stats.mjs`, `docs/admin.md`. |
| Content editor | **GitHub REST API** (Git Data API) | `app/js/github.js`, `jsonfmt.js`, `views/content.js`. |
| Tests | **Node test runner**, **Playwright** (Chromium), **Firebase emulator** | `tests/`. |
| Lint | **ESLint 9** | `eslint.config.js`. |
| Data tools | **Python 3** scripts | `tools/*.py`. Always run with `python3 -I`. |
| Hosting | **GitHub Pages** from branch `main` (root) | Optional: deploy only after tests pass (`DEPLOY_FROM_ACTIONS`, see §9). |

Node 22 and Python 3.12 are what CI uses.

---

## 3. Folder map

```
index.html            page shell (header, rail/bottom nav, <main>, footer) + Content-Security-Policy meta tag
privacy.html terms.html  legal pages (13+, contact email, what is stored)
sw.js                 service worker (VERSION, SHELL list)
manifest.webmanifest  PWA manifest      robots.txt sitemap.xml   (Search Console verified)
firestore.rules       Firestore security rules (paste into Firebase console to deploy)
firebase.json         emulator config for tests
app/
  css/src.css, css/ds/*.css (design system), css/app.css (built)
  js/main.js          routes, shell, auth gating, admin mode
  js/router.js        hash router + "leave unfinished test?" guard
  js/data.js          loads data/ JSON (levels n5 = lessons 1–25, n4 = 26–50)
  js/store.js         progress in localStorage, merge, streaks, mistakes notebook
  js/gen.js quiz.js srs.js   question generation, quiz runner, spaced repetition
  js/auth.js cloud.js sync.js appcheck.js   accounts and cloud
  js/adminmode.js github.js jsonfmt.js      admin mode and content editor
  js/ai.js tutor.js aiui.js voice.js tts.js audio.js shadow.js handwriting.js strokes.js
  js/views/*.js       one file per page group (home, lesson, kana, jlpt, exam, reviews, progress,
                      settings, account, chat, search, admin, content, placement, write, mistakes, speak, styleguide)
  vendor/motion.js    icons, fonts (subset), icon.svg …
data/
  kana-reading.json   kana speed-reading passages
  strokes.json        stroke paths (generated)
  n5/ and n4/:
    lessons.json      lesson list: id, theme, canDo, vocab info, grammar titles, kanji, files, checkpointAfter
    outline.json      (n4) syllabus outline
    vocab/lesson-XX.json      {lesson, parts, words:[{id, part, kanji, kana, romaji, meaning, type, …}]}
    grammar/lesson-XX.json    {lesson, points:[{id, pattern, title, formation, explanation, notes[], examples[{ja,kana,en}]}]}
    tests/lesson-XX.json      {lesson, questions:[{id, type, grammar[], q, choices[], answer, why} | order questions]}
    sentences/lesson-XX.json  GENERATED from tools/sentences/*.txt — never edit by hand
    kanji.json        [{char, lesson, list, strokes, meanings[], on[], kun[], examples[]}]
    reading/checkpoint-N.json, reading/mock-N.json      passages + questions
    listening/checkpoint-N.json, listening/mock-N.json  items: intro, script[], question, choices, answer
    paraphrase.json, vocab-questions.json               mock-exam question pools
    kana.json         (n5) kana conversion table, GENERATED by tools/build_kana.py
audio/listening/*.mp3 recorded listening (n5-cp1-l1.mp3, n4-mock1-l3.mp3, …)
tools/                Python/Node scripts that build and check data (see §6)
tests/                unit.test.mjs, e2e.mjs (Playwright), rules/reminders/admin-stats tests (emulator), serve.mjs
docs/                 all documentation (this file, accounts, admin, ai, reminders, design-system, syllabi, audit, production)
.github/workflows/    test.yml, admin-stats.yml, reminders.yml, uptime.yml
store/                app-store listing material (Microsoft, Samsung)
```

Item ids are permanent (`n5-l1-v1` word, `n5-l1-g1` grammar, `n5-l1-q1` test question, `k:字` kanji
review key). Learners' review progress uses them: **never rename or reuse an id.**

---

## 4. History: what was built, in order

1. Research: Minna no Nihongo lesson order, JLPT N5 format, learning-site patterns (`docs/research.md`).
2. N5 curriculum and data: 25 lessons, grammar (5 batches), kanji with example words, lesson tests,
   reading + listening for checkpoints 1–5 and mock 1 (`docs/n5-syllabus.md`, `docs/learning-structure.md`).
3. Website: static, offline, tested. Kana-only display mode, separate kanji tests.
4. Accounts with Firebase (email, later Google), per-user cloud progress, lossless merge.
5. Level picker (Kana, N5, N4, N3–N1 coming soon), kana course, sentence fill-ins for every word.
6. Redesign with Tailwind v4 + own design system; full JLPT N5 mock exam like the test centre.
7. Recorded listening (VOICEVOX first, now AivisSpeech), illustrations, mocks 2–5 with own content.
8. Exam countdown + study plan, PWA install, もんだい drills, "practise my mistakes", stroke order.
9. AI: explain mistakes, grammar questions, Sora tutor with lesson missions and voice.
10. Store listing material (Microsoft Store, Samsung).
11. **N4** in 9 stages (`docs/n4-plan.md`): outline, 1129 words, site, 97 grammar points, 166 kanji,
    228 test questions, checkpoints 6–10, N4 mock 1 + random exam, 1129 sentences.
12. Production audit: `docs/audit/register.json` + checklist tool; security fixes (shared-device logout leak,
    unofficial-score notice, SECURITY.md), App Check, 10-second save limit in rules, streak reminders.
13. Session 8: admin dashboard, placement test, kanji handwriting, mistake notebook, speaking practice.
14. Session 9: admin-only mode (fixes "reload shows the learner site") and the **content editor**.

Detailed log: `docs/production/PROGRESS.md`. Open owner tasks: `docs/OWNER_TODO.md`.

---

## 5. Keys, secrets and accounts — what exists and where it lives

**Never put a secret in the repository, in chat, or in a prompt.** Public values below are safe (they are
already public in the site's code). Secret values are only in GitHub Actions secrets or Google consoles.

### Public values (in `app/js/config.js`, safe)
| What | Value / where |
|---|---|
| Firebase project | `n5-japanese-38ab9` (Firebase console, owner's Google account) |
| Firebase web API key | in `config.js` (`FIREBASE.apiKey`) — a public identifier, not a secret |
| Google OAuth client ID | `549391498236-qbk1dqkmmbau946tvg8c5p6d3i9h976p.apps.googleusercontent.com` (Google Cloud → APIs & Services → Credentials) |
| App Check | reCAPTCHA Enterprise site key `6Ld9n0YuAAAAAMOlP-QQtiTmrl8MqP_dxnMq0euI`, App ID `1:549391498236:web:d2b2d702fa9b9de3475079` |
| VAPID public key (web push) | `VAPID_PUBLIC_KEY` in `config.js` (must match the secret below) |
| Search Console | `google-site-verification` meta tag in `index.html` |

### Secrets (GitHub → repo → Settings → Secrets and variables → Actions)
| Name | Used by | What it is |
|---|---|---|
| `FIREBASE_SERVICE_ACCOUNT` | admin-stats.yml, reminders.yml | JSON key of a Firebase service account (Firebase → Project settings → Service accounts). |
| `ADMIN_EMAIL` | admin-stats.yml | The admin's login email. Kept secret so it is not in the code. |
| `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` | reminders.yml | Web-push key pair (made with `tools/keys/index.html`) and a `mailto:` subject. |
| `BREVO_API_KEY`, `REMINDER_FROM` | reminders.yml | Brevo (free) email API key and sender address. |
| Variable `DEPLOY_FROM_ACTIONS` | test.yml | Optional; `true` = publish only after tests pass (see §9). |

### Keys kept only in a browser
| Key | Where | Notes |
|---|---|---|
| Content-editor GitHub key | admin's browser localStorage `n5-gh-token` | Fine-grained token, **Contents: read and write on n5 only**, 90 days. Removed on logout. Steps in `docs/admin.md`. |
| Learner's own Gemini key (optional) | learner's browser | `docs/ai.md`. Removed on logout. |

### Consoles the owner uses
- **Firebase console** (project n5-japanese-38ab9): Authentication (providers: email, Google; authorised
  domain `jeshnavvelagapudi07.github.io`), Firestore (rules: paste `firestore.rules` → Publish), App Check.
- **Google Cloud console** (same project): OAuth client, reCAPTCHA Enterprise.
- **GitHub**: repo settings, Pages (source: branch `main`, root), Actions secrets, secret scanning on.
- **Google Search Console**: verified, `sitemap.xml` submitted.
- **Brevo**: email for reminders.

### Firestore data
| Path | Written by | Read by |
|---|---|---|
| `users/{uid}` `{progress (JSON string), updated, at}` | the learner (rules: own doc only, ≤1 save / 10 s, < 900 KB) | the learner |
| `remind/{uid}` | the learner (+ sender fields by the job) | the learner, reminders job |
| `admin/stats` | admin-stats job (service account) | admin only |
| `admins/{uid}` | admin-stats job, for the `ADMIN_EMAIL` account once confirmed | that account only |

---

## 6. Data tools (Python / Node in `tools/`)

| Script | Does |
|---|---|
| `build_n5.py` | First build of N5 `lessons.json` + `kanji.json` (historic) |
| `build_vocab.py`, `vocab_manual.py`, `vocab_manual_n4.py`, `vocab_finalize.py` | Word lists: book order (MinnaNoDS) + JMdict meanings → `data/*/vocab/` and `docs/*-vocabulary.md` |
| `n4_outline.py`, `n4_lessons.py`, `n4_kanji.py`, `kanji_examples.py` | N4 outline, lesson list, kanji and example words |
| `n4_tests.py` + `tools/n4tests/lXX.py` | N4 lesson tests: each `lXX.py` lists questions with helpers `G(point, q, choices, why)` (first choice right) and `O(...)` (word order); the builder shuffles and writes `data/n4/tests/` |
| `format_tests.py` | Rewrites test files one question per line |
| `tools/sets/*.py`, `tools/sets/n4/` | Reading + listening sets for mocks/checkpoints (write `data/*/reading|listening/`) |
| `build_sentences.py` | `tools/sentences/*.txt` (`word-id|sentence with （　）|answer|wrong1|wrong2|wrong3|English`) → `data/*/sentences/` (runs in `check:data`) |
| `build_kana.py` | Kana conversion table `data/n5/kana.json` (rerun after changing Japanese text) |
| `make-audio-aivis.py` | Listening MP3s with AivisSpeech (`python3 -I tools/make-audio-aivis.py [ids…]`; engine on port 10101; needs ffmpeg) |
| `make-strokes.mjs` | KanjiVG → `data/strokes.json` |
| `check_grammar.py`, `check_tests.py`, `check_sets.py`, `check_readings.py`, `check_set_readings.py` | Data checks (part of `npm run check:data`) |
| `admin-stats.mjs` (+ `-logic`), `reminders.mjs` (+ `-logic`) | GitHub Actions jobs |
| `audit_checklist.py` | Regenerates/validates `docs/audit` checklist (`--check` in CI) |
| `subset-fonts.sh`, `make_icons.py`, `make-icon-png.mjs` | Fonts and icons |

---

## 7. Commands

```bash
npm ci                              # install (first time)
npm start                           # local site at http://localhost:8000
npm run build:css                   # after any CSS change (CI fails if app.css is stale)
npm run lint
npm run check:data                  # data checks + rebuild sentences
npm run test:unit                   # fast unit tests
ONLY="admin" node tests/e2e.mjs     # one group of browser tests (name substring)
npm test                            # unit + all browser tests (~10 min)
npm run test:rules                  # Firestore rules + jobs on the emulator (needs Java 21)
python3 -I tools/audit_checklist.py --check
```

Browser tests need Playwright 1.63 Chromium (`npm install --no-save playwright@1.63.0 && npx playwright install chromium`).

---

## 8. How it connects to GitHub

- Repo `jeshnavvelagapudi07/n5`, branch `main`. Clone: `git clone https://github.com/jeshnavvelagapudi07/n5`.
- Work directly on `main` (the owner wants every change pushed): `git add -A && git commit -m "…" && git push origin main`.
- If the push is rejected (the owner sometimes edits on github.com or with the content editor):
  `git pull --rebase origin main`, then push again.
- Each push: GitHub Pages republishes in ~1–2 minutes; `.github/workflows/test.yml` runs CSS check, lint,
  check:data, audit check, all tests, rules tests. GitHub emails the owner if it fails.
- Codex / Antigravity need push access: connect them to the GitHub account (their GitHub app / login) and
  give access to the `n5` repository. Never paste tokens into prompts.

---

## 9. Owner to-dos still open

See `docs/OWNER_TODO.md`. Main ones:
- **App Check → Enforce** later (Firebase → App Check → Firestore/Auth), after monitoring shows almost all
  requests verified; do it before **21 Jan 2027**.
- Optional: publish only after tests pass: Settings → Pages → Source "GitHub Actions" + repository variable
  `DEPLOY_FROM_ACTIONS = true`.
- Optional: ask the MinnaNoDS author about word-list use (issue not posted yet).
- Legal review of privacy/terms by a person (not done).
- Make the content-editor GitHub key (`docs/admin.md`) and renew it every 90 days.

---

## 10. How a level is wired into the site (pattern to copy for N3)

N4 was added like this — N3 must follow the same pattern:
1. `app/js/data.js`: `LEVELS` (`n5: {first:1,last:25}`, `n4: {first:26,last:50}`) and `levelOf(n)` (lesson
   number → folder). Per-lesson loaders build `data/<level>/<kind>/lesson-XX.json`. `has(n, kind)` reads
   `lessons.json` `files` so missing files are never fetched.
2. `app/js/views/home.js`: level cards (`LEVELS` list with `id: "n3"` marked *soon*), course pages
   `home()` / `homeN4()`, route `/n4` in `main.js`.
3. `app/js/views/jlpt.js`: exam config per level — `n4: { lv, LV, base: "#/n4/mock", home, lessons: [26, 50],
   checkpoints: [6..10], exams: 5, own: 1, sections: N4_SECTIONS, pass: {total: 90, lang: 38, listen: 19}, hours }`.
   Routes `/n4/mock`, `/n4/mock/drill/:kind`, `/n4/mock/:n` in `main.js`.
4. Checkpoints `#/checkpoint/:k` use `lessons.json` `checkpointAfter` and the reading/listening files.
5. Audio file names `audio/listening/<level>-<set>-l<N>.mp3`, made by `make-audio-aivis.py` (add the level's
   folder and speed there).
6. Search, progress, reviews, placement, study plan, mistakes, content editor read the level lists —
   search the code for `"n4"` and `26` / `50` and extend each place.
7. Tests: add e2e tests like the N4 ones (search `n4` in `tests/e2e.mjs`), unit data checks, `check:data`.

---

## 11. Session-start checklist for any agent

1. `git pull --rebase origin main`
2. Read this file, `docs/production/AGENT_HANDOVER.md`, `docs/production/PROGRESS.md` (last section).
3. `npm ci`, then `npm run lint && npm run test:unit` to see a green start.
4. Work in small steps; after each step: tests → commit → push. Write what you did at the top of
   `docs/production/PROGRESS.md`.

---

## 12. Rules (do not break)

1. **Original content only.** Never copy textbook, JLPT/NAT sample questions, or other sites' sentences.
   It is fine to follow an official *format* (number of questions, section names, timing).
2. **No secrets in the repo or chat.** Secrets go to GitHub Actions secrets.
3. **Free only.** No paid plans, trials or credit cards.
4. **Never rename or reuse ids** of words, grammar points, questions or kanji.
5. N4 and higher mock exams: **no furigana** in the exam booklet.
6. No `innerHTML` (ESLint rule); build DOM with `h()`.
7. After CSS edits: `npm run build:css`. After app-file changes: bump `sw.js` `VERSION`.
8. `data/*/sentences/*.json` are generated: edit `tools/sentences/*.txt` instead.
9. Don't weaken or delete tests to make them pass; don't claim something works without running it.
10. In English text, use "they/them" for an unknown person.
11. Commit to `main` and push after each finished step.

---

## 13. JLPT N3 — the exam format to copy (verify on jlpt.jp first)

Source to check: https://www.jlpt.jp/e/guideline/testsections.html and the official N3 sample questions
(read for the **format only**; never copy questions). Counts below are the usual ones; the official site wins.

| Section (time) | もんだい | Type | Questions |
|---|---|---|---|
| **言語知識（文字・語彙）** 30 min | 1 | Kanji reading | 8 |
| | 2 | Orthography (write in kanji) | 6 |
| | 3 | Contextually-defined expressions | 11 |
| | 4 | Paraphrases | 5 |
| | 5 | Usage | 5 |
| **言語知識（文法）・読解** 70 min | 1 | Sentence grammar 1 (form) | 13 |
| | 2 | Sentence grammar 2 (★ order) | 5 |
| | 3 | Text grammar (cloze in a passage) | 5 |
| | 4 | Short passages (~150–200 chars) | 4 |
| | 5 | Mid-size passages (~350 chars) | 6 |
| | 6 | Long passage (~550 chars) | 4 |
| | 7 | Information retrieval (notice/table) | 2 |
| **聴解** 40 min | 1 | Task-based comprehension | 6 |
| | 2 | Comprehension of key points | 6 |
| | 3 | Summary comprehension (no picture/choices printed) | 3 |
| | 4 | Verbal expressions (with picture) | 4 |
| | 5 | Quick response | 9 |

**Scoring (different from N4!):** three scored sections, each 0–60: 言語知識（文字・語彙・文法）,
読解, 聴解. Pass = total ≥ **95 / 180** and **each section ≥ 19**. `jlpt.js` currently scores N4 as
two sections (lang+reading 0–120, listening 0–60) → N3 needs a third section in the score code.

N3 size: about **3,750 words**, **~650 kanji** (≈ 370 new after N4), **~150–200 grammar points**.
Minna no Nihongo **ends at N4** (lesson 50), so N3 has no textbook order: build our **own 25 themed units,
lessons 51–75**, in `data/n3/` (stay with the lesson-number scheme so `levelOf` works).

---

## 14. N3 build plan — step by step for Codex / Antigravity

Do the stages **in order**. Each stage = one or more prompts. After every prompt the agent must run the
checks, commit and push. Mark the stage ✅ in a new `docs/n3-plan.md` (copy the table style of `docs/n4-plan.md`).

| # | Stage | Output |
|---|---|---|
| 0 | Plan file + format research | `docs/n3-plan.md`, `docs/n3-syllabus.md` (format table §13 verified) |
| 1 | Outline: 25 units (lessons 51–75): theme, can-do goal, 6–8 grammar points each, target words/kanji counts | `data/n3/outline.json` via `tools/n3_outline.py` |
| 2 | Vocabulary ≈ 1,600–2,000 new words (N3 minus N5/N4 words), split by unit and part, meanings from JMdict (CC BY-SA, keep `jmdict` id) | `data/n3/vocab/lesson-51.json` … `-75.json` (same format as N4) |
| 3 | Site: N3 level unlocked, `/n3` course page, lesson pages from `data/n3/` | code changes (§10), `data/n3/lessons.json`, tests |
| 4 | Grammar: explanation + 3 original examples per point, 5 units per prompt | `data/n3/grammar/lesson-XX.json`, passes `check_grammar.py` |
| 5 | Kanji ≈ 370 new, with example words from the unit vocab | `data/n3/kanji.json` (`tools/n3_kanji.py`, `kanji_examples.py . n3`), strokes added to `data/strokes.json` via `make-strokes.mjs` |
| 6 | Lesson tests: ~10 questions per unit in N3 style | `tools/n3tests/l51.py …` → `tools/n3_tests.py` → `data/n3/tests/` |
| 7 | Sentence fill-in for every word | `tools/sentences/n3-l51-52.txt …` → `build_sentences.py` (extend it for n3) |
| 8 | Checkpoints 11–15: reading + listening (scripts), audio | `tools/sets/n3/`, `data/n3/reading|listening/checkpoint-11…15.json`, MP3s |
| 9 | **5 N3 mock exams** in the exact format of §13 (timing, three-section scoring, no furigana) | `data/n3/reading/mock-1…5.json`, `listening/mock-1…5.json`, vocab/grammar question pools, MP3s, `jlpt.js` n3 config |
| 10 | Polish: placement test stages for N3, study plan, search, progress, reminders level, content editor list, docs | code + tests |

### Ready-to-paste prompts (one per message; wait for each to finish and push)

**Prompt 0 — start**
> You are working on https://github.com/jeshnavvelagapudi07/n5 (branch main). Read
> `docs/PROJECT_GUIDE_0_TO_100.md` fully, then `docs/n4-plan.md`, `docs/n4-syllabus.md`, `app/js/data.js`,
> `app/js/views/home.js`, `app/js/views/jlpt.js`. Create `docs/n3-plan.md` with the stage table from section 14
> (all ⬜) and `docs/n3-syllabus.md` with the N3 test format (section 13): open jlpt.jp's official N3 section
> description and confirm each もんだい count and time; note any difference. Do not copy any sample question.
> Run `npm run lint`, commit "N3: plan and format", push to main.

**Prompt 1 — outline**
> Stage 1 of docs/n3-plan.md. Write `tools/n3_outline.py` that writes `data/n3/outline.json` in the same shape as
> `data/n4/outline.json`: 25 units, ids 51–75, each with theme, canDo (English), 6–8 grammar points
> (pattern + short English title), and checkpoints [[51,55],[56,60],[61,65],[66,70],[71,75]]. Cover the standard
> N3 grammar list (e.g. ～ようにする, ～ことになる, ～わけだ, ～ばかり, ～によって, ～として, ～たとたん, ～ついでに,
> passive/causative-passive, keigo review…) with no repeats of N4 points (check data/n4/grammar). Order from easier
> to harder, grouped by theme (daily life, work, travel, news, feelings, society…). Add the list to
> docs/n3-syllabus.md. Run lint, commit, push. Mark stage 1 ✅.

**Prompt 2 — vocabulary (repeat for units 51–55, 56–60, … 71–75)**
> Stage 2 for units 51–55. Build N3 words for these units: words used by their themes and grammar that are
> JLPT-N3 level and NOT already in data/n5 or data/n4 vocab (check every file). About 70–80 words per unit,
> split into 4 parts. Format exactly like data/n4/vocab/lesson-26.json (ids `n3-l51-v1`…, kanji, kana, romaji,
> meaning, type, meaningSource "jmdict", jmdict id). Take meanings from JMdict (download JMdict_e from EDRDG,
> CC BY-SA 4.0); write the script as `tools/vocab_n3.py`. Update docs/n3-vocabulary.md. Run
> `python3 -I tools/check_sets.py`, lint, commit, push.

**Prompt 3 — site**
> Stage 3. Turn N3 on in the site exactly like N4 was (section 10 of the guide): data.js LEVELS n3 {first:51,last:75}
> and levelOf; `data/n3/lessons.json` (tools/n3_lessons.py, like n4_lessons.py, with `files` listing only files that
> exist); home.js N3 card no longer "soon", route `/n3` course page; lesson pages load data/n3. Add e2e tests like the
> N4 ones (search "n4" in tests/e2e.mjs). Bump sw.js VERSION. Run `npm test`, commit, push.

**Prompt 4 — grammar (repeat per 5 units)**
> Stage 4 for units 51–55. Write data/n3/grammar/lesson-51.json … 55 in the format of data/n4/grammar/lesson-26.json:
> for each outline point: pattern, title, formation, explanation (simple English), 1–3 notes, 3 original examples
> {ja, kana, en} using only N5–N3 words. Original sentences only. Add the files to lessons.json `files`.
> Run `python3 tools/check_grammar.py`, `npm run check:data`, lint, commit, push.

**Prompt 5 — kanji**
> Stage 5. Make the N3 kanji list (~370 kanji in the JLPT N3 set not in data/n5/kanji.json or data/n4/kanji.json),
> assign each to the unit where its words first appear (tools/n3_kanji.py, like n4_kanji.py), add example words
> with `tools/kanji_examples.py . n3`, and add their stroke paths with tools/make-strokes.mjs (KanjiVG, CC BY-SA:
> keep the credit). Update data.js kanjiFor/kanjiAll for n3. Tests, commit, push.

**Prompt 6 — lesson tests (repeat per 5 units)**
> Stage 6 for units 51–55. Write tools/n3tests/l51.py … like tools/n4tests/l26.py (G = grammar choice, first
> choice correct; O = ★ word order), ~10 questions per unit covering every grammar point, N3 difficulty, original.
> Extend tools/n4_tests.py into n3_tests.py writing data/n3/tests/. Run check_tests.py, check:data, tests; push.

**Prompt 7 — sentences (repeat per few units)**
> Stage 7 for units 51–55: one fill-in sentence per word in tools/sentences/n3-l51-55.txt (format in
> tools/build_sentences.py), extend build_sentences.py for n3 (lessons 51–75). Run check:data; push.

**Prompt 8 — checkpoints**
> Stage 8: checkpoints 11–15 like N4 checkpoints 6–10 (tools/sets/n4/): reading passages and listening items for
> the N3 もんだい types. Scripts original, natural speed. Write data/n3/reading|listening/checkpoint-11…15.json,
> add n3 to tools/make-audio-aivis.py (speed 1.0) and generate MP3s (owner runs AivisSpeech locally if the
> agent can't: list the exact command). Tests, push.

**Prompt 9 — mock exams (one prompt per mock: 1, 2, 3, 4, 5)**
> Stage 9, mock N. Build N3 mock exam N with exactly the もんだい counts and times in docs/n3-syllabus.md:
> vocabulary questions (pools like data/n4/vocab-questions.json + paraphrase), grammar (13 + 5 ★ + 5 text cloze),
> reading (4 short, 6 mid, 4 long, 2 info-retrieval questions; passages original, lengths as in the syllabus),
> listening (6+6+3+4+9 items, scripts original). No furigana anywhere in the booklet. In app/js/views/jlpt.js add
> an `n3` config (base "#/n3/mock", lessons [51,75], checkpoints [11..15], exams 5, own N) with **three scored
> sections** (語彙・文法 0–60, 読解 0–60, 聴解 0–60; pass total ≥95 and each ≥19) and routes /n3/mock… in main.js.
> Generate MP3s. Add e2e tests (timer, scoring, pass rule). check:data, npm test, push.

**Prompt 10 — polish**
> Stage 10: placement test N3 stages, study plan, search, progress, reminders `level`, admin dashboard lesson funnel
> (75 lessons), content editor lesson table (lessons 51–75), privacy/README text, sitemap. Full `npm test`,
> `npm run test:rules`, audit check, push. Update docs/n3-plan.md and PROGRESS.md.

### How to check the agent's work (owner)
- After each push: open the live site (wait 2 minutes, reload twice) and the GitHub **Actions** tab (green ✓).
- Use the admin **Content** page to fix any small mistakes you find.
- If a test run is red, paste the failing lines into the agent and ask it to fix the cause (not the test).

---

## 15. Where to find more detail

| Topic | File |
|---|---|
| Site internals | `docs/site.md`, `docs/production/CODEBASE_CONTEXT.md`, `ARCHITECTURE_BLUEPRINT.md` |
| Accounts setup | `docs/accounts.md` |
| Admin, content editor | `docs/admin.md` |
| AI | `docs/ai.md` |
| Reminders | `docs/reminders.md` |
| Design system | `docs/design-system.md` |
| Tests | `docs/tests.md` |
| N5 / N4 syllabus and words | `docs/n5-syllabus.md`, `docs/n4-syllabus.md`, `docs/*-vocabulary.md`, `docs/n4-plan.md` |
| Audit, security | `docs/audit/`, `docs/production/SECURITY_AUDIT.md`, `SECURITY.md` |
| Licences, credits | `ATTRIBUTION.md`, `docs/legal/` |
| App stores | `docs/stores.md`, `store/` |
| Progress log | `docs/production/PROGRESS.md` |

## Planned next: no repeated questions

See [no-repeat-questions.md](no-repeat-questions.md) for the idea, the current state and the one-shot Codex prompt.

Audio process and Codex prompt: [audio-howto-codex.md](audio-howto-codex.md).

Roadmap for ideas 1–10 (tap-a-word, reading library, grammar reviews, kanji parts, XP/goals, AI missions, diary, pronunciation, coach, import): [roadmap-ideas-1-10.md](roadmap-ideas-1-10.md).

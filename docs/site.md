# How the website works

A static site with no build step and no dependencies. It runs from any static host (GitHub Pages, Netlify, a USB stick with a local server). All learning data comes from `data/n5/`. Progress is saved per user: in the browser, and in the learner's own cloud account when accounts are set up ([accounts.md](accounts.md)).

## Files

| Path | Role |
|---|---|
| `index.html` | Page shell: header, `<main>`, footer |
| `sw.js` | Service worker: network first, cached copy when offline. **Add new app files to `SHELL` and bump `VERSION`.** |
| `app/css/style.css` | All styles (light/dark, mobile-first) |
| `app/js/main.js` | Routes and page rendering |
| `app/js/router.js` | Hash router (`#/lesson/3/vocab/2`), plus a guard that asks before leaving an unfinished test |
| `app/js/data.js` | Loads and caches the JSON data |
| `app/js/store.js` | Progress in `localStorage` (versioned, one copy per user), streaks, export/import/reset, lossless merge of two copies |
| `app/js/config.js` | Firebase web API key + project ID (empty = accounts off) |
| `app/js/auth.js`, `cloud.js`, `sync.js` | Sign up / log in (Firebase Auth REST), the user's Firestore document, and syncing (merge on login, save after changes) |
| `app/js/kana.js` | Kana-only display: looks up hiragana/katakana versions from `data/n5/kana.json` (built by `tools/build_kana.py`) |
| `app/js/srs.js` | Spaced-repetition stages: 4h → 8h → 1d → 2d → 1w → 2w → 1mo → 4mo → done |
| `app/js/gen.js` | Builds every question: meaning, reverse, kanji reading (look-alike kana distractors), orthography (look-alike kanji), kanji meaning, and converts stored test / reading / listening questions |
| `app/js/quiz.js` | The quiz runner: practice mode (instant feedback) and exam mode (timer, free navigation, submit), results with per-type scores and study links |
| `app/js/tts.js` | Japanese speech through the browser's Web Speech API |
| `app/js/views/` | Pages: home, lesson steps, reviews, checkpoint & mock exam, search, settings, login / sign-up / account |

## Learner flow

Lesson: goal → vocabulary parts → grammar points → practice → lesson test (words & grammar, kana only) → kanji → kanji test → self-check. Quizzes count as done at 80%. A lesson is passed when both the lesson test and the kanji test are at least 70% (both 90% = mastered). The kanji test only uses kanji from this and earlier lessons.

Japanese text is shown in hiragana and katakana by default (Settings → Japanese text: kana only / kanji with kana / kanji only). If `data/n5/` text changes, rerun `python3 -I tools/build_kana.py` (add `--review` to print every conversion). Passing a vocabulary, grammar or kanji quiz adds those items to the review queue. Nothing is locked: the home page recommends the next step.

Checkpoints (every 5 lessons, 50 min) and the mock exam (3 timed sections, real N5 scoring) are assembled as described in [tests.md](tests.md).

## Reliability

- Text is always inserted with `textContent`; no `innerHTML`.
- If saving fails (private mode, full storage) the learner is told and can export.
- Network errors show a "Try again" button; previously visited pages work offline.
- Listening falls back to showing the script when the device has no Japanese voice.

## Tests

```bash
npm run check:data   # data validators (Python)
npm run test:unit    # question generators and SRS against the real data (Node)
npm run test:e2e     # full learner flows in headless Chromium (needs Playwright)
```

The browser tests set `globalThis.__N5_TEST__` so the correct choice carries `data-correct`; normal visitors never get this attribute.

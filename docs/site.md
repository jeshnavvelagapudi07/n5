# How the website works

A static site with no build step and no dependencies. It runs from any static host (GitHub Pages, Netlify, a USB stick with a local server). All learning data comes from `data/n5/`; progress lives in the learner's browser.

## Files

| Path | Role |
|---|---|
| `index.html` | Page shell: header, `<main>`, footer |
| `sw.js` | Service worker: caches the app and data, so pages you've opened work offline. **Bump `VERSION` when you change app files.** |
| `app/css/style.css` | All styles (light/dark, mobile-first) |
| `app/js/main.js` | Routes and page rendering |
| `app/js/router.js` | Hash router (`#/lesson/3/vocab/2`), plus a guard that asks before leaving an unfinished test |
| `app/js/data.js` | Loads and caches the JSON data |
| `app/js/store.js` | Progress in `localStorage` (versioned), streaks, export/import/reset |
| `app/js/srs.js` | Spaced-repetition stages: 4h → 8h → 1d → 2d → 1w → 2w → 1mo → 4mo → done |
| `app/js/gen.js` | Builds every question: meaning, reverse, kanji reading (look-alike kana distractors), orthography (look-alike kanji), kanji meaning, and converts stored test / reading / listening questions |
| `app/js/quiz.js` | The quiz runner: practice mode (instant feedback) and exam mode (timer, free navigation, submit), results with per-type scores and study links |
| `app/js/tts.js` | Japanese speech through the browser's Web Speech API |
| `app/js/views/` | Pages: home, lesson steps, reviews, checkpoint & mock exam, search, settings |

## Learner flow

Lesson: goal → vocabulary parts → grammar points → kanji → mixed practice → lesson test → self-check. Quizzes count as done at 80%, the lesson test passes at 70% (90% = mastered). Passing a vocabulary, grammar or kanji quiz adds those items to the review queue. Nothing is locked: the home page recommends the next step.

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

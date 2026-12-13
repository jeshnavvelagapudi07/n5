# Codebase context (read this before changing anything)

Nihongo Michi (日本語の道): a Japanese course from kana to JLPT N4. Repo `jeshnavvelagapudi07/n5`, branch `main`, live at https://jeshnavvelagapudi07.github.io/n5/ (GitHub Pages publishes `main` root on every push). Longer inventory with diagrams: [docs/audit/README.md](../audit/README.md) §2–3.

## Stack

| Layer | What |
|---|---|
| UI | Vanilla JavaScript ES modules, no framework, no bundler at runtime. Hash router (`#/lesson/3/vocab/2`) |
| DOM | `h(tag, props, ...kids)` in `app/js/ui.js` — text always via textContent. **Never use innerHTML** (a unit test fails on HTML sinks) |
| CSS | Hand-written design system `app/css/ds/*.css`; Tailwind v4 only for the reset. `npm run build:css` → `app/css/app.css` (committed; CI fails if stale) |
| Offline | `sw.js`, network-first, cache `VERSION` (bump when the SHELL list changes) |
| Accounts | Firebase Authentication through REST (`app/js/auth.js`), no Firebase SDK |
| Data | Cloud Firestore REST (`app/js/cloud.js`): one document `users/{uid}` = `{progress: JSON string, updated: int}`; `firestore.rules` |
| Sync | `app/js/sync.js`: pull+merge before any push; everyday changes batched ≤ 1 write/60 s; milestones 2.5 s; flush on hide/logout; backoff with jitter |
| Progress model | `app/js/store.js`: one versioned JSON object in localStorage (`n5-progress:<uid>`), `merge()` is clock-independent for learning data |
| AI | `app/js/ai.js` (Gemini via Firebase AI Logic or the learner's own key), `aiui.js`, `tutor.js` (Sora), `views/chat.js` |
| Content | Static JSON in `data/n5`, `data/n4` (lessons, vocab, grammar, kanji, tests, sentences, reading, listening); MP3 in `audio/listening` |
| Tools | Python 3 scripts in `tools/` build and check data (`npm run check:data`) |
| Tests | `tests/unit.test.mjs` (node:test), `tests/e2e.mjs` (Playwright Chromium, fake Firebase and fake AI), `tests/serve.mjs` |
| CI | `.github/workflows/test.yml`: CSS up to date, data checks, audit checklist up to date, unit + e2e |

No backend, no admin panel, no payments, no ads, no analytics.

## Important files

| File | Responsibility |
|---|---|
| `index.html` | Shell (top bar, rail nav, main, footer); inline theme script before first paint |
| `app/js/main.js` | Route table, auth gate (`render`), exam-mode reset, nav state, service-worker registration |
| `app/js/router.js` | Hash routing, leave-guard (`setGuard`) |
| `app/js/config.js` | Public Firebase web config (not a secret); tests override with `globalThis.__N5_FIREBASE__` |
| `app/js/auth.js` | signUp / logIn / sendReset / token refresh / deleteAccount; session in localStorage `n5-session` |
| `app/js/cloud.js` | Firestore GET/PATCH/DELETE of `users/{uid}` |
| `app/js/sync.js` | Cloud sync state machine (see above) |
| `app/js/store.js` | Progress state, `save(milestone)`, `merge`, SRS, streak, export/import |
| `app/js/srs.js` | Spaced-repetition intervals |
| `app/js/gen.js`, `quiz.js` | Question generation and the quiz runner (practice / test / exam modes) |
| `app/js/views/lesson.js` | Lesson steps (goal, vocab, grammar, kanji, practice, tests, self-check) |
| `app/js/views/exam.js` | Checkpoints 1–10 |
| `app/js/views/jlpt.js` | JLPT-format mock exams N5 (5) and N4 (1), drills, `scoreExam` |
| `app/js/views/account.js` | Login/sign-up/reset forms, account page, logout, delete, `forgetPerson()` |
| `app/js/audio.js`, `tts.js`, `voice.js` | Recorded audio playback, speech synthesis, speech recognition |
| `firestore.rules` | Owner-only access, field whitelist, size cap |
| `docs/audit/register.json` | Source of truth for the production checklist |

## Workflows

1. Load → `store.load()` → if logged in `sync.begin(uid)` (pull, merge, push) → `router.start(render)`.
2. `render`: leaves exam mode, redirects to `/login` when accounts are on and nobody is logged in, shows skeleton, awaits the view, focuses `h1`.
3. Learning: views call `store.completeStep / recordTest / recordDrill / recordTalk` (milestones) and `store.review / learnItems` (batched).
4. Logout: `sync.end()` (final save) → `auth.logOut()` → `forgetPerson()` → `/login`. Delete: re-auth may be required by Firebase; then Firestore doc, then the auth user.
5. Mock exam: booklet built in the browser, timer in the browser, scoring `scoreExam` in the browser; result stored with `recordTest`. This is deliberate (self-assessment, EX-01).

## Conventions

- Plain English in all UI text and docs; they/them for unspecified people.
- N5 lesson pages show kana by default; N4 mock booklets show kanji with no furigana; N5 mock booklets show furigana.
- Content must be original (never copy textbook, JLPT, NAT questions, images or audio).
- Commit messages end with the Co-Authored-By / Claude-Session lines used in this repo; never put model names in commits or code.
- Everything must stay free (no billing; no extra projects or keys to get round quotas); never commit secrets.
- Every change: `npm run check:data && npm test` green; regenerate the checklist after editing the register.

## Must not break

Offline use (service-worker test), guest→account progress merge on sign-up, multi-device merge, exam mode hiding the nav and leave confirmation, listening audio played once without scripts, the 49+ e2e flows in `tests/e2e.mjs`, data checks, kana/kanji display modes, AI features degrading to friendly messages when unavailable.

## Architectural constraints

Static hosting only; no server code unless the owner approves the paid Firebase plan (Cloud Functions need it). All security that matters must be enforced by `firestore.rules` or Firebase itself, never by the client.

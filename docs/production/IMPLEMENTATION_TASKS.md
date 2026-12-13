# Implementation tasks

Every remaining improvement as an independent task. Read [CODEBASE_CONTEXT.md](CODEBASE_CONTEXT.md) first. Checkpoint IDs refer to [docs/audit/register.json](../audit/register.json).

**Rules for every task:** keep it free (no billing); no new runtime frameworks; never use innerHTML; never weaken or delete tests; run `npm run check:data && npm test` (≈10 min; `ONLY=<name> node tests/e2e.mjs` for one test); after finishing, update the checkpoint in register.json (status, evidence, existing, missing, verification), run `python3 -I tools/audit_checklist.py`, add a line to [PROGRESS.md](PROGRESS.md), commit and push to `main`. **Rollback for all tasks:** `git revert <commit>`; the progress format is versioned and no task changes it incompatibly unless stated.

Categories: **A** = needs deep reasoning (Claude preferred), **B** = Codex, **C** = Antigravity.

---

## T-01 Skip the cloud write on an unchanged page load — P2 · B (Codex) · status: TODO
- **Problem:** every page load costs 1 read + 1 write even when nothing changed (SCL-01 remainder).
- **Files:** `app/js/sync.js` (`begin`, `pullMerge`, `flush`), `app/js/store.js` (`merge`).
- **Root cause:** `begin()` sets `dirty = true` unconditionally.
- **Instructions:** in `pullMerge`, compare `JSON.stringify` of the merged state's learning fields (`lessons, srs, tests, drills, talks, streak, activity, settings`) with the same fields of `remote` (normalised through `store.merge(remote, null)`); set `dirty` only if they differ or `remote` is null. Keep pushing when guest progress was merged.
- **Constraints:** must keep SYNC-01 guarantee (no push before a successful pull).
- **Libraries:** none. **Depends on:** none (do before T-03 or rebase onto it).
- **Edge cases:** brand-new user (remote null → push); local newer than cloud; key order differences (compare normalised objects).
- **Security:** none.
- **Acceptance:** opening the app with identical local and cloud copies sends 1 GET and 0 PATCH.
- **Tests:** extend `tools/measure_sync.mjs` output; e2e asserting 0 PATCH on reload with no changes.
- **Verify:** `node tools/measure_sync.mjs`; `ONLY=accounts node tests/e2e.mjs`.
- **Must not break:** guest→account merge test; SYNC-01 test.

## T-03 Optimistic concurrency for multi-device saving (API-02, CLK-01) — P1 launch blocker · A/B (Codex, review by Claude) · status: TODO
- **Problem:** two open devices overwrite each other's new progress.
- **Files:** `app/js/cloud.js`, `app/js/sync.js`, `tests/e2e.mjs` (`fakeFirebase`).
- **Root cause:** PATCH without precondition; merge only at session start.
- **Instructions:**
  1. `cloud.pull` returns `{ progress, updateTime }` (`updateTime` from the document JSON; null on 404). `cloud.push(uid, state, keepalive, updateTime)` adds `&currentDocument.updateTime=<updateTime>` or, when null, `&currentDocument.exists=false`; returns the response's `updateTime`.
  2. `sync.js` keeps `lastUpdateTime` (set by pull and by each successful push). In `flush`, on an error whose status is 400/409 and message contains `FAILED_PRECONDITION` (or `ALREADY_EXISTS` for exists=false): set `pulled = false` and retry the flush immediately (pull → merge → push), at most 3 times, then fall back to backoff.
  3. `keepalive` pushes (tab hidden) also send the precondition; if they fail the next visit merges.
  4. CLK-01: in `store.merge`, choose `settings` from the copy that was pushed last according to server time — pass `remoteNewer` from sync (compare `updateTime` to the time of our last push) instead of comparing client `updated`.
- **Constraints:** keep pull-before-push; keep batching; keep merge idempotent (unit test `merge(m,m)`).
- **Libraries:** none (REST precondition is documented in Firestore REST `Precondition`).
- **Depends on:** none; coordinate with T-04 (same files).
- **Edge cases:** document deleted by another device (account deletion) → precondition fails → pull returns 404 → stop syncing and log out; repeated conflicts under rapid two-device use (bounded retries); keepalive body limit 64 KB — if the payload is larger, `fetch` with keepalive fails: fall back to a normal fetch.
- **Security:** none new; rules unchanged.
- **Acceptance:** two pages logged in as the same user, each finishing a different step in either order, end with both steps in the cloud and on both devices after reload.
- **Tests:** make the fake Firestore keep an `updateTime` per doc and reject mismatched preconditions with 400 `FAILED_PRECONDITION`; new e2e "two devices at once keep both devices' progress"; existing accounts tests must pass.
- **Verify:** `ONLY=accounts node tests/e2e.mjs`.
- **Rollback:** revert; documents remain compatible.
- **Must not break:** SYNC-01, batching, guest merge, logout final save.

## T-04 Firestore rules tests, server-time write throttle, rules deploy (AZ-01, AZ-02, OPS-04) — P1 launch blocker · B (Codex) · status: TODO
- **Problem:** rules untested; one account can drain the write quota; rules pasted by hand.
- **Files:** `firestore.rules`, new `firebase.json`, new `tests/rules.test.mjs`, `package.json`, `.github/workflows/test.yml`, `app/js/cloud.js`.
- **Instructions:**
  1. devDependencies `firebase-tools`, `@firebase/rules-unit-testing`; `npm run test:rules` = `firebase emulators:exec --only firestore --project demo-n5 "node --test tests/rules.test.mjs"`. CI: `actions/setup-java` (temurin 21) then `npm run test:rules`.
  2. Rules: allow create when `keys().hasOnly(["progress","updated","at"])`, `at == request.time`; allow update additionally only if `request.time > resource.data.at + duration.value(10, 's')`. Keep size and type checks. Existing documents without `at`: allow the first update when `!('at' in resource.data)`.
  3. Client: the REST `documents.patch` call cannot set server timestamps, so switch saves to `POST …/databases/(default)/documents:commit` with one write: `{ update: {name, fields:{progress, updated}}, updateMask:{fieldPaths:["progress","updated"]}, updateTransforms:[{fieldPath:"at", setToServerValue:"REQUEST_TIME"}], currentDocument:{updateTime|exists} }` — the same request carries T-03's precondition. Confirm field names against the Firestore REST reference (`Write`, `DocumentTransform`) before coding.
  4. A refused write (PERMISSION_DENIED within 10 s) must be retried by the existing backoff, so milestones are delayed, never lost; ensure milestone saves are ≥ 10 s apart in `sync.js` (`schedule(Math.max(2500, lastPush + 10_000 - now))` for milestones).
- **Tests (rules):** A can create/read/update/delete own doc; A cannot read/write/delete B; unauthenticated denied; extra field denied; `progress` ≥ 900,000 chars denied; non-int `updated` denied; `at` not equal to request time denied; second update within 10 s denied; update after 10 s allowed.
- **Depends on:** coordinate with T-03 (same request shape; doing both with `:commit` is simplest).
- **Edge cases:** clock-independent (server time only); legacy docs without `at`.
- **Security:** this is the control; do not loosen any existing condition.
- **Acceptance:** all rules tests pass in CI; app e2e still passes with the fake Firestore updated to accept the new request shape.
- **Rollback:** revert rules **and** client together (a client sending `at` against old rules fails because of `hasOnly`) — deploy client first only if rules accept both shapes during the transition.
- **Must not break:** saving, deletion, multi-device merge. **Owner step:** deploy rules (`firebase deploy --only firestore:rules`) — see O-07.

## T-05 Safe account deletion and guest-merge consent (AUTH-10, AUTH-09) — P1 · B (Codex) · status: TODO
- **Files:** `app/js/views/account.js`, `app/js/auth.js`, `app/js/sync.js`, `tests/e2e.mjs`.
- **Instructions:** Delete: show a password field + "Delete my account" in a form; call `auth.logIn(email, password)` (fresh token); then `sync.end({keepLocal:true})`, `cloud.remove`, `auth.deleteAccount`, `store.dropLocal`, `forgetPerson`, go `/signup`. If re-login fails, show the error and change nothing. Guest merge: in `sync.begin`, if `store.takeGuest()` returns data and the user is **logging in** (not signing up — pass a flag from `account.js`), ask `confirm("Add the progress made on this device without an account to <email>?")`; on no, drop the guest copy only if the learner chooses "Discard", else keep it untouched.
- **Edge cases:** wrong password; Firebase `TOO_MANY_ATTEMPTS`; offline during delete (nothing deleted).
- **Acceptance/tests:** e2e wrong password → user and doc still exist; right password → both gone and nothing personal left (reuse the AUTH-08 assertions); login with guest progress + decline → account unchanged.
- **Must not break:** sign-up keeps guest progress without asking (existing test).

## T-06 Content Security Policy, self-hosted fonts, referrer policy (SEC-02, PRV-04) — P1 · C (Antigravity) · status: TODO
- **Files:** `index.html`, new `app/js/boot.js`, `app/js/main.js`, new `app/fonts/*`, `app/css/ds/tokens.css` or `base.css` (@font-face), `sw.js`, `privacy.html`, `tests/e2e.mjs`.
- **Instructions:** move the inline theme script to `app/js/boot.js` loaded as a classic `<script src>` in `<head>` before the stylesheet; move the skip link's `onclick` to a listener in `main.js`. Download Figtree, Zen Kaku Gothic New (400/500/700) and Shippori Mincho B1 (500/700/800) WOFF2 (OFL — keep the licence file in `app/fonts/`), subset Japanese fonts to JIS level 1+2 kanji + kana if size matters; add `@font-face` with `font-display: swap`; remove Google Fonts links. Add the meta CSP from SECURITY_AUDIT.md (style-src needs `'unsafe-inline'` because `h()` sets style attributes). Add `<meta name="referrer" content="strict-origin-when-cross-origin">`. Add fonts to `SHELL` in `sw.js` and bump `VERSION`. Apply the same CSP to `privacy.html`.
- **Tests:** in `newPage()` add `p.on("console")`-independent check: `await ctx.addInitScript(() => document.addEventListener("securitypolicyviolation", (e) => (window.__csp ||= []).push(e.violatedDirective + " " + e.blockedURI)))` and assert `window.__csp` is empty at the end of every test; assert no request to `fonts.googleapis.com`.
- **Edge cases:** blob: URLs for audio (`media-src blob:`), data: images, speech synthesis (no network), AI endpoints in connect-src, theme flash.
- **Acceptance:** full e2e suite with zero CSP violations; no third-party requests on load.
- **Must not break:** offline test, theme before first paint, AI, audio, accounts.

## T-07 Robustness: malformed hash, oversized progress (ROB-01, ROB-02) — P3 · B (Codex) · status: TODO
- **Files:** `app/js/router.js:46`, `app/js/store.js` (`importJSON`), `app/js/cloud.js` (`push`).
- **Instructions:** wrap `decodeURIComponent` in try/catch → `render(null, {}, path)` (404). In `importJSON`, refuse text longer than 850,000 characters with "This file is too large to import." In `cloud.push`, if `JSON.stringify(state).length >= 890_000` throw an Error with a learner-facing message.
- **Tests:** e2e `#/%E0` shows "Page not found"; unit test for the import limit.

## T-08 CI/CD hardening: pinned actions, permissions, Dependabot, gated deploy, uptime check, ESLint (SEC-11, SEC-12, OPS-01, OPS-02, CQ-01) — P1 · B (Codex) · status: TODO
- **Files:** `.github/workflows/test.yml`, new `.github/workflows/deploy.yml`, new `.github/workflows/uptime.yml`, new `.github/dependabot.yml`, new `eslint.config.js`, `package.json`.
- **Instructions:** pin every action to a full commit SHA (comment the tag); add `permissions: contents: read` at workflow level; pin Playwright (`playwright@<exact>`). Dependabot for `npm` and `github-actions`, monthly. `deploy.yml`: on push to main, `needs: test` (reuse via `workflow_call` or one workflow with two jobs), `actions/configure-pages`, `actions/upload-pages-artifact` (path `.`, exclude `node_modules`, `tools/voices`, `.git`), `actions/deploy-pages` with `permissions: pages: write, id-token: write`. `uptime.yml`: daily cron, `curl -fsS` the live `index.html` and `data/n5/lessons.json`; on failure create an issue with `gh issue create` (needs `issues: write`). ESLint flat config: `languageOptions.globals` browser, rules `no-restricted-properties` (innerHTML, outerHTML), `no-unused-vars`, `no-undef`; add `npm run lint` to CI.
- **Owner step:** Settings → Pages → Source: GitHub Actions (O-06). Until then keep the branch deploy.
- **Acceptance:** a commit with a failing test is not deployed; lint passes; Dependabot PRs appear.

## T-09 App Check for AI Logic and Firestore (SEC-06, AUTH-04) — P1 · A/B (Codex with owner) · status: BLOCKED on O-05
- **Files:** `app/js/ai.js`, `app/js/cloud.js`, new `app/js/appcheck.js`, `docs/ai.md`.
- **Instructions:** load reCAPTCHA v3 (`https://www.google.com/recaptcha/api.js?render=<siteKey>`, add to CSP script-src/frame-src/connect-src), get a token with `grecaptcha.execute`, exchange it via REST `POST https://firebaseappcheck.googleapis.com/v1/projects/<project>/apps/<appId>:exchangeRecaptchaV3Token` (body `{recaptchaV3Token}`) → `{token, ttl}`; cache until 5 min before expiry; send header `X-Firebase-AppCheck` on AI Logic and Firestore requests. Only after monitoring shows all traffic carries tokens, the owner enforces App Check (docs/ai.md must then say to enforce, not unenforce). Privacy policy must mention reCAPTCHA.
- **Edge cases:** reCAPTCHA blocked by extensions → AI shows "AI help unavailable", Firestore saving must not break before enforcement; offline.
- **Acceptance:** with enforcement on, requests without a token get 401; the app works.

## T-10 Account features: email verification, name/email change, sign-out-everywhere note (AUTH-05, PRV-05, AUTH-07) — P2 · C (Antigravity) · status: TODO
- **Files:** `app/js/auth.js`, `app/js/views/account.js`, `tests/e2e.mjs`.
- **Instructions:** after `signUp`, call `accounts:sendOobCode {requestType:"VERIFY_EMAIL", idToken}`; Account page shows "Email not verified — Resend" when `accounts:lookup` says `emailVerified:false`. Name change via `accounts:update {idToken, displayName}`. Email change via `accounts:sendOobCode {requestType:"VERIFY_AND_CHANGE_EMAIL", idToken, newEmail}`. Add text: "To sign out on all your devices, reset your password."
- **Edge cases:** Spark email limits (show the Firebase error text); unverified users keep full access.
- **Tests:** fake Firebase handles the new ops; e2e asserts the calls and texts.

## T-11 Exams: resume after refresh, audio failure notice, report a problem (EX-03, EX-04, CNT-02) — P2 · C (Antigravity) · status: TODO
- **Files:** `app/js/views/jlpt.js`, `app/js/views/exam.js`, `app/js/audio.js`, `app/js/quiz.js`, `tests/e2e.mjs`.
- **Instructions:** save `{id, seed, section, answers, secondsLeft, savedAt}` to sessionStorage key `n5-exam-<id>` on every answer and every 15 s; on opening the same exam within 2 h offer "Resume where you left off" / "Start again"; clear on submit or leave. Audio: count clips whose `load()` rejected; if > 0 before a listening section, show "Some audio couldn't load. Check your connection." with Retry (re-run preload). Report link under each reviewed question: `https://github.com/jeshnavvelagapudi07/n5/issues/new?title=Problem in <qid>&body=<question text>` (no personal data).
- **Constraints:** exam integrity is self-assessment (ADR-2) — do not add anti-cheat.
- **Tests:** e2e answer 3, reload, resume, answers kept; route one clip to 404 → notice visible; report link href contains the question id.

## T-12 Optional: Continue with Google (AUTH-11) — P3 · A/B · status: NOT STARTED (owner decision)
- Follow SECURITY_AUDIT.md "Authentication architecture notes". Use Google Identity Services to get an ID token, then `accounts:signInWithIdp` (`postBody: id_token=<t>&providerId=google.com`, `requestUri` = site origin, `returnSecureToken: true`). Handle `needConfirmation`/existing email: ask for the password, sign in, then link via `accounts:update`/`signInWithIdp` with `idToken`. Owner enables the Google provider and sets authorised domains (O-08). Add GIS to CSP.

## T-13 Accessibility scan, lazy views, SEO basics (A11Y-01, FE-02, SEO-01) — P2/P3 · C (Antigravity) · status: TODO
- axe-core (devDependency) injected in e2e on home, lesson, quiz, mock, settings, account; fail on `serious`/`critical`. Lazy views: `route("/x", (p) => import("./views/x.js").then((m) => m.x(p)))`, keep files in `sw.js` SHELL. SEO: Open Graph + canonical in `index.html`, `robots.txt`, `sitemap.xml` (index.html, privacy.html), description mentioning N5 and N4.

## T-14 Privacy policy and terms drafts (PRV-01, PRV-02, PRV-06, SEC-08) — P1 · C (Antigravity drafts) → legal review · status: TODO
- Rewrite `privacy.html` with the data inventory in docs/audit/README.md §2.5: who can read data (the owner via console), Google Fonts (until T-06), Gemini free-tier data use (check the current Gemini API terms), Firestore region (O-04), retention (docs/audit/operations.md), a private contact, children (after L-02). Add `terms.html` (no warranty, acceptable use, AI may be wrong, content licences, copyright complaints). Link both from the footer and the sign-up form. Mark both "draft pending legal review" until L-04 is done.

---

## Owner tasks (consoles; ~1 hour)

| ID | Checkpoint | Steps |
|---|---|---|
| O-01 | AUTH-13 | 2-step verification (passkey/authenticator) on the Google account owning Firebase and on GitHub |
| O-02 | AUTH-02 | Firebase → Authentication → Settings → User actions → Email enumeration protection ON |
| O-03 | AUTH-03 | Firebase → Authentication → Settings → Password policy: min 8, enforce |
| O-04 | DB-03 | Firebase → Firestore → Settings: note the location in docs/audit/README.md |
| O-05 | SEC-06 | Firebase → App Check → register the web app with reCAPTCHA v3; give the site key to T-09 (do **not** enforce yet) |
| O-06 | OPS-02 | GitHub → Settings → Pages → Source: GitHub Actions (after T-08's deploy workflow exists) |
| O-07 | OPS-04 | Deploy rules from the repo (`npx firebase-tools deploy --only firestore:rules`) after T-04 |
| O-08 | SEC-05 | Google Cloud → Credentials → Browser key: Websites `https://jeshnavvelagapudi07.github.io/*`, `http://localhost:*/*`; APIs: Identity Toolkit, Token Service, Cloud Firestore, Firebase AI Logic (+ App Check) |
| O-09 | SEC-04, SEC-13 | GitHub → Settings → Code security: secret scanning, push protection, private vulnerability reporting |
| O-10 | DB-02, SCL | Decide on the Blaze plan (backups, > ~1,650 daily learners) |

## Legal tasks (qualified person)

| ID | Checkpoint | Question |
|---|---|---|
| L-01 | IP-01 (P0) | Licence for the lesson word lists from vitto4/MinnaNoDS (no licence today) or replace the data |
| L-02 | PRV-03 (P0) | Age policy and parental consent (DPDP Act 2023 / Rules 2025; COPPA/GDPR if relevant) |
| L-03 | IP-02, IP-03, IP-05 | Trademark use; AivisHub voice-model licences (save each licence text); project LICENSE and takedown contact |
| L-04 | PRV-01, PRV-02, PRV-06, SEC-08 | Review T-14 drafts, retention and breach procedure |

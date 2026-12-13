# Handoff: remaining audit tasks

For whoever continues the work (a person or another coding agent). Each task names its checkpoint in [register.json](register.json). When a task is done:

1. Update that checkpoint's `status`, `evidence`, `existing`, `missing` and `verification` in `register.json`.
2. Run `python3 -I tools/audit_checklist.py` to regenerate CHECKLIST.md (CI fails if it is stale).
3. Run `npm run check:data && npm test`; all must pass. Never weaken or delete a test to make it pass.

Project rules that still apply: everything must stay free (no billing, no extra Firebase projects or keys to get round free quotas); never commit secrets; content must be original; use they/them for unspecified people in English text.

## Already done

| Checkpoint | What |
|---|---|
| AUTH-08 | Logout and account deletion clear the learner's Gemini key, AI cache and Talk transcripts |
| EX-02 | Mock reports say "practice estimate, not an official JLPT result" |
| SEC-01 | Unit test fails on any HTML/eval sink in app/js |
| SEC-13 (part) | SECURITY.md |
| FE-03 | Stray files and dead mock code removed |
| SCL-01 (code) | Everyday changes saved at most once a minute; milestones within seconds; measured with `node tools/measure_sync.mjs` |
| API-03 | Fetch timeouts; failed saves back off exponentially with jitter |
| AUTH-02 (code) | Same message for a wrong email and a wrong password |

## A. Code tasks (in this order)

### A1. API-02 — two open devices must not overwrite each other (High, launch blocker)
- Files: `app/js/cloud.js`, `app/js/sync.js`, `tests/e2e.mjs` (fake Firebase in `fakeFirebase()`).
- `cloud.pull` must also return the document's `updateTime`; `cloud.push` must send `currentDocument.updateTime=<last seen>` as a query parameter (Firestore REST precondition) and return the new `updateTime`. For a brand-new document use `currentDocument.exists=false`.
- In `sync.flush`: on HTTP 400/409 with `FAILED_PRECONDITION`, pull, `store.merge(local, remote)`, `store.replace` (with sync paused), and retry at most 3 times.
- Make the fake Firestore in `tests/e2e.mjs` enforce the precondition, then add a test with two browser pages logged in as the same user that each finish a different lesson step; both steps must end up in the cloud.

### A2. AUTH-10 — safe account deletion
- File: `app/js/views/account.js` (Delete my account), `app/js/auth.js`.
- Ask for the password in a small form; call `signInWithPassword` to get a fresh ID token; then delete `users/{uid}`, then `accounts:delete`. If the re-login fails, change nothing.
- e2e: wrong password → nothing deleted; right password → both gone.

### A3. AUTH-09 — ask before merging guest progress
- File: `app/js/sync.js` `begin()`. When guest progress exists and the account already has cloud progress, ask "Add the progress made on this device without an account to <email>?". New sign-ups keep merging without asking (existing test covers that).

### A4. AZ-01, AZ-02 — Firestore rules tests and write throttle
- Add `@firebase/rules-unit-testing` and `firebase-tools` as devDependencies, a `firebase.json`, and `npm run test:rules` that starts the Firestore emulator (needs Java in CI: `actions/setup-java`).
- Tests: user A cannot read/write/delete B; unauthenticated denied; extra fields denied; `progress` ≥ 900,000 chars denied; non-int `updated` denied.
- Throttle: add a field `at` that must equal `request.time` and require `request.time > resource.data.at + duration.value(10, 's')` on update. Update `cloud.push` to send `at` as a server timestamp via a `transform` (Firestore REST `commit` with `setToServerValue: REQUEST_TIME`) — or keep the client simple and use the `updateTransforms` field of PATCH. Test that a second write within 10 s is refused, and that the app's batching (≥ 60 s, milestones 2.5 s after another save) still works: milestones closer than 10 s must be retried later, not lost.

### A5. SEC-02, PRV-04 — Content Security Policy and self-hosted fonts
- Move the inline theme `<script>` in `index.html` to `app/js/boot.js` (load it without `type=module`, before the CSS, so there is still no theme flash) and the skip link's inline `onclick` into `main.js`.
- Self-host the three fonts (OFL) as subsetted WOFF2 under `app/fonts/`, replace the Google Fonts links, add them to `sw.js` SHELL and bump `VERSION`.
- Add `<meta http-equiv="Content-Security-Policy">`: `default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; font-src 'self'; img-src 'self' data: blob:; media-src 'self' blob:; connect-src 'self' https://identitytoolkit.googleapis.com https://securetoken.googleapis.com https://firestore.googleapis.com https://firebasevertexai.googleapis.com https://generativelanguage.googleapis.com; object-src 'none'; base-uri 'self'; form-action 'self'` (check whether inline `style=` attributes set by `h()` need `'unsafe-inline'` in style-src — they do for `style` attributes; keep it). Add `<meta name="referrer" content="strict-origin-when-cross-origin">`.
- e2e: collect `securitypolicyviolation` events in `newPage()` and fail the test on any. Assert no request goes to fonts.googleapis.com.

### A6. FE-02 — load views lazily
- In `app/js/main.js`, replace the static view imports with `route("/x", lazy(() => import("./views/x.js"), "name"))`. Keep everything in `sw.js` SHELL so offline still works.

### A7. EX-03 — resume a mock after refresh
- File: `app/js/views/jlpt.js`. Save `{answers, section, secondsLeft, seed}` to sessionStorage on every change; on opening the same mock within 2 hours offer "Resume". e2e: answer 3, reload, resume, the 3 answers are still selected.

### A8. EX-04 — audio failure notice; CNT-02 — report a problem; AUTH-05 — email verification; PRV-05 — change name/email
- EX-04 (`app/js/audio.js` + listening section): count failed clips; if any, show "Some audio couldn't load. Check your connection." with a Retry button before the section starts.
- CNT-02: under each reviewed question, a "Report a problem" link to a prefilled GitHub issue (question id and text only, no personal data).
- AUTH-05: after sign-up call `accounts:sendOobCode` with `requestType: VERIFY_EMAIL`; show an unverified banner on Account. Note Spark email limits.
- PRV-05: Account page — change display name (`accounts:update`), change email with verification (`requestType: VERIFY_AND_CHANGE_EMAIL`).

### A9. A11Y-01 — automated accessibility scan
- Add `axe-core` (devDependency), inject it in e2e on home, a lesson, a quiz, a mock, settings and account; fail on `serious`/`critical` violations.

### A10. CI and code quality: OPS-01, OPS-02, SEC-11, SEC-12, CQ-01, SEO-01
- `.github/dependabot.yml` for `npm` and `github-actions` (monthly).
- Pin actions in `.github/workflows/test.yml` to commit SHAs; pin the Playwright version; add `permissions: contents: read`.
- New workflow `uptime.yml` (daily cron): fetch the live `index.html` and `data/n5/lessons.json`; on failure open an issue.
- Gated deploy: a `deploy.yml` using `actions/upload-pages-artifact` + `actions/deploy-pages` that runs only after tests pass (owner must switch Settings → Pages → Source to "GitHub Actions").
- ESLint flat config (browser globals, `no-restricted-properties` for innerHTML) in CI.
- SEO: Open Graph tags, canonical, `robots.txt`, `sitemap.xml` (index.html, privacy.html); description mentioning N5 and N4.

## B. Owner tasks (consoles; no code)

| Checkpoint | Where | What |
|---|---|---|
| AUTH-13 | Google account + GitHub account | Turn on 2-step verification (passkey or authenticator app) on both |
| AUTH-02 | Firebase → Authentication → Settings → User actions | Enable **Email enumeration protection** |
| AUTH-03 | Firebase → Authentication → Settings → Password policy | Minimum length 8, enforce |
| SEC-05 | Google Cloud → APIs & Services → Credentials → Browser key | Websites: `https://jeshnavvelagapudi07.github.io/*`, `http://localhost:*/*`; APIs: Identity Toolkit, Token Service, Cloud Firestore, Firebase AI Logic |
| SEC-06 | Firebase → App Check | Register the web app with reCAPTCHA v3 (free), then code must send the App Check token before enforcing |
| SEC-04, SEC-13 | GitHub → Settings → Code security | Secret scanning + push protection; Private vulnerability reporting |
| DB-03 | Firebase → Firestore → Settings | Note the database location in docs/audit/README.md |
| OPS-02 | GitHub → Settings → Pages | Source: GitHub Actions (after A10's deploy workflow exists) |
| OPS-04 | Google Cloud IAM | Service account with "Firebase Rules Admin" only, key as GitHub Actions secret (for rules deploys) |
| DB-02, SCL beyond ~1,650 daily learners | Firebase billing | Decide whether to use the Blaze plan (needed for backups and more saves) — conflicts with the free-only rule |

## C. Legal / licences (needs a qualified person)

| Checkpoint | Question |
|---|---|
| IP-01 (P0) | The lesson word lists come from vitto4/MinnaNoDS, which has no licence. Ask the author for one, or replace the data. |
| IP-02 | Is using "Minna no Nihongo" and "JLPT" in descriptions and store listings acceptable? |
| IP-03 | Save the licence text of each AivisHub voice model (morioki, まお, fumifumi) with the date; confirm the credit wording. |
| IP-05 | Choose licences for the code and the content; add LICENSE; add a copyright-complaint contact. |
| PRV-03 (P0) | Age policy and parental consent under India's DPDP Act 2023/Rules 2025 (and COPPA/GDPR if relevant). |
| PRV-01, PRV-02, PRV-06, SEC-08 | Rewrite privacy.html (owner can read Firestore; Google Fonts; Gemini free-tier data use; region; retention; a private contact), write terms, retention and breach procedure, then legal review. |

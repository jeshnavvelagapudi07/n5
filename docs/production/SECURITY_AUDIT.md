# Security audit

Scope: the code at `main` (audit baseline fdc9618, updated through the commit that adds this file). Method: full read of auth, sync, cloud, store, AI, router, main, account views, rules, service worker and CI; static search for sinks and secrets over all 111 commits; behaviour checked by Playwright with a fake Firebase. Not inspected (no access): Firebase/Google Cloud/GitHub console settings, the deployed rules, live HTTP headers. Status per item is kept in [docs/audit/register.json](../audit/register.json); tasks are in [IMPLEMENTATION_TASKS.md](IMPLEMENTATION_TASKS.md).

## Fixed in this audit

| ID | Severity | Finding | Fix | Regression test |
|---|---|---|---|---|
| SYNC-01 | High | `app/js/sync.js` `begin()`: when the first cloud read failed, the retry **pushed the local copy without merging**, overwriting newer progress from other devices. The 50k/day read quota running out would trigger this for every learner at once. | Pull + merge must succeed once per session before any push (`pulled`, `pullMerge`) | e2e "a device that couldn't read the cloud never overwrites…" (fails on old code) |
| AUTH-08 | High | Logout left the learner's own Gemini API key, AI cache and Talk transcripts in the browser for the next person | `forgetPerson()` on logout, delete and server-ended sessions | e2e "logging out or deleting… leaves nothing personal" (fails on old code) |
| SCL-01 | High (availability) | One full-document write per review answer drained the shared 20k/day free write quota at ~240 daily learners, then saves failed for everyone | Batched saves (≤ 1/min), milestones at once | e2e "review answers are batched…" (old code: 5 writes for 6 answers) |
| AUTH-02 (code) | Medium | Distinct "no account" / "wrong password" messages enable account enumeration if the console setting is off | One generic message | existing accounts e2e |
| API-03 | Medium | No timeouts; fixed 30 s retries (synchronised retry waves) | Timeouts; exponential backoff with jitter | unit test |
| EX-02 | Low | Mock reports could be read as official results | Practice-estimate disclaimer | mock e2e assertions |
| SEC-01 | Guard | No HTML sinks; now enforced | Unit test over `app/js` | unit test |

## Open findings (most severe first)

### API-02 — Lost updates between two open devices (High, launch blocker)
- **Where:** `app/js/sync.js` `flush()`; `app/js/cloud.js` `push()` (PATCH without precondition).
- **Root cause:** merge happens only once per session; afterwards each device PATCHes its whole state. Device B's save overwrites what device A saved since B's last pull.
- **Impact:** silent loss of progress for learners using phone + laptop at the same time.
- **Remediation:** optimistic concurrency. Keep the `updateTime` from every GET/PATCH response; PATCH with `currentDocument.updateTime=<it>` (or `currentDocument.exists=false` for a new doc). On `FAILED_PRECONDITION` (HTTP 400/409): pull, merge, retry ≤ 3 times. → task **T-03**.
- **Test:** fake Firestore enforcing preconditions; two pages as the same user finish different steps; both survive.
- **OWASP:** A04 Insecure Design (data integrity).

### AZ-02 — One account can drain the shared write quota (High, launch blocker)
- **Where:** `firestore.rules` (no rate limit). **Impact:** a script with one free account loops PATCH → quota gone → cloud saves fail for everyone until midnight Pacific.
- **Remediation:** rules throttle using server time: require `request.resource.data.at == request.time` and, on update, `request.time > resource.data.at + duration.value(10, 's')`; client sends `at` via `updateTransforms` (`setToServerValue: REQUEST_TIME`). Milestones closer than 10 s must be retried, not lost (the backoff path already retries). Plus App Check (SEC-06). Note: several accounts can still drain the quota; only App Check + paid quotas fully address it. → **T-04**.
- **OWASP:** API4:2023 Unrestricted Resource Consumption.

### AZ-01 — Rules are untested and the deployed copy is unverified (High, launch blocker)
- **Where:** `firestore.rules`. Design is correct (owner-only, whitelist, size cap), but no emulator tests exist and rules are pasted by hand. → **T-04**.
- **Test list:** A cannot read/write/delete B; unauthenticated denied; extra field denied; oversize denied; wrong types denied; collection listing denied.
- **OWASP:** API1:2023 BOLA; A01 Broken Access Control.

### SEC-06 — Shared AI quota can be drained by scripts (Medium)
- **Where:** `app/js/ai.js:15-17,135`. The 60/day limit is in localStorage; the site route only needs the public web key; Referer restrictions don't bind non-browser clients.
- **Impact:** AI features off for everyone for the day (no money: no billing account).
- **Remediation:** App Check with reCAPTCHA v3 for the web app, send `X-Firebase-AppCheck` on AI Logic calls (exchange via REST or the small App Check SDK), then enforce. Owner must create the site key. → **T-09** (owner step O-05).
- **OWASP LLM10:2025 Unbounded Consumption.**

### SEC-02 / SEC-03 — No CSP; no header control on GitHub Pages (Medium)
- **Where:** `index.html` (inline script, inline onclick, Google Fonts). Impact: an XSS bug (none known) would have full reach, including the refresh token in localStorage. → **T-06** (meta CSP, self-hosted fonts). Header-level protections (frame-ancestors, HSTS policy) need a host with header files → INF-01.

### AUTH-10 — Account deletion can be silently undone (Medium)
- **Where:** `app/js/views/account.js` delete handler. Doc deleted first; if Firebase refuses the auth delete (`CREDENTIAL_TOO_OLD`), the local copy is re-uploaded at the next load. → **T-05** (re-authenticate with the password first).

### AUTH-09 — Guest progress on a shared device merges into the next account (Low) → **T-05**.
### AUTH-05 — No email verification (Low) → **T-10**.
### AUTH-07 — Logout cannot revoke refresh tokens without a backend (Low, accepted). Password reset signs out all devices; document it on the Account page → **T-10**.
### SEC-08 — Privacy disclosure of Gemini free-tier data use (Medium, legal) → owner/legal **L-04**.
### SEC-12 — CI actions not pinned, default token permissions (Low) → **T-08**.
### ROB-01 — `decodeURIComponent` on a malformed hash throws outside the render try/catch (Low) → **T-07**.
### ROB-02 — Oversized imports cause a permanent sync error; rule counts chars, Firestore counts bytes (Low) → **T-07**.
### CLK-01 — Settings merge trusts client clocks (Low) → with **T-03**.

## Checked and not vulnerable

XSS (no sinks; AI output and imported data rendered as text) · open redirect after login (hash-only) · prototype pollution via import/merge (JSON.parse own keys, spreads; self-only data) · secrets in git history (only the public Firebase web key) · service worker caching private data (only same-origin GETs; Firestore/Auth are cross-origin) · CSRF (no cookies; Bearer tokens) · clickjacking of destructive actions (confirm dialogs; still FAIL on headers) · server-side injection classes (no server) · password storage (never stored client-side; asserted in e2e).

## Authentication architecture notes (Google sign-in)

"Continue with Google" does not exist. If added: use Firebase Authentication's Google provider (popup/redirect via the Firebase JS SDK, or Google Identity Services → `accounts:signInWithIdp` with the Google ID token). Firebase verifies the token signature, `aud`, `iss`, `exp` and nonce server-side; never trust a client-decoded token. Keep Firebase's default **one account per email address**; when a Google sign-in hits an existing email/password account, require the password before linking (`linkWithCredential`), never auto-link on email alone. Scopes: `openid email profile` only; do not keep Google access/refresh tokens. Authorised domains: production origin + localhost only. → **T-12** (optional).

## Remaining uncertainties

Console settings (enumeration protection, password policy, API-key restrictions, App Check, authorised domains, owner MFA), the deployed rules, the Firestore region, and live headers were not verifiable from this environment. No penetration test or third-party review has been performed.

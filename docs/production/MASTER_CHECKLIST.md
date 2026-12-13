# Production readiness checklist

Generated from [docs/audit/register.json](../audit/register.json) by `tools/audit_checklist.py`; edit the register, not this file. Baseline commit `fdc9618`, audited 2026-12-13. Full report: [docs/audit/README.md](../audit/README.md). Tasks: [IMPLEMENTATION_TASKS.md](IMPLEMENTATION_TASKS.md).

Statuses: PASS 28, FAIL 11, PARTIAL 21, NOT VERIFIED 8, NOT APPLICABLE 5, BLOCKED 3 — 76 checkpoints.

## Launch blockers (12 open)

| ID | Priority | Status | Requirement | Next step |
|---|---|---|---|---|
| IP-01 | P0 | FAIL | Every dataset used has a licence that allows this use | Legal review. Options: ask the MinnaNoDS author for a licence; or rebuild the lesson lists independently from the learner's own copy of the book (facts of which words appear are less protected than expression, but this is a legal judgement); or reorganise lessons around a self-made syllabus |
| PRV-03 | P0 | FAIL | Children: age requirements and parental consent where the law needs them | Legal decision first; then an age confirmation at sign-up and policy text |
| AUTH-13 | P1 | BLOCKED | Privileged accounts (Firebase/Google Cloud/GitHub owners) use strong MFA | Turn on 2SV with passkeys on both accounts; keep recovery codes offline |
| AZ-02 | P1 | PARTIAL | A single account cannot exhaust shared cloud quota | Rules: require a server-time field (request.resource.data.at == request.time) and request.time > resource.data.at + duration.value(10,'s'); App Check (SEC-06) |
| DB-02 | P1 | BLOCKED | Automated backups and tested restore | Decision: enable Blaze with a budget alert to use daily backups (7-day retention) and PITR, or accept the risk and document it |
| IP-02 | P1 | PARTIAL | Use of third-party trademarks (Minna no Nihongo, JLPT, NAT) does not imply affiliation | Legal review; keep the book name out of the app name and icons; keep the disclaimer next to every use |
| OPS-01 | P1 | PARTIAL | Uptime, errors and quota usage are monitored with alerts | Free: scheduled GitHub Action that loads the site and a data file daily (and opens an issue on failure); weekly look at Firebase Usage dashboard; consider a privacy-preserving error beacon later |
| OPS-02 | P1 | PARTIAL | Production deploys only after tests pass; rollback is documented | Switch Pages source to 'GitHub Actions' and deploy with actions/deploy-pages after the test job; rollback = git revert + push (documented) |
| OPS-05 | P1 | FAIL | Incident response, recovery objectives and runbooks exist | docs/audit/operations.md: severity levels, owner contacts, quota-exhaustion, credential-compromise, bad-deploy, data-loss runbooks; RPO/RTO |
| PRV-01 | P1 | FAIL | Privacy policy is accurate and complete | Rewrite with the data inventory (docs/audit/README.md §Privacy); add a private contact; then legal review |
| PRV-02 | P1 | FAIL | Terms of service | Draft terms; legal review |
| SCL-02 | P1 | NOT VERIFIED | Capacity is proven by a representative load test | Run k6 against the Firebase Emulator for the rules/write path; rely on provider SLAs for static delivery; run a staged beta with quota monitoring |

## Readiness scores

Weighted share of applicable checkpoints that are proven: PASS = 1, PARTIAL = 0.5, FAIL / NOT VERIFIED / BLOCKED = 0; weights P0 4, P1 3, P2 2, P3 1. Not averaged on purpose: an area with an open P0 is blocked whatever its score.

| Area | Score | Applicable checkpoints | Open launch blockers |
|---|---|---|---|
| Application security | 0.55 | 12 | — |
| Authentication & sessions | 0.69 | 12 | AUTH-13 |
| Authorization | 0.75 | 2 | AZ-02 |
| API quality & data integrity | 1.00 | 7 | — |
| Database | 0.29 | 3 | DB-02 |
| Code maintainability & testing | 0.58 | 3 | — |
| Exams & learning UX | 0.50 | 3 | — |
| Accessibility | 0.00 | 1 | — |
| Performance | 0.00 | 2 | — |
| Scalability | 0.36 | 4 | SCL-02 |
| Infrastructure | 0.50 | 1 | — |
| Deployment & operations | 0.31 | 5 | OPS-01, OPS-02, OPS-05 |
| Privacy | 0.25 | 6 | PRV-01, PRV-02, PRV-03 (P0) |
| Content & IP | 0.31 | 7 | IP-01 (P0), IP-02 |
| Mobile & stores | 0.50 | 1 | — |
| SEO | 0.50 | 1 | — |
| Monetization | n/a | 1 | — |

## All checkpoints by priority

### P0

| ID | Category | Requirement | Status | Severity | Blocks launch | Where |
|---|---|---|---|---|---|---|
| [IP-01](#ip-01) | Intellectual property | Every dataset used has a licence that allows this use | FAIL | High | yes | ATTRIBUTION.md; tools/build_vocab.py |
| [PRV-03](#prv-03) | Privacy | Children: age requirements and parental consent where the law needs them | FAIL | High | yes | privacy.html (Children) |
| [SYNC-01](#sync-01) | Data integrity | A device that has not read the cloud copy never pushes over it | PASS | High | no | app/js/sync.js (pulled, pullMerge, flush) |

### P1

| ID | Category | Requirement | Status | Severity | Blocks launch | Where |
|---|---|---|---|---|---|---|
| [API-02](#api-02) | API | Concurrent devices cannot overwrite each other's progress (lost updates) | PASS | High | no | app/js/cloud.js (push: documents:commit with currentDocument.updateTime/exists); app/js/sync.js (conflict → pull, merge, save again, ≤3 then backoff) |
| [AUTH-01](#auth-01) | Authentication | Passwords are hashed by a maintained provider and never stored, logged or returned by the app | PASS | Info | no | app/js/auth.js:44-80; app/js/views/account.js:17 |
| [AUTH-02](#auth-02) | Authentication | Login and reset do not reveal whether an email has an account (enumeration protection) | NOT VERIFIED | Medium | no | app/js/auth.js:25-26 |
| [AUTH-08](#auth-08) | Session management | No data leaks to the next person who uses the same browser after logout | PASS | High | no | app/js/views/account.js (forgetPerson); app/js/ai.js (forget); app/js/tutor.js (forgetTalks); app/js/main.js (onAuth) |
| [AUTH-10](#auth-10) | Account lifecycle | Account deletion is complete, re-authenticated and cannot be silently undone | PASS | Medium | no | app/js/views/account.js:116-128 |
| [AUTH-13](#auth-13) | Admin | Privileged accounts (Firebase/Google Cloud/GitHub owners) use strong MFA | BLOCKED | High | yes | - |
| [AZ-01](#az-01) | Authorization | Each learner can read and write only their own data (deny by default) | PASS | High | no | firestore.rules; tests/rules.test.mjs |
| [AZ-02](#az-02) | Authorization | A single account cannot exhaust shared cloud quota | PARTIAL | High | yes | firestore.rules (at == request.time; update only > at + 10 s); app/js/sync.js (MIN_GAP_MS) |
| [CQ-02](#cq-02) | Testing | Critical flows have automated tests | PARTIAL | Medium | no | tests/unit.test.mjs; tests/e2e.mjs |
| [DB-02](#db-02) | Database | Automated backups and tested restore | BLOCKED | High | yes | - |
| [IP-02](#ip-02) | Intellectual property | Use of third-party trademarks (Minna no Nihongo, JLPT, NAT) does not imply affiliation | PARTIAL | Medium | yes | index.html:7,55; README.md |
| [IP-03](#ip-03) | Intellectual property | Voice-model licences allow publishing the generated audio (and commercial use if planned) | NOT VERIFIED | Medium | no | ATTRIBUTION.md (Listening audio) |
| [OPS-01](#ops-01) | Observability | Uptime, errors and quota usage are monitored with alerts | PARTIAL | Medium | yes | - |
| [OPS-02](#ops-02) | DevSecOps | Production deploys only after tests pass; rollback is documented | PARTIAL | Medium | yes | .github/workflows/test.yml |
| [OPS-05](#ops-05) | Operations | Incident response, recovery objectives and runbooks exist | FAIL | Medium | yes | - |
| [PRV-01](#prv-01) | Privacy | Privacy policy is accurate and complete | FAIL | Medium | yes | privacy.html |
| [PRV-02](#prv-02) | Privacy | Terms of service | FAIL | Medium | yes | - |
| [SCL-01](#scl-01) | Scalability | Cloud saves stay within the free Firestore quota at the target audience | PARTIAL | High | no | app/js/sync.js:38; app/js/main.js:198 |
| [SCL-02](#scl-02) | Scalability | Capacity is proven by a representative load test | NOT VERIFIED | High | yes | - |
| [SCL-03](#scl-03) | Scalability | Static hosting bandwidth fits the audience | PARTIAL | Medium | no | - |
| [SEC-01](#sec-01) | Application security | No DOM/stored/reflected XSS sinks | PASS | Info | no | app/js/ui.js:2-35 |
| [SEC-02](#sec-02) | Browser security | Content Security Policy | PASS | Medium | no | index.html:1-30 |
| [SEC-04](#sec-04) | Secrets | No secrets in the repository or its history; secret scanning in CI | PARTIAL | Medium | no | app/js/config.js:4-7; .github/workflows/test.yml |
| [SEC-05](#sec-05) | Secrets | The public Firebase web key is restricted to the site and to the APIs it needs | NOT VERIFIED | Medium | no | docs/accounts.md (step 7) |
| [SEC-06](#sec-06) | AI / LLM | The shared AI quota cannot be drained by scripts | FAIL | Medium | no | app/js/ai.js:15-17,107-118,135 |
| [SEC-08](#sec-08) | AI / LLM | Learners are told AI answers can be wrong; data sent to the AI provider is minimal and disclosed | PARTIAL | Medium | no | privacy.html; app/js/aiui.js |

### P2

| ID | Category | Requirement | Status | Severity | Blocks launch | Where |
|---|---|---|---|---|---|---|
| [A11Y-01](#a11y-01) | Accessibility | WCAG 2.2 AA is checked automatically and manually | NOT VERIFIED | Medium | no | index.html:33; app/js/main.js:150-153 |
| [API-01](#api-01) | API | Inventory of every endpoint with permissions and limits | PASS | Info | no | docs/audit/README.md (API inventory) |
| [API-03](#api-03) | API | Network calls have timeouts, bounded retries with backoff and jitter | PASS | Medium | no | app/js/sync.js:51-52; app/js/auth.js:46; app/js/ai.js:137 |
| [AUTH-03](#auth-03) | Authentication | Password policy is enforced on the server, not only in the form (min 8, allow paste and password managers) | PARTIAL | Low | no | app/js/views/account.js:53,60 |
| [AUTH-04](#auth-04) | Authentication | Brute-force and credential-stuffing protection | PARTIAL | Medium | no | app/js/auth.js:33 (TOO_MANY_ATTEMPTS_TRY_LATER) |
| [AUTH-05](#auth-05) | Authentication | Email address ownership is verified | PASS | Low | no | app/js/auth.js:65-70 |
| [AUTH-06](#auth-06) | Session management | Tokens are short-lived and stored as safely as the architecture allows | PARTIAL | Medium | no | app/js/auth.js:16,60-62,87-97 |
| [AUTH-07](#auth-07) | Session management | Logout invalidates the session on the server; 'log out everywhere' exists | PASS | Low | no | app/js/auth.js:82-84 |
| [AUTH-09](#auth-09) | Session management | Guest progress on a shared device is not silently merged into the next account | PASS | Low | no | app/js/sync.js:18-20 |
| [AUTH-12](#auth-12) | Authentication | No open redirect after login | PASS | Info | no | app/js/views/account.js:32; app/js/router.js:21 |
| [CNT-01](#cnt-01) | Content quality | Content is automatically checked | PASS | Info | no | tools/check_*.py; .github/workflows/test.yml:17 |
| [CNT-02](#cnt-02) | Content quality | Learners can report a wrong question or translation | FAIL | Low | no | - |
| [CQ-01](#cq-01) | Code quality | Linting, formatting and type checking run in CI | PARTIAL | Low | no | package.json |
| [DB-01](#db-01) | Database | The data model fits the workload and limits | PASS | Info | no | firestore.rules:9; app/js/store.js:21 |
| [DB-03](#db-03) | Database | Database location and encryption are known | NOT VERIFIED | Low | no | - |
| [EX-02](#ex-02) | Exam integrity | Mock score reports say they are practice estimates, not official JLPT results | PASS | Low | no | app/js/views/jlpt.js:579 |
| [EX-03](#ex-03) | Exam integrity | An accidental refresh or crash during a mock does not lose answers | FAIL | Medium | no | app/js/views/jlpt.js; app/js/router.js:42 |
| [EX-04](#ex-04) | Listening | Listening audio is reliable and recovers from failures | PARTIAL | Low | no | app/js/audio.js:14-57 |
| [FE-01](#fe-01) | Frontend performance | Field Core Web Vitals (LCP ≤ 2.5 s, INP ≤ 200 ms, CLS ≤ 0.1 at p75) | NOT VERIFIED | Low | no | - |
| [INF-01](#inf-01) | Infrastructure | Hosting choice supports security headers and the target traffic at no cost | PARTIAL | Medium | no | - |
| [IP-04](#ip-04) | Intellectual property | Open data and software licences are honoured (JMdict/KANJIDIC CC BY-SA 4.0, KanjiVG CC BY-SA 3.0, Lucide ISC, Fluent Emoji MIT, Motion MIT, fonts OFL) | PASS | Info | no | ATTRIBUTION.md; index.html:55 |
| [IP-05](#ip-05) | Intellectual property | The project states its own licence and has a takedown/complaint route | FAIL | Low | no | - |
| [MOB-01](#mob-01) | Mobile | Store packages (Microsoft Store, Samsung) wrap the website | PARTIAL | Low | no | manifest.webmanifest; docs/stores.md |
| [OPS-03](#ops-03) | DevSecOps | Separate development/staging and production backends | BLOCKED | Medium | no | app/js/config.js:4 |
| [OPS-04](#ops-04) | DevSecOps | Firestore rules are deployed from the repository | PARTIAL | Medium | no | firebase.json; package.json test:rules |
| [PRV-04](#prv-04) | Privacy | Third parties receive only what is needed | PASS | Low | no | index.html:13-15 |
| [PRV-05](#prv-05) | Privacy | Data export, correction and deletion are available to the learner | PASS | Low | no | app/js/views/settings.js:16-79; app/js/views/account.js |
| [PRV-06](#prv-06) | Privacy | Retention schedule and breach response | FAIL | Medium | no | - |
| [SCL-04](#scl-04) | Scalability | Auth and email quotas fit the audience | PARTIAL | Medium | no | - |
| [SEC-03](#sec-03) | Browser security | Clickjacking, HSTS, nosniff, Referrer-Policy, Permissions-Policy | NOT VERIFIED | Low | no | - |
| [SEC-07](#sec-07) | AI / LLM | Prompt injection cannot reach private data or tools; AI output is treated as untrusted | PASS | Low | no | app/js/ai.js; app/js/tutor.js:30-80; app/js/ui.js:2 |
| [SEC-11](#sec-11) | Supply chain | Dependencies are free of known vulnerabilities and updated | PARTIAL | Low | no | package.json; package-lock.json; app/vendor/motion.js |
| [SEC-12](#sec-12) | Supply chain | CI actions and tools are pinned | PASS | Low | no | .github/workflows/test.yml:7-17 |
| [SEC-13](#sec-13) | Governance | Security contact and vulnerability disclosure policy | PARTIAL | Low | no | - |

### P3

| ID | Category | Requirement | Status | Severity | Blocks launch | Where |
|---|---|---|---|---|---|---|
| [ADM-01](#adm-01) | Admin | In-app admin panel | NOT APPLICABLE | Info | no | - |
| [ARC-01](#arc-01) | Architecture | The architecture is documented and no more complex than the product needs | PASS | Info | no | docs/audit/README.md; docs/site.md |
| [AUTH-11](#auth-11) | Authentication | Continue with Google | NOT APPLICABLE | Info | no | app/js/auth.js |
| [CLK-01](#clk-01) | Data integrity | Merging does not depend on device clocks being right | PASS | Low | no | app/js/store.js merge(a, b, newerHint); app/js/sync.js pullMerge |
| [EX-01](#ex-01) | Exam integrity | Server-authoritative timing, scoring and answer keys | NOT APPLICABLE | Info | no | app/js/views/jlpt.js:200; data/*/tests, reading, listening |
| [FE-02](#fe-02) | Frontend performance | Only the code a page needs is loaded | FAIL | Low | no | app/js/main.js:1-25 |
| [FE-03](#fe-03) | Frontend | Unused files are removed | PASS | Low | no | n4para.png; n4usage.png |
| [PAY-01](#pay-01) | Payments & ads | Payments, subscriptions, advertising | NOT APPLICABLE | Info | no | - |
| [ROB-01](#rob-01) | Robustness | A malformed URL hash cannot blank the app | PASS | Low | no | app/js/router.js:46 |
| [ROB-02](#rob-02) | Robustness | Imported or merged progress that is too large for the cloud is reported clearly | PASS | Low | no | app/js/store.js:236-245; firestore.rules:9 |
| [SEC-09](#sec-09) | Application security | Imported progress files cannot corrupt the app or pollute prototypes | PASS | Low | no | app/js/store.js:236-245, 84-128 |
| [SEC-10](#sec-10) | Application security | Server-side injection classes (SQL/NoSQL injection, SSRF, RCE, path traversal, XXE, deserialization, request smuggling, host header, template injection) | NOT APPLICABLE | Info | no | tests/serve.mjs |
| [SEO-01](#seo-01) | SEO | Public pages are discoverable; private pages are never indexed | PARTIAL | Low | no | index.html:6-7 |

## Details

### A11Y-01

**WCAG 2.2 AA is checked automatically and manually** — Accessibility · P2 · NOT VERIFIED · severity Medium · does not block launch · complexity M

- Reference: WCAG 2.2 Level AA
- Where: index.html:33; app/js/main.js:150-153
- Evidence: Skip link, focus moves to each page's h1, aria labels on icon buttons, reduced-motion setting, table views for charts (e2e). No automated axe scan; no screen-reader test.
- Existing: Many good patterns
- Missing: axe-core in e2e; manual NVDA/VoiceOver pass
- Remediation: Inject axe-core in e2e for key pages; fail on serious/critical
- Depends on: -
- Accepted when: No serious/critical axe violations
- Verified by: e2e axe test

### ADM-01

**In-app admin panel** — Admin · P3 · NOT APPLICABLE · severity Info · does not block launch · complexity -

- Reference: OWASP ASVS 4.3
- Where: -
- Evidence: No admin UI or admin role. Admin actions happen in the Firebase console and GitHub (see AUTH-13).
- Existing: -
- Missing: -
- Remediation: -
- Depends on: -
- Accepted when: -
- Verified by: -

### API-01

**Inventory of every endpoint with permissions and limits** — API · P2 · PASS · severity Info · does not block launch · complexity S

- Reference: OWASP API9 Improper Inventory
- Where: docs/audit/README.md (API inventory)
- Evidence: No first-party API; 7 Google endpoints called directly from the browser, listed with auth and limits
- Existing: Inventory
- Missing: -
- Remediation: Keep updated
- Depends on: -
- Accepted when: -
- Verified by: Review

### API-02

**Concurrent devices cannot overwrite each other's progress (lost updates)** — API · P1 · PASS · severity High · does not block launch · complexity M

- Reference: Data integrity; Firestore REST preconditions (currentDocument.updateTime)
- Where: app/js/cloud.js (push: documents:commit with currentDocument.updateTime/exists); app/js/sync.js (conflict → pull, merge, save again, ≤3 then backoff)
- Evidence: Saves are conditional on the version this device last saw. Verified: e2e "accounts: two devices open at once keep both devices' progress" (fake Firestore enforces preconditions and the 10 s rule); request shape and FAILED_PRECONDITION/ALREADY_EXISTS replies checked against the Firestore emulator REST API.
- Existing: Union merge at login (unit-tested)
- Missing: Optimistic concurrency
- Remediation: Store the document updateTime from each read/write; PATCH with currentDocument.updateTime; on FAILED_PRECONDITION pull, merge, retry (bounded)
- Depends on: -
- Accepted when: Two devices saving alternately both keep their progress
- Verified by: e2e with two contexts and a fake Firestore that enforces preconditions

### API-03

**Network calls have timeouts, bounded retries with backoff and jitter** — API · P2 · PASS · severity Medium · does not block launch · complexity S

- Reference: Google SRE book: Handling Overload / Addressing Cascading Failures
- Where: app/js/sync.js:51-52; app/js/auth.js:46; app/js/ai.js:137
- Evidence: Batch 2: fetch timeouts (auth 15 s, Firestore 20 s, AI 60 s; skipped on browsers without AbortSignal.timeout); failed saves retry after min(30 s·2^n, 10 min) × random 0.5–1.5
- Existing: Timeouts + jittered exponential backoff
- Missing: -
- Remediation: Add a fetchWithTimeout helper (15 s auth/cloud, 60 s AI); retry delay min(30 s·2^n, 10 min) × random(0.5–1.5)
- Depends on: -
- Accepted when: Hung request ends with an error message
- Verified by: unit test 'failed cloud saves back off exponentially…'

### ARC-01

**The architecture is documented and no more complex than the product needs** — Architecture · P3 · PASS · severity Info · does not block launch · complexity S

- Reference: Twelve-Factor; SRE (simplicity)
- Where: docs/audit/README.md; docs/site.md
- Evidence: Phase 0 inventory written from code: static SPA on GitHub Pages + Firebase Auth/Firestore/AI Logic via REST, no first-party server
- Existing: Static ES-module SPA, hash router, JSON content, service worker, Firebase REST
- Missing: -
- Remediation: Keep the static + BaaS design until measured need; re-evaluate when a backend becomes necessary (see SCL-01, SEC-06)
- Depends on: -
- Accepted when: Diagrams match the code
- Verified by: Review on every architectural change

### AUTH-01

**Passwords are hashed by a maintained provider and never stored, logged or returned by the app** — Authentication · P1 · PASS · severity Info · does not block launch · complexity S

- Reference: OWASP ASVS 5.0 Authentication chapter; OWASP Password Storage Cheat Sheet
- Where: app/js/auth.js:44-80; app/js/views/account.js:17
- Evidence: Passwords go only in the body of the Identity Toolkit request; FormData password is not trimmed, logged or stored; no console logging of form data
- Existing: Firebase Authentication (email/password) does hashing and salting
- Missing: Provider-internal hashing parameters are Google's (not verifiable here)
- Remediation: None
- Depends on: -
- Accepted when: No password in localStorage, sessionStorage, logs or Firestore
- Verified by: grep for password storage; e2e accounts test inspects storage (to add in AUTH-08 test)

### AUTH-02

**Login and reset do not reveal whether an email has an account (enumeration protection)** — Authentication · P1 · NOT VERIFIED · severity Medium · does not block launch · complexity S

- Reference: OWASP WSTG-IDNT-04 (account enumeration); ASVS Authentication chapter
- Where: app/js/auth.js:25-26
- Evidence: Batch 2: EMAIL_NOT_FOUND and INVALID_PASSWORD now show the same 'Email or password is wrong.' The console setting (enumeration protection) still cannot be inspected from here.
- Existing: Generic login failure message; neutral reset message
- Missing: Owner confirms Email enumeration protection is ON
- Remediation: Firebase console → Authentication → Settings → User actions → enable Email enumeration protection; map EMAIL_NOT_FOUND/INVALID_PASSWORD to one generic message
- Depends on: Console access (owner)
- Accepted when: Wrong email and wrong password give the same message
- Verified by: e2e: fake Firebase returns each code, assert identical text

### AUTH-03

**Password policy is enforced on the server, not only in the form (min 8, allow paste and password managers)** — Authentication · P2 · PARTIAL · severity Low · does not block launch · complexity S

- Reference: NIST SP 800-63B §3.1.1 (memorized secrets); ASVS Authentication chapter
- Where: app/js/views/account.js:53,60
- Evidence: Form requires 8 characters; paste and autocomplete allowed; Firebase default server minimum is 6
- Existing: Client check, autocomplete=new-password, show-password toggle
- Missing: Server-side minimum length; breached-password check
- Remediation: Firebase console password policy (Authentication → Settings → Password policy) with min 8, enforce mode
- Depends on: Console access
- Accepted when: signUp REST call with a 6-char password is refused
- Verified by: Manual REST check against the project after the setting is enabled

### AUTH-04

**Brute-force and credential-stuffing protection** — Authentication · P2 · PARTIAL · severity Medium · does not block launch · complexity M

- Reference: OWASP Credential Stuffing Prevention Cheat Sheet; ASVS Authentication chapter
- Where: app/js/auth.js:33 (TOO_MANY_ATTEMPTS_TRY_LATER)
- Evidence: Relies on Firebase's built-in throttling; no CAPTCHA/App Check
- Existing: Provider throttling with a learner-friendly message
- Missing: Bot defence on sign-up/login
- Remediation: Enable Firebase App Check (reCAPTCHA v3/Enterprise, free tier) — see SEC-06 — and Identity Platform's reCAPTCHA protection if upgrading
- Depends on: SEC-06 decision
- Accepted when: Scripted sign-ups without a valid App Check token are refused
- Verified by: Manual test after enforcement

### AUTH-05

**Email address ownership is verified** — Authentication · P2 · PASS · severity Low · does not block launch · complexity S

- Reference: ASVS Authentication chapter; OWASP Forgot Password Cheat Sheet
- Where: app/js/auth.js:65-70
- Evidence: signUp never sends sendOobCode VERIFY_EMAIL; anyone can register any address | 2026-12-13: implemented in app/js/auth.js + views/account.js with e2e tests (accounts: continue with Google…; confirm email, reset…; logging in asks…).
- Existing: Password reset goes to the address, so the real owner can always take the account back
- Missing: Verification email and banner
- Remediation: After signUp call sendOobCode {requestType: VERIFY_EMAIL}; show an unverified banner; do not block learning
- Depends on: Spark email quota (verification emails share the daily limit)
- Accepted when: New account receives a verification email; banner until verified
- Verified by: e2e with fake Firebase asserts the VERIFY_EMAIL call

### AUTH-06

**Tokens are short-lived and stored as safely as the architecture allows** — Session management · P2 · PARTIAL · severity Medium · does not block launch · complexity S

- Reference: ASVS Session Management chapter; OWASP HTML5 Security Cheat Sheet (storage)
- Where: app/js/auth.js:16,60-62,87-97
- Evidence: ID token 1 h, refreshed 60 s before expiry; refresh token kept in localStorage (same exposure as the Firebase SDK's IndexedDB); no XSS sinks found (SEC-01) but no CSP (SEC-02)
- Existing: Short ID tokens, refresh, logout on revoked refresh token
- Missing: HttpOnly cookie sessions are impossible without a server; CSP to reduce XSS blast radius
- Remediation: Ship CSP (SEC-02); keep no-innerHTML rule enforced in CI (SEC-01)
- Depends on: SEC-01, SEC-02
- Accepted when: CSP present; no HTML sinks
- Verified by: CI grep + e2e asserts CSP meta present

### AUTH-07

**Logout invalidates the session on the server; 'log out everywhere' exists** — Session management · P2 · PASS · severity Low · does not block launch · complexity M

- Reference: ASVS Session Management chapter (session termination)
- Where: app/js/auth.js:82-84
- Evidence: logOut() only deletes the local session; the refresh token stays valid until password change or account deletion. Revocation needs the Admin SDK (a backend). | 2026-12-13: implemented in app/js/auth.js + views/account.js with e2e tests (accounts: continue with Google…; confirm email, reset…; logging in asks…).
- Existing: Local session removed; password reset revokes all refresh tokens (Firebase behaviour)
- Missing: Server-side revoke
- Remediation: Document 'change your password to sign out everywhere' in Account; a backend (Cloud Functions needs Blaze) could call revokeRefreshTokens
- Depends on: Backend / billing decision
- Accepted when: Account page explains how to sign out other devices
- Verified by: Manual

### AUTH-08

**No data leaks to the next person who uses the same browser after logout** — Session management · P1 · PASS · severity High · does not block launch · complexity S

- Reference: ASVS Session Management + Data Protection chapters; WSTG-SESS-06 (logout)
- Where: app/js/views/account.js (forgetPerson); app/js/ai.js (forget); app/js/tutor.js (forgetTalks); app/js/main.js (onAuth)
- Evidence: Fixed in Batch 1: logout, account deletion and a server-ended session call forgetPerson() (app/js/views/account.js), which removes n5-ai-key, n5-ai-cache, n5-after-login and every sessionStorage n5-talk-*/n5-chat-* key. The daily AI count stays on purpose. Regression test fails on the old code and passes now.
- Existing: Per-person data cleared on logout/delete; password never stored (asserted)
- Missing: -
- Remediation: On logout and on account deletion clear n5-ai-key, n5-ai-cache, n5-ai-use and all sessionStorage n5-talk-*/n5-chat-* keys
- Depends on: -
- Accepted when: After logout none of those keys exist
- Verified by: e2e 'accounts: logging out or deleting the account leaves nothing personal…'

### AUTH-09

**Guest progress on a shared device is not silently merged into the next account** — Session management · P2 · PASS · severity Low · does not block launch · complexity S

- Reference: ASVS Data Protection chapter
- Where: app/js/sync.js:18-20
- Evidence: On login, any guest progress in this browser is merged into whichever account logs in | 2026-12-13: implemented in app/js/auth.js + views/account.js with e2e tests (accounts: continue with Google…; confirm email, reset…; logging in asks…).
- Existing: Merge is intended for 'progress before signing up'
- Missing: Consent before merging
- Remediation: Ask 'Add the progress made on this device without an account to <email>?' before merging
- Depends on: -
- Accepted when: Declining keeps the account unchanged
- Verified by: e2e with fake Firebase

### AUTH-10

**Account deletion is complete, re-authenticated and cannot be silently undone** — Account lifecycle · P1 · PASS · severity Medium · does not block launch · complexity S

- Reference: GDPR Art 17; DPDP Act 2023 s.12; Microsoft Store/Google Play account-deletion policies
- Where: app/js/views/account.js:116-128
- Evidence: Deletes users/{uid} first, then the auth user. If Firebase refuses (CREDENTIAL_TOO_OLD) the cloud data is already gone, the account stays, and the local copy is re-uploaded at the next page load, undoing the deletion. | 2026-12-13: implemented in app/js/auth.js + views/account.js with e2e tests (accounts: continue with Google…; confirm email, reset…; logging in asks…).
- Existing: Confirm dialog; Firestore doc + auth user deleted; local copy dropped
- Missing: Re-authentication before deletion; atomic order
- Remediation: Ask for the password, call signInWithPassword for a fresh token, then delete doc, then user; drop local copy whatever happens
- Depends on: -
- Accepted when: Deletion either fully succeeds or changes nothing
- Verified by: e2e with fake Firebase returning CREDENTIAL_TOO_OLD

### AUTH-11

**Continue with Google** — Authentication · P3 · NOT APPLICABLE · severity Info · does not block launch · complexity M

- Reference: OIDC Core; Google Identity Services; OAuth 2.0 Security BCP
- Where: app/js/auth.js
- Evidence: Not implemented: only email/password. If added, use Firebase Auth's Google provider (signInWithIdp verifies the ID token signature, aud, iss, exp server-side) and link accounts only after re-authentication. | 2026-12-13: implemented in app/js/auth.js + views/account.js with e2e tests (accounts: continue with Google…; confirm email, reset…; logging in asks…).
- Existing: -
- Missing: -
- Remediation: Only if wanted: add via Firebase signInWithPopup/Idp, minimum scopes openid email profile, authorised domains restricted
- Depends on: Owner decision
- Accepted when: -
- Verified by: -

### AUTH-12

**No open redirect after login** — Authentication · P2 · PASS · severity Info · does not block launch · complexity S

- Reference: ASVS 5.1.5; WSTG-CLNT-04
- Where: app/js/views/account.js:32; app/js/router.js:21
- Evidence: The return target comes from sessionStorage and is applied with location.hash only, so it can never leave the page
- Existing: Hash-only navigation
- Missing: -
- Remediation: -
- Depends on: -
- Accepted when: Target outside the hash is impossible
- Verified by: Code review

### AUTH-13

**Privileged accounts (Firebase/Google Cloud/GitHub owners) use strong MFA** — Admin · P1 · BLOCKED · severity High · blocks launch · complexity S

- Reference: NIST SSDF PO.5; Google Cloud/Firebase IAM best practices
- Where: -
- Evidence: There is no in-app admin; the Firebase console and the GitHub repo are the admin surfaces. Their MFA settings cannot be inspected from here.
- Existing: -
- Missing: Evidence that the Google account owning n5-japanese-38ab9 and the GitHub account have 2-step verification (passkey or authenticator)
- Remediation: Turn on 2SV with passkeys on both accounts; keep recovery codes offline
- Depends on: Owner
- Accepted when: Owner confirms 2SV on both
- Verified by: Owner checklist

### AZ-01

**Each learner can read and write only their own data (deny by default)** — Authorization · P1 · PASS · severity High · does not block launch · complexity M

- Reference: ASVS Authorization chapter; OWASP API1:2023 BOLA
- Where: firestore.rules; tests/rules.test.mjs
- Evidence: Rules tested on the Firestore emulator (npm run test:rules, CI): own read/create/update/delete allowed; other user, logged-out, extra field, oversize, wrong types, client-supplied time all refused. Deployed rules: owner step O-07 (NOT VERIFIED until deployed).
- Existing: Owner-only rules in the repo
- Missing: Automated rules tests (Firebase Emulator); proof that the deployed rules equal the repo
- Remediation: Add @firebase/rules-unit-testing tests (user A cannot read/write B, unknown fields refused, oversize refused, unauthenticated refused); deploy rules with firebase-tools from the repo
- Depends on: Java + firebase-tools in CI
- Accepted when: Cross-account read/write denied in emulator tests; deployed rules match the repo
- Verified by: npm run test:rules in CI

### AZ-02

**A single account cannot exhaust shared cloud quota** — Authorization · P1 · PARTIAL · severity High · blocks launch · complexity M

- Reference: OWASP API4:2023 Unrestricted Resource Consumption
- Where: firestore.rules (at == request.time; update only > at + 10 s); app/js/sync.js (MIN_GAP_MS)
- Evidence: One save per 10 s per learner, enforced by rules with server time (≤ 8,640 writes/day per account; limits but does not fully prevent one account using a large share of the 20k/day). Tested on the emulator. Stays PARTIAL until the owner deploys the rules (O-07) and App Check (T-09) is on.
- Existing: Size cap only
- Missing: Per-user write throttle
- Remediation: Rules: require a server-time field (request.resource.data.at == request.time) and request.time > resource.data.at + duration.value(10,'s'); App Check (SEC-06)
- Depends on: AZ-01 tests, SCL-02 batching
- Accepted when: A second write within 10 s is refused by rules
- Verified by: Emulator rules test

### CLK-01

**Merging does not depend on device clocks being right** — Data integrity · P3 · PASS · severity Low · does not block launch · complexity S

- Reference: Data integrity
- Where: app/js/store.js merge(a, b, newerHint); app/js/sync.js pullMerge
- Evidence: Settings come from the copy saved last by the server's clock when known (cloud updateTime differs from this device's last save → cloud newer).
- Existing: Clock-independent merge for learning data
- Missing: Server time
- Remediation: Optional: store Firestore updateTime with each pull and prefer it over client time (part of T-03)
- Depends on: T-03
- Accepted when: -
- Verified by: -

### CNT-01

**Content is automatically checked** — Content quality · P2 · PASS · severity Info · does not block launch · complexity S

- Reference: Product quality
- Where: tools/check_*.py; .github/workflows/test.yml:17
- Evidence: npm run check:data passes (grammar, tests, sets, sentences) and runs in CI
- Existing: Data checks in CI
- Missing: -
- Remediation: -
- Depends on: -
- Accepted when: -
- Verified by: CI

### CNT-02

**Learners can report a wrong question or translation** — Content quality · P2 · FAIL · severity Low · does not block launch · complexity S

- Reference: Content review workflow
- Where: -
- Evidence: No in-app report link
- Existing: -
- Missing: Report mechanism
- Remediation: Add 'Report a problem with this question' opening a prefilled GitHub issue (no personal data) — or a form on a free service
- Depends on: -
- Accepted when: Link on every question review
- Verified by: e2e

### CQ-01

**Linting, formatting and type checking run in CI** — Code quality · P2 · PARTIAL · severity Low · does not block launch · complexity M

- Reference: NIST SSDF PW.7
- Where: package.json
- Evidence: ESLint (eslint.config.js: undefined names, unused code, no innerHTML) runs in CI via npm run lint. No formatter or type checking.
- Existing: Consistent hand style; tests
- Missing: Static checks
- Remediation: Add ESLint (flat config, browser globals, no-restricted-properties for innerHTML) and tsc --checkJs --noEmit on app/js gradually
- Depends on: -
- Accepted when: CI green with linters
- Verified by: CI

### CQ-02

**Critical flows have automated tests** — Testing · P1 · PARTIAL · severity Medium · does not block launch · complexity M

- Reference: Testing strategy
- Where: tests/unit.test.mjs; tests/e2e.mjs
- Evidence: Baseline at fdc9618: 16/16 unit, 49/49 browser tests, data checks pass. Accounts are tested only against a fake Firebase; no rules tests; no multi-device test; no a11y scan; no CSP test.
- Existing: Broad e2e coverage
- Missing: Rules, concurrency, logout-isolation, a11y tests
- Remediation: See AZ-01, API-02, AUTH-08, A11Y-01
- Depends on: -
- Accepted when: -
- Verified by: CI

### DB-01

**The data model fits the workload and limits** — Database · P2 · PASS · severity Info · does not block launch · complexity S

- Reference: Firestore limits (1 MiB/document)
- Where: firestore.rules:9; app/js/store.js:21
- Evidence: One document per user, progress as a JSON string. A synthetic learner who finished all 2,765 items, 30 tests with full history and a year of activity serialises to 213,552 bytes (< 900,000 rule cap, < 1 MiB). Only key lookups by uid: cost is the same at 10k, 100k or 1M users; no query or index exists.
- Existing: Single-document model
- Missing: -
- Remediation: Keep history capped (10 per test, already)
- Depends on: -
- Accepted when: -
- Verified by: Size check script (in SCALABILITY_PLAN.md)

### DB-02

**Automated backups and tested restore** — Database · P1 · BLOCKED · severity High · blocks launch · complexity M

- Reference: SRE; NIST CSF RC.RP
- Where: -
- Evidence: Firestore scheduled backups, PITR and managed export need the Blaze (billing) plan; the project is on the free plan by the owner's rule. No backup exists apart from each device's local copy and the learner's own Export.
- Existing: Local copies + manual export
- Missing: Server-side backup
- Remediation: Decision: enable Blaze with a budget alert to use daily backups (7-day retention) and PITR, or accept the risk and document it
- Depends on: Owner decision (billing)
- Accepted when: A restore into a test database succeeds
- Verified by: Quarterly restore drill

### DB-03

**Database location and encryption are known** — Database · P2 · NOT VERIFIED · severity Low · does not block launch · complexity S

- Reference: DPDP cross-border; GDPR Ch. V
- Where: -
- Evidence: Firestore encrypts at rest by default (Google docs). The database region cannot be read from here.
- Existing: -
- Missing: Region recorded in docs
- Remediation: Record the region from Firestore → Settings in docs/audit/README.md
- Depends on: Owner
- Accepted when: Region documented
- Verified by: -

### EX-01

**Server-authoritative timing, scoring and answer keys** — Exam integrity · P3 · NOT APPLICABLE · severity Info · does not block launch · complexity L

- Reference: Product requirement
- Where: app/js/views/jlpt.js:200; data/*/tests, reading, listening
- Evidence: By design, mocks are private self-assessment: answer keys ship in the content JSON, scoring runs in the browser, results are stored only in the learner's own record, and there are no certificates, rankings or rewards with value. Cheating only affects the cheater.
- Existing: Client scoring (covered by e2e)
- Missing: -
- Remediation: Becomes P0 if results ever gain outside value (certificates, leaderboards, prizes): then serve questions and score on a server
- Depends on: -
- Accepted when: -
- Verified by: -

### EX-02

**Mock score reports say they are practice estimates, not official JLPT results** — Exam integrity · P2 · PASS · severity Low · does not block launch · complexity S

- Reference: Consumer protection; JLPT trademark use
- Where: app/js/views/jlpt.js:579
- Evidence: Batch 1: every mock score report (N5 and N4) says 'Practice estimate … not an official JLPT result … scaled scores'; pass text softened to 'on track for'. The unused old mock code in app/js/views/exam.js (which said 'ready for the real JLPT') was removed.
- Existing: Disclaimer on the report + footer
- Missing: -
- Remediation: Add 'Practice estimate — not an official JLPT result.' under the score
- Depends on: -
- Accepted when: Text visible on every mock result
- Verified by: e2e N5 and N4 mock tests assert the text

### EX-03

**An accidental refresh or crash during a mock does not lose answers** — Exam integrity · P2 · FAIL · severity Medium · does not block launch · complexity M

- Reference: Product reliability
- Where: app/js/views/jlpt.js; app/js/router.js:42
- Evidence: Leaving by link asks for confirmation and beforeunload warns, but answers live only in memory: a crash, closed tab or reload loses the attempt
- Existing: Leave guard
- Missing: Autosave/resume
- Remediation: Save answers + remaining time to sessionStorage per exam on every change; offer resume on reopen within 2 h
- Depends on: -
- Accepted when: Reload mid-exam resumes with the same answers
- Verified by: e2e reload test

### EX-04

**Listening audio is reliable and recovers from failures** — Listening · P2 · PARTIAL · severity Low · does not block launch · complexity S

- Reference: Product reliability
- Where: app/js/audio.js:14-57
- Evidence: Clips are preloaded as blobs, a broken file does not stop playback (onerror resolves); 64 kbps mono MP3, 3.9 MB per N5 mock; served by GitHub Pages CDN
- Existing: Preload, error tolerance, e2e coverage
- Missing: Visible message when a clip failed to load; retry button
- Remediation: Show 'Some audio could not load — check your connection' with Retry before the section starts
- Depends on: -
- Accepted when: Failed clip produces a visible notice
- Verified by: e2e with a routed 404 clip

### FE-01

**Field Core Web Vitals (LCP ≤ 2.5 s, INP ≤ 200 ms, CLS ≤ 0.1 at p75)** — Frontend performance · P2 · NOT VERIFIED · severity Low · does not block launch · complexity S

- Reference: web.dev CWV
- Where: -
- Evidence: No real-user data (no analytics by design). Lab, localhost, no throttling: LCP 268–540 ms, CLS 0.042–0.089, 0 console errors on /, a vocab page and a mock.
- Existing: Good lab numbers
- Missing: Field data
- Remediation: Optional: Chrome UX Report once traffic is enough (no code needed); or a privacy-friendly web-vitals beacon
- Depends on: -
- Accepted when: -
- Verified by: PageSpeed Insights

### FE-02

**Only the code a page needs is loaded** — Frontend performance · P3 · FAIL · severity Low · does not block launch · complexity M

- Reference: Bundle hygiene
- Where: app/js/main.js:1-25
- Evidence: main.js statically imports all 12 views and every module: 57 requests / 660–680 KB uncompressed same-origin on a cold load, unminified
- Existing: Service worker caches the shell
- Missing: Lazy views, minification
- Remediation: Dynamic import() per route; optional esbuild minify step (keep no-build dev mode)
- Depends on: -
- Accepted when: Cold load bytes halved
- Verified by: weigh script (../production/SCALABILITY_PLAN.md)

### FE-03

**Unused files are removed** — Frontend · P3 · PASS · severity Low · does not block launch · complexity S

- Reference: Maintainability
- Where: n4para.png; n4usage.png
- Evidence: Batch 1: n4para.png and n4usage.png deleted; unused old mock code (88 lines) removed from app/js/views/exam.js
- Existing: -
- Missing: -
- Remediation: Delete them
- Depends on: -
- Accepted when: Files gone
- Verified by: git ls-files

### INF-01

**Hosting choice supports security headers and the target traffic at no cost** — Infrastructure · P2 · PARTIAL · severity Medium · does not block launch · complexity M

- Reference: Twelve-Factor; cost engineering
- Where: -
- Evidence: GitHub Pages: free, HTTPS, CDN; but no custom headers and a 100 GB/month soft bandwidth limit
- Existing: Free static CDN
- Missing: Headers; bandwidth headroom
- Remediation: When headers or bandwidth matter, move to Cloudflare Pages (free, _headers file, no bandwidth fee) with the same files; optional custom domain (~US$10–15/year)
- Depends on: Owner decision
- Accepted when: -
- Verified by: -

### IP-01

**Every dataset used has a licence that allows this use** — Intellectual property · P0 · FAIL · severity High · blocks launch · complexity L

- Reference: Copyright law; open data licences
- Where: ATTRIBUTION.md; tools/build_vocab.py
- Evidence: Word-to-lesson assignment, order and romaji come from vitto4/MinnaNoDS, whose README says: 'The lack of license is deliberate'. No licence = no permission to reuse. The lists derive from a commercial textbook (3A Corporation).
- Existing: Attribution and a no-affiliation notice
- Missing: A licence or permission, or replacement data
- Remediation: Legal review. Options: ask the MinnaNoDS author for a licence; or rebuild the lesson lists independently from the learner's own copy of the book (facts of which words appear are less protected than expression, but this is a legal judgement); or reorganise lessons around a self-made syllabus
- Depends on: Legal advice; owner
- Accepted when: Written licence/permission on file or data replaced
- Verified by: Content licence register updated

### IP-02

**Use of third-party trademarks (Minna no Nihongo, JLPT, NAT) does not imply affiliation** — Intellectual property · P1 · PARTIAL · severity Medium · blocks launch · complexity S

- Reference: Trademark law; Google Play/Microsoft Store metadata policy
- Where: index.html:7,55; README.md
- Evidence: Disclaimers present (footer, ATTRIBUTION.md). The page description and store listing lead with 'Minna no Nihongo order'.
- Existing: Disclaimer
- Missing: Legal review of name use in titles/store listings
- Remediation: Legal review; keep the book name out of the app name and icons; keep the disclaimer next to every use
- Depends on: Legal advice
- Accepted when: Reviewer sign-off
- Verified by: -

### IP-03

**Voice-model licences allow publishing the generated audio (and commercial use if planned)** — Intellectual property · P1 · NOT VERIFIED · severity Medium · does not block launch · complexity S

- Reference: AivisHub ACML 1.0 per model
- Where: ATTRIBUTION.md (Listening audio)
- Evidence: ATTRIBUTION.md states ACML 1.0 for morioki, まお and fumifumi. The AivisHub search API used here did not return licence fields, so each model's current terms were not confirmed.
- Existing: Credits in footer and ATTRIBUTION.md
- Missing: Saved copy of each model's licence page
- Remediation: Open each model page on hub.aivis-project.com, save the licence text/version and date into docs, confirm credit wording and commercial terms
- Depends on: -
- Accepted when: Licence copies stored
- Verified by: Register updated

### IP-04

**Open data and software licences are honoured (JMdict/KANJIDIC CC BY-SA 4.0, KanjiVG CC BY-SA 3.0, Lucide ISC, Fluent Emoji MIT, Motion MIT, fonts OFL)** — Intellectual property · P2 · PASS · severity Info · does not block launch · complexity S

- Reference: Licence terms
- Where: ATTRIBUTION.md; index.html:55
- Evidence: Each source is listed with its licence; share-alike data is declared CC BY-SA
- Existing: Attribution
- Missing: -
- Remediation: Keep the register current
- Depends on: -
- Accepted when: -
- Verified by: Review per new asset

### IP-05

**The project states its own licence and has a takedown/complaint route** — Intellectual property · P2 · FAIL · severity Low · does not block launch · complexity S

- Reference: Licensing hygiene; DMCA-style notice
- Where: -
- Evidence: No LICENSE file; no copyright complaint process
- Existing: -
- Missing: LICENSE (code) + content licence statement; complaint contact
- Remediation: Owner chooses licences (code e.g. MIT; data CC BY-SA 4.0 because of JMdict); add a 'Copyright concerns' section to privacy/terms
- Depends on: Owner decision
- Accepted when: Files present
- Verified by: -

### MOB-01

**Store packages (Microsoft Store, Samsung) wrap the website** — Mobile · P2 · PARTIAL · severity Low · does not block launch · complexity S

- Reference: Store policies; OWASP MASVS (PWA wrapper)
- Where: manifest.webmanifest; docs/stores.md
- Evidence: PWABuilder packages load the live site; in-app account deletion exists; privacy URL exists. Google Play is not planned (no TWA) so Play policies are not applicable now. Store submissions pending the owner.
- Existing: Manifest, screenshots, listing
- Missing: Age rating answers consistent with PRV-03
- Remediation: Finish PRV-01..03 before submission
- Depends on: PRV-01..03
- Accepted when: Store approval
- Verified by: -

### OPS-01

**Uptime, errors and quota usage are monitored with alerts** — Observability · P1 · PARTIAL · severity Medium · blocks launch · complexity S

- Reference: SRE monitoring; ASVS 7
- Where: -
- Evidence: Daily uptime check opens an issue (.github/workflows/uptime.yml). Not yet: client error reports, quota alerts (owner: Firebase console budget/usage alerts).
- Existing: Sync status shown to the learner
- Missing: Owner-facing monitoring
- Remediation: Free: scheduled GitHub Action that loads the site and a data file daily (and opens an issue on failure); weekly look at Firebase Usage dashboard; consider a privacy-preserving error beacon later
- Depends on: -
- Accepted when: A failing check opens an issue
- Verified by: Simulated failure

### OPS-02

**Production deploys only after tests pass; rollback is documented** — DevSecOps · P1 · PARTIAL · severity Medium · blocks launch · complexity S

- Reference: NIST SSDF PS.3/PW.9; SRE release engineering
- Where: .github/workflows/test.yml
- Evidence: CI runs lint, data checks, unit, browser and rules tests on every push. Deploy still from the branch: gating needs the owner to switch Pages to GitHub Actions (O-06). Rollback: git revert + push.
- Existing: CI tests on every push
- Missing: Gated deploy; documented rollback
- Remediation: Switch Pages source to 'GitHub Actions' and deploy with actions/deploy-pages after the test job; rollback = git revert + push (documented)
- Depends on: Owner changes Pages source setting
- Accepted when: A failing test blocks the deploy
- Verified by: Throwaway branch run

### OPS-03

**Separate development/staging and production backends** — DevSecOps · P2 · BLOCKED · severity Medium · does not block launch · complexity M

- Reference: Twelve-Factor (dev/prod parity, config)
- Where: app/js/config.js:4
- Evidence: One Firebase project for everything; tests use a stub. A second free project for staging conflicts with the owner's 'no multiple projects' rule unless the owner allows it for staging only.
- Existing: Test stubs
- Missing: Staging backend
- Remediation: Owner decision; or use the Firebase Emulator Suite as the non-production backend
- Depends on: Owner decision
- Accepted when: -
- Verified by: -

### OPS-04

**Firestore rules are deployed from the repository** — DevSecOps · P2 · PARTIAL · severity Medium · does not block launch · complexity M

- Reference: Configuration management
- Where: firebase.json; package.json test:rules
- Evidence: firebase.json added; rules tested in CI. Deploy is still a manual owner step: npx firebase-tools deploy --only firestore:rules (O-07).
- Existing: -
- Missing: firebase.json + deploy job
- Remediation: Add firebase.json; deploy rules in CI with a least-privilege service account (secret in GitHub Actions secrets)
- Depends on: Owner creates the service account
- Accepted when: Deployed rules = repo
- Verified by: CI

### OPS-05

**Incident response, recovery objectives and runbooks exist** — Operations · P1 · FAIL · severity Medium · blocks launch · complexity S

- Reference: SRE incident management; NIST CSF RS
- Where: -
- Evidence: None existed
- Existing: -
- Missing: Runbooks
- Remediation: docs/audit/operations.md: severity levels, owner contacts, quota-exhaustion, credential-compromise, bad-deploy, data-loss runbooks; RPO/RTO
- Depends on: -
- Accepted when: Document reviewed
- Verified by: Tabletop exercise

### PAY-01

**Payments, subscriptions, advertising** — Payments & ads · P3 · NOT APPLICABLE · severity Info · does not block launch · complexity -

- Reference: PCI DSS; Play Billing; AdMob
- Where: -
- Evidence: No payments, subscriptions or ads exist; privacy page promises none
- Existing: -
- Missing: -
- Remediation: Re-audit before adding any
- Depends on: -
- Accepted when: -
- Verified by: -

### PRV-01

**Privacy policy is accurate and complete** — Privacy · P1 · FAIL · severity Medium · blocks launch · complexity S

- Reference: GDPR Art 13; DPDP s.5; Play/Microsoft Store policy
- Where: privacy.html
- Evidence: Inaccurate: 'Only you can read it' (project owners can read Firestore). Missing: Google Fonts (sends IP to Google), Gemini free-tier data use, data location, retention, legal basis, grievance contact. Requests go to public GitHub issues.
- Existing: Readable policy covering accounts, progress, AI, deletion
- Missing: Corrections and missing sections
- Remediation: Rewrite with the data inventory (docs/audit/README.md §Privacy); add a private contact; then legal review
- Depends on: Legal review
- Accepted when: Lawyer sign-off
- Verified by: -

### PRV-02

**Terms of service** — Privacy · P1 · FAIL · severity Medium · blocks launch · complexity S

- Reference: Consumer law; store requirements
- Where: -
- Evidence: No terms
- Existing: -
- Missing: Terms (no warranty, acceptable use, AI disclaimer, content licences, governing law)
- Remediation: Draft terms; legal review
- Depends on: Legal review
- Accepted when: Published and linked at sign-up
- Verified by: -

### PRV-03

**Children: age requirements and parental consent where the law needs them** — Privacy · P0 · FAIL · severity High · blocks launch · complexity M

- Reference: DPDP Act 2023 s.9 (under 18: verifiable parental consent); COPPA (under 13); GDPR Art 8
- Where: privacy.html (Children)
- Evidence: The policy says the course suits all ages, and sign-up asks for no age. Under India's DPDP Act a child is under 18 and needs verifiable parental consent (obligations phased in by the DPDP Rules 2025 — dates need legal confirmation).
- Existing: -
- Missing: Age statement / gate, parental-consent path or an 18+/13+ policy
- Remediation: Legal decision first; then an age confirmation at sign-up and policy text
- Depends on: Legal advice
- Accepted when: Chosen policy implemented
- Verified by: e2e sign-up with age checkbox

### PRV-04

**Third parties receive only what is needed** — Privacy · P2 · PASS · severity Low · does not block launch · complexity M

- Reference: Data minimisation (GDPR Art 5; DPDP)
- Where: index.html:13-15
- Evidence: fonts self-hosted in app/fonts (OFL), no Google Fonts request (e2e asserts); referrer policy strict-origin-when-cross-origin
- Existing: No analytics, ads or trackers
- Missing: Self-hosted fonts or disclosure
- Remediation: Self-host subsetted WOFF2 fonts (OFL allows), which also helps offline use and LCP
- Depends on: -
- Accepted when: No requests to fonts.googleapis.com
- Verified by: e2e asserts no third-party font requests

### PRV-05

**Data export, correction and deletion are available to the learner** — Privacy · P2 · PASS · severity Low · does not block launch · complexity S

- Reference: GDPR Arts 15–20; DPDP Act 2023 ss.11–13
- Where: app/js/views/settings.js:16-79; app/js/views/account.js
- Evidence: Export/import of progress (e2e-tested); delete account (see AUTH-10); name/email cannot be changed in-app | 2026-12-13: implemented in app/js/auth.js + views/account.js with e2e tests (accounts: continue with Google…; confirm email, reset…; logging in asks…).
- Existing: Export, delete
- Missing: Change name/email
- Remediation: Add name change (accounts:update displayName) and email change with verification (verifyAndChangeEmail)
- Depends on: -
- Accepted when: -
- Verified by: e2e

### PRV-06

**Retention schedule and breach response** — Privacy · P2 · FAIL · severity Medium · does not block launch · complexity S

- Reference: GDPR Art 5(1)(e), 33; DPDP s.8(6)
- Where: -
- Evidence: No retention period for inactive accounts; no breach procedure
- Existing: -
- Missing: Documents
- Remediation: Write retention (e.g. delete accounts inactive 3 years after notice) and an incident/breach runbook (docs/audit/operations.md)
- Depends on: Legal review
- Accepted when: Documents exist
- Verified by: -

### ROB-01

**A malformed URL hash cannot blank the app** — Robustness · P3 · PASS · severity Low · does not block launch · complexity S

- Reference: Defensive coding
- Where: app/js/router.js:46
- Evidence: router.js: malformed hash shows Page not found (e2e "robustness: a broken link")
- Existing: -
- Missing: Safe decode
- Remediation: Wrap decodeURIComponent in try/catch and render the 404 page on failure
- Depends on: -
- Accepted when: #/%E0 shows the 404 page
- Verified by: e2e

### ROB-02

**Imported or merged progress that is too large for the cloud is reported clearly** — Robustness · P3 · PASS · severity Low · does not block launch · complexity S

- Reference: Defensive coding
- Where: app/js/store.js:236-245; firestore.rules:9
- Evidence: store.importJSON refuses > 850,000 chars (unit test); cloud.push refuses >= 890,000 chars with a clear message
- Existing: Rules size cap
- Missing: Size check on import and before push
- Remediation: Refuse imports whose JSON.stringify length ≥ 850,000; in cloud.push, if the payload is too large show a clear message
- Depends on: -
- Accepted when: Oversized import refused with a message
- Verified by: unit + e2e

### SCL-01

**Cloud saves stay within the free Firestore quota at the target audience** — Scalability · P1 · PARTIAL · severity High · does not block launch · complexity S

- Reference: Firestore quotas (Spark: 50k reads, 20k writes, 20k deletes per day)
- Where: app/js/sync.js:38; app/js/main.js:198
- Evidence: Batch 2: everyday changes (review answers, learned items, settings) are saved to the cloud at most once every 60 s; milestones (finished step/test/drill/talk, import, reset) 2.5 s after they happen; tab hide, logout and Save now save at once. Measured with tools/measure_sync.mjs: 12 reviews at 3 s each went from 12 writes to 0 within the measured window (one write per minute at most). Estimated ~12 writes per daily learner, so the free 20,000 writes/day cover ~1,650 daily learners (was ~240). Beyond that needs Blaze (owner decision) — no load test yet.
- Existing: Write batching + milestone saves; regression e2e (fails on the old code with 5 writes for 6 answers)
- Missing: Skip the write on an unchanged page load; Blaze decision for > ~1,650 DAU
- Remediation: Save at most once per 60 s while active, plus immediately on finishing a step/test, on tab hide and on logout; no write on page load when nothing changed. Expected ~5–10× fewer writes. Beyond ~1,500 DAU: Blaze plan (owner decision).
- Depends on: -
- Accepted when: ≤ 1 write per 60 s of continuous reviewing; no write on unchanged load
- Verified by: e2e 'review answers are batched…'; unit test BATCH_MS; tools/measure_sync.mjs

### SCL-02

**Capacity is proven by a representative load test** — Scalability · P1 · NOT VERIFIED · severity High · blocks launch · complexity M

- Reference: SRE capacity planning
- Where: -
- Evidence: No load test has been run. Load-testing the production Firebase project would consume its daily quota (and is not authorised); GitHub Pages and Google APIs are third-party services.
- Existing: Workload model (../production/SCALABILITY_PLAN.md)
- Missing: Measured capacity
- Remediation: Run k6 against the Firebase Emulator for the rules/write path; rely on provider SLAs for static delivery; run a staged beta with quota monitoring
- Depends on: Emulator in CI; OPS-04 decision
- Accepted when: Documented results
- Verified by: k6 report

### SCL-03

**Static hosting bandwidth fits the audience** — Scalability · P1 · PARTIAL · severity Medium · does not block launch · complexity M

- Reference: GitHub Pages limits (100 GB/month soft)
- Where: -
- Evidence: Cold load ≈ 0.66 MB uncompressed from our site (gzip on Pages reduces it), plus 3.9 MB audio per N5 mock. Estimate: the soft limit is reached around 3,000–5,000 daily learners.
- Existing: SW caching (revalidation requests are small)
- Missing: Headroom beyond ~3k DAU
- Remediation: Move to a host without a bandwidth cap on the free tier (e.g. Cloudflare Pages) when monthly traffic passes ~60 GB
- Depends on: INF-01
- Accepted when: -
- Verified by: Monthly traffic check

### SCL-04

**Auth and email quotas fit the audience** — Scalability · P2 · PARTIAL · severity Medium · does not block launch · complexity S

- Reference: Firebase Auth limits
- Where: -
- Evidence: Spark: 150 password-reset emails/day (localised Google docs; English table not readable), new-account limit per IP per hour (schools behind one IP may hit it)
- Existing: Friendly TOO_MANY_ATTEMPTS message
- Missing: Plan for classrooms
- Remediation: Document; for classrooms, stagger sign-ups; Blaze raises limits
- Depends on: -
- Accepted when: -
- Verified by: -

### SEC-01

**No DOM/stored/reflected XSS sinks** — Application security · P1 · PASS · severity Info · does not block launch · complexity S

- Reference: OWASP Top 10 A03 Injection (XSS); ASVS Encoding/Sanitization chapter
- Where: app/js/ui.js:2-35
- Evidence: No HTML sinks in app/js; since Batch 1 a unit test scans every app module for innerHTML/outerHTML/insertAdjacentHTML/document.write/eval/new Function/string timers and fails on any hit
- Existing: h() helper + unit-test guard
- Missing: -
- Remediation: Add a CI step that fails on those sinks in app/js
- Depends on: -
- Accepted when: CI fails if a sink is introduced
- Verified by: unit test 'app code never builds HTML from strings'

### SEC-02

**Content Security Policy** — Browser security · P1 · PASS · severity Medium · does not block launch · complexity M

- Reference: OWASP Secure Headers Project; ASVS Configuration chapter
- Where: index.html:1-30
- Evidence: index.html meta CSP (script-src self, no inline script; connect-src only Firebase/AI hosts); e2e fails on any securitypolicyviolation
- Existing: -
- Missing: CSP limiting script-src to self, connect-src to the Google APIs used
- Remediation: Move inline script/onclick to a file; add meta CSP: default-src 'self'; script-src 'self'; style-src 'self' fonts.googleapis.com 'unsafe-inline'? (check); font-src fonts.gstatic.com; connect-src 'self' identitytoolkit/securetoken/firestore/firebasevertexai/generativelanguage .googleapis.com; img-src 'self' data: blob:; media-src 'self' blob:; object-src 'none'; base-uri 'self'
- Depends on: Full e2e run with CSP on
- Accepted when: No CSP violations in the full e2e suite
- Verified by: e2e collects securitypolicyviolation events

### SEC-03

**Clickjacking, HSTS, nosniff, Referrer-Policy, Permissions-Policy** — Browser security · P2 · NOT VERIFIED · severity Low · does not block launch · complexity M

- Reference: OWASP Secure Headers Project; OWASP Clickjacking Defense Cheat Sheet
- Where: -
- Evidence: Live site not reachable from this environment. GitHub Pages is known to send no frame-ancestors/X-Frame-Options/CSP; github.io is HTTPS-only. Destructive actions need confirm() dialogs, which limits clickjacking impact.
- Existing: HTTPS via GitHub Pages
- Missing: Header control
- Remediation: Move static hosting to a free host with header files (Cloudflare Pages _headers) or accept; add <meta name=referrer content=strict-origin-when-cross-origin>
- Depends on: Hosting decision (INF-01)
- Accepted when: securityheaders-style check passes
- Verified by: curl -I of production after change

### SEC-04

**No secrets in the repository or its history; secret scanning in CI** — Secrets · P1 · PARTIAL · severity Medium · does not block launch · complexity S

- Reference: NIST SSDF PS.1; ASVS Configuration chapter (secrets)
- Where: app/js/config.js:4-7; .github/workflows/test.yml
- Evidence: Pattern scan of all 111 commits found only the public Firebase web API key (not a secret). Gemini/TTS keys used by tools come from environment/network secrets (tools/make-audio-gemini.py:8). No automated secret scanning.
- Existing: No secrets committed
- Missing: CI secret scan
- Remediation: Enable GitHub secret scanning + push protection (free for public repos) and/or add gitleaks to CI
- Depends on: Repo settings (owner) for push protection
- Accepted when: CI fails on a committed test secret
- Verified by: Throwaway branch test

### SEC-05

**The public Firebase web key is restricted to the site and to the APIs it needs** — Secrets · P1 · NOT VERIFIED · severity Medium · does not block launch · complexity S

- Reference: Firebase docs: API keys; Google Cloud API key best practices
- Where: docs/accounts.md (step 7)
- Evidence: Restriction is recommended in docs but the console state cannot be inspected
- Existing: Docs
- Missing: Evidence of HTTP-referrer + API restrictions
- Remediation: Google Cloud console → Credentials → Browser key: Websites = the production origin (+ localhost for dev); APIs = Identity Toolkit, Token Service, Firestore, Firebase AI Logic
- Depends on: Owner
- Accepted when: Requests with another Referer are refused
- Verified by: Owner screenshot / gcloud services api-keys describe

### SEC-06

**The shared AI quota cannot be drained by scripts** — AI / LLM · P1 · FAIL · severity Medium · does not block launch · complexity M

- Reference: OWASP LLM10 Unbounded Consumption; API4
- Where: app/js/ai.js:15-17,107-118,135
- Evidence: The 60-a-day limit is counted in each browser's localStorage, and the only server credential is the public web key (Referer is spoofable outside browsers). No App Check. Impact: AI features off for everyone for the day; no money at risk while no billing account is linked.
- Existing: Per-browser soft cap; graceful 'limit reached' message
- Missing: Server-enforced limit
- Remediation: Turn on App Check (reCAPTCHA v3) for the web app and enforce it for Firebase AI Logic (currently docs/ai.md says not to, because the site sends no token — add the App Check token header via the REST exchange)
- Depends on: App Check site key (owner), free reCAPTCHA quota
- Accepted when: Calls without a valid App Check token get 401
- Verified by: Manual curl without token after enforcement

### SEC-07

**Prompt injection cannot reach private data or tools; AI output is treated as untrusted** — AI / LLM · P2 · PASS · severity Low · does not block launch · complexity S

- Reference: OWASP LLM01, LLM05
- Where: app/js/ai.js; app/js/tutor.js:30-80; app/js/ui.js:2
- Evidence: The model has no tools, no database access and only sees the current exercise/conversation; output rendered as text; structured replies use responseSchema and are parsed with try/catch
- Existing: No tools, text-only rendering, schema
- Missing: Monitoring of answer quality
- Remediation: Keep the model without tools; add a 'Report this answer' link (CNT-03)
- Depends on: -
- Accepted when: -
- Verified by: e2e AI tests with fake model (exist)

### SEC-08

**Learners are told AI answers can be wrong; data sent to the AI provider is minimal and disclosed** — AI / LLM · P1 · PARTIAL · severity Medium · does not block launch · complexity S

- Reference: OWASP LLM09 Misinformation; privacy
- Where: privacy.html; app/js/aiui.js
- Evidence: Privacy page discloses Gemini use and asks not to type personal details. It does not say that Google may use free-tier (unpaid) Gemini API prompts to improve products, with human review (Gemini API Additional Terms).
- Existing: Disclosure of AI use
- Missing: Disclosure of provider data use; 'AI can make mistakes' label near answers
- Remediation: Update privacy page after checking the current Gemini API terms; add a one-line caveat under AI answers
- Depends on: Legal review (PRV-01)
- Accepted when: Text present
- Verified by: e2e text assertion

### SEC-09

**Imported progress files cannot corrupt the app or pollute prototypes** — Application security · P3 · PASS · severity Low · does not block launch · complexity S

- Reference: OWASP Deserialization Cheat Sheet; Prototype Pollution Prevention Cheat Sheet
- Where: app/js/store.js:236-245, 84-128
- Evidence: JSON.parse only (no revivers/classes); shape check; '__proto__' keys from JSON.parse are own properties and spreads use define semantics; affects only the learner's own data
- Existing: Validation of app/v/lessons/srs
- Missing: Stricter schema
- Remediation: Optional: validate value types per field
- Depends on: -
- Accepted when: -
- Verified by: unit test with __proto__ payload (optional)

### SEC-10

**Server-side injection classes (SQL/NoSQL injection, SSRF, RCE, path traversal, XXE, deserialization, request smuggling, host header, template injection)** — Application security · P3 · NOT APPLICABLE · severity Info · does not block launch · complexity -

- Reference: OWASP Top 10 A03/A10; WSTG
- Where: tests/serve.mjs
- Evidence: There is no first-party server. The Firestore path is built with encodeURIComponent(uid) of the signed-in user and access is enforced by rules. tests/serve.mjs is a local test server bound to 127.0.0.1 with path normalisation.
- Existing: -
- Missing: -
- Remediation: Re-audit if a backend is added
- Depends on: -
- Accepted when: -
- Verified by: -

### SEC-11

**Dependencies are free of known vulnerabilities and updated** — Supply chain · P2 · PARTIAL · severity Low · does not block launch · complexity S

- Reference: NIST SSDF PW.4; OWASP Top 10 A06 Vulnerable Components
- Where: package.json; package-lock.json; app/vendor/motion.js
- Evidence: Shipped site has no npm dependencies (npm audit --omit=dev: 0). Dev tools (firebase-tools, firebase-admin) have advisories; Dependabot monthly (.github/dependabot.yml) proposes updates.
- Existing: Lockfile, dev-only deps
- Missing: Automated update PRs
- Remediation: Add .github/dependabot.yml for npm and github-actions
- Depends on: -
- Accepted when: Dependabot opens PRs
- Verified by: Repo insights

### SEC-12

**CI actions and tools are pinned** — Supply chain · P2 · PASS · severity Low · does not block launch · complexity S

- Reference: OpenSSF Scorecard (Pinned-Dependencies)
- Where: .github/workflows/test.yml:7-17
- Evidence: All actions pinned to commit SHAs (tag in comment); Playwright pinned to 1.63.0; workflow permissions contents: read.
- Existing: -
- Missing: SHA pins; least-privilege token
- Remediation: Pin actions to commit SHAs; pin playwright version; add 'permissions: contents: read'
- Depends on: -
- Accepted when: Scorecard check passes
- Verified by: CI

### SEC-13

**Security contact and vulnerability disclosure policy** — Governance · P2 · PARTIAL · severity Low · does not block launch · complexity S

- Reference: ISO/IEC 29147; RFC 9116
- Where: -
- Evidence: Batch 1: SECURITY.md added (private reporting, scope, response times). GitHub private vulnerability reporting must still be switched on in the repo settings.
- Existing: SECURITY.md
- Missing: Private vulnerability reporting enabled (owner)
- Remediation: Add SECURITY.md pointing to GitHub private vulnerability reporting (enable in repo settings)
- Depends on: Owner enables private vulnerability reporting
- Accepted when: SECURITY.md exists; private reporting on
- Verified by: Repo settings

### SEO-01

**Public pages are discoverable; private pages are never indexed** — SEO · P3 · PARTIAL · severity Low · does not block launch · complexity S

- Reference: Google Search Central
- Where: index.html:6-7
- Evidence: Title and description exist; hash routes mean only the home page is indexable; no robots.txt, sitemap, canonical or Open Graph tags. No private data is server-rendered, so nothing private can be indexed.
- Existing: Meta description
- Missing: OG tags, robots.txt, sitemap; description mentions only N5
- Remediation: Add og:title/description/image, canonical, robots.txt, sitemap.xml with index.html and privacy.html
- Depends on: -
- Accepted when: Rich preview renders
- Verified by: Card validator

### SYNC-01

**A device that has not read the cloud copy never pushes over it** — Data integrity · P0 · PASS · severity High · does not block launch · complexity S

- Reference: Data integrity; OWASP A04 Insecure Design
- Where: app/js/sync.js (pulled, pullMerge, flush)
- Evidence: Found and fixed 2026-12-13: when the first cloud read failed (offline, 5xx, or the 50k/day read quota exhausted — which hits every learner at once), the retry pushed the device's local copy without merging, overwriting newer progress from other devices. Now flush() pulls and merges first until that has succeeded once in the session.
- Existing: Pull-before-push guard; regression e2e
- Missing: -
- Remediation: -
- Depends on: -
- Accepted when: Cloud progress survives a device whose first read failed
- Verified by: e2e 'a device that couldn't read the cloud never overwrites newer cloud progress' (fails on the old code)

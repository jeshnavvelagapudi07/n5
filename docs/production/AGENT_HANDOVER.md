# Agent handover (Antigravity Pro, OpenAI Codex)

Start here. Do **not** re-audit the repository: the findings below are evidence-based and stored in the repo.

## Documents

**Start with [docs/PROJECT_GUIDE_0_TO_100.md](../PROJECT_GUIDE_0_TO_100.md)**: the whole project from 0 to 100, keys, and the step-by-step N3 plan with prompts.
Then [docs/PROJECT_HISTORY.md](../PROJECT_HISTORY.md): every owner prompt, the reply, and the commits made for it.
For the current N3 implementation, build commands and outstanding checks, see [the N3 plan](../n3-plan.md).


| File | Use |
|---|---|
| [CODEBASE_CONTEXT.md](CODEBASE_CONTEXT.md) | Stack, files, workflows, conventions, what must not break — read first |
| [IMPLEMENTATION_TASKS.md](IMPLEMENTATION_TASKS.md) | Every remaining task (T-xx code, O-xx owner, L-xx legal) with exact instructions |
| [SECURITY_AUDIT.md](SECURITY_AUDIT.md) | Vulnerabilities fixed and open, root causes, tests, Google sign-in design |
| [ARCHITECTURE_BLUEPRINT.md](ARCHITECTURE_BLUEPRINT.md) | Decisions (ADR-1…8), target architecture, failure scenarios |
| [SCALABILITY_PLAN.md](SCALABILITY_PLAN.md) | Measured rates, workload model 100→100k concurrent, cost, acceptance criteria |
| [MASTER_CHECKLIST.md](MASTER_CHECKLIST.md) | Generated from [docs/audit/register.json](../audit/register.json) — 76 checkpoints, scores, launch blockers |
| [PROGRESS.md](PROGRESS.md) | Running log — append to it |
| [docs/audit/README.md](../audit/README.md), [docs/audit/operations.md](../audit/operations.md) | Full audit report with diagrams and threat model; SLOs, runbooks, deploy/rollback |

## State (2026-12-13)

- **Audited:** whole repo (auth, sync, rules, AI, exams, content licences, CI, privacy, capacity). Console settings, deployed rules and live headers were not accessible → NOT VERIFIED/BLOCKED in the register.
- **Implemented and tested:** AUTH-08 shared-device clean-up; SYNC-01 no push before a successful pull (data loss fix); SCL-01 batched saves (free plan ceiling ~240 → ~1,650 daily learners, estimate); API-03 timeouts + jittered backoff; AUTH-02 generic login error; EX-02 practice-estimate disclaimer; SEC-01 sink guard; SECURITY.md; dead code removed. Last full run: unit 18/18, browser tests all passed (54), data checks pass.
- **Classification:** ready for a controlled beta, not public launch. Verified concurrent capacity: none (no load test).
- **Open launch blockers:** API-02 (T-03), AZ-01/AZ-02 (T-04), AUTH-13 (O-01), DB-02 (O-10), OPS-01/02 (T-08), OPS-05 (done as docs; needs owner review), PRV-01/02 (T-14 + L-04), IP-01 (L-01, P0), IP-02 (L-03), PRV-03 (L-02, P0), SCL-02 (load test).

## Critical decisions (do not reverse without the owner)

Static hosting + Firebase, no own backend (ADR-1); exams are client-scored self-assessment, no anti-cheat theatre (ADR-2); one document per learner (ADR-3); local-first sync with pull-before-push, batching, and (next) preconditions (ADR-4); clock-independent merge (ADR-5); free-only (ADR-8).

## Order

1. **T-03** (multi-device lost updates) together with **T-04** (rules tests + throttle; both change the save request — use `documents:commit`). Have Claude or a careful reviewer check the diff: this is the highest-risk change.
2. **T-05** safe delete + guest consent. 3. **T-08** CI/CD. 4. **T-06** CSP + fonts. 5. **T-14** privacy/terms drafts. 6. **T-09** App Check (after O-05). 7. **T-11**, **T-10**, **T-13**, **T-07**, **T-01**.

**Continue from:** T-03 (Phase 2 in [PHASES.md](PHASES.md); Claude now does one phase per owner prompt).

## Commands

```bash
npm ci
npm start                       # http://localhost:8000
npm run check:data              # content checks
npm test                        # unit + all browser tests (~10 min)
ONLY=accounts node tests/e2e.mjs   # one group of browser tests
node tools/measure_sync.mjs     # Firestore reads/writes per learner
python3 -I tools/audit_checklist.py   # regenerate MASTER_CHECKLIST.md after editing register.json
npm run build:css               # after CSS changes
```

## Updating the checklist

Edit the item in `docs/audit/register.json` (fields: status, evidence with file:line, existing, missing, verification; set `launch_blocking` false only when fixed and verified), run the checklist script, append to PROGRESS.md, commit with the repo's attribution lines, push to `main`. Never mark PASS without a test or measured evidence.

---

## Ready-to-use prompts

### Prompt 1 — Codex: data integrity and rules (T-03 + T-04)

> You are working in the repo `jeshnavvelagapudi07/n5` (static JS app + Firebase REST, no SDK). Read `docs/production/CODEBASE_CONTEXT.md`, then implement tasks **T-03** and **T-04** exactly as written in `docs/production/IMPLEMENTATION_TASKS.md`, using `docs/production/SECURITY_AUDIT.md` (API-02, AZ-01, AZ-02) and `docs/production/ARCHITECTURE_BLUEPRINT.md` (ADR-3…5) as constraints. Switch saves in `app/js/cloud.js` to `documents:commit` with an `updateTime`/`exists` precondition and a server-time `at` transform; on `FAILED_PRECONDITION` pull, merge and retry (≤ 3). Keep the existing guarantees in `app/js/sync.js`: no push before a successful pull, batching (≤ 1 write/60 s, milestones fast), backoff with jitter. Update `firestore.rules` (keys progress/updated/at, `at == request.time`, ≥ 10 s between updates, legacy docs without `at`), add `tests/rules.test.mjs` with `@firebase/rules-unit-testing` + the emulator (`npm run test:rules`, Java in CI), update the fake Firestore in `tests/e2e.mjs` to enforce preconditions and accept the commit request, and add the e2e "two devices at once keep both devices' progress". Do not weaken any test. Run `npm run check:data && npm test && npm run test:rules`. Update `docs/audit/register.json` (API-02, AZ-01, AZ-02, CLK-01), run `python3 -I tools/audit_checklist.py`, append to `docs/production/PROGRESS.md`, commit and push to main. Note that rules must be deployed by the owner (O-07).

### Prompt 2 — Codex: account safety and CI/CD (T-05, T-08, T-07, T-01)

> Repo `jeshnavvelagapudi07/n5`. Read `docs/production/CODEBASE_CONTEXT.md` and implement **T-05**, **T-08**, **T-07**, **T-01** from `docs/production/IMPLEMENTATION_TASKS.md`, in that order, one commit each. Respect "Must not break" lists, keep everything free, never use innerHTML, keep the existing e2e tests passing (`npm test`), add the tests each task lists, update `docs/audit/register.json` + regenerate the checklist + append `docs/production/PROGRESS.md`, push to main. For T-08 do not switch the Pages source yourself; leave a note for the owner (O-06).

### Prompt 3 — Antigravity: browser security, privacy pages, exams UX (T-06, T-14, T-11)

> Repo `jeshnavvelagapudi07/n5`, a static Japanese-learning web app. Read `docs/production/CODEBASE_CONTEXT.md` first (design system in `app/css/ds/`, `h()` helper, no innerHTML, plain English UI). Implement **T-06** (move inline script, self-host fonts, meta CSP, referrer policy, CSP-violation check in e2e), then **T-14** (privacy.html rewrite + terms.html drafts marked "pending legal review"; use docs/audit/README.md §2.5 data inventory), then **T-11** (mock exam resume after refresh, audio failure notice with retry, report-a-problem link) from `docs/production/IMPLEMENTATION_TASKS.md`. Verify in the browser on desktop and phone widths, light and dark themes, and with the service worker (offline). Run `npm run build:css` after CSS edits and `npm test` before each commit. Update the register, regenerate the checklist, append PROGRESS.md, push to main.

### Prompt 4 — Antigravity: account features, accessibility, performance, SEO (T-10, T-13)

> Repo `jeshnavvelagapudi07/n5`. Read `docs/production/CODEBASE_CONTEXT.md`, then implement **T-10** and **T-13** from `docs/production/IMPLEMENTATION_TASKS.md`. Fix every serious/critical axe-core finding you introduce a check for; keep offline mode working when views become lazy (all view files stay in `sw.js` SHELL; bump VERSION). Tests, register, checklist, PROGRESS.md and push as in the other tasks.

### Prompt 5 — App Check (T-09), after the owner finishes O-05

> Repo `jeshnavvelagapudi07/n5`. Implement **T-09** from `docs/production/IMPLEMENTATION_TASKS.md` with the reCAPTCHA v3 site key the owner provides. Do not enforce App Check; tell the owner when telemetry in the Firebase console shows verified requests, then they enforce it and update `docs/ai.md`.

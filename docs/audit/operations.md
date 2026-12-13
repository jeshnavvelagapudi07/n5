# Operations: service levels, incidents, recovery, deploys

Part of the [production readiness audit](README.md). Checkpoints: OPS-01…05, DB-02, PRV-06.
This is the plan for a one-person, free-tier service. Items marked *(to do)* do not exist yet.

## Service level objectives (initial)

| What | SLI (how it's measured) | Objective | Notes |
|---|---|---|---|
| Site reachable | Daily scheduled check loads `index.html` and one data file *(to do, OPS-01)* | 99.9 % of checks per month | Provided by GitHub Pages; we can only measure it |
| Learning works offline/with backend down | e2e "offline" test in CI | Always | Already true: all learning is client-side |
| Progress saved to the cloud | Share of saves that succeed (learner sees the sync dot) | 99 % of days with no quota exhaustion | Depends on SCL-01 and the Spark quota |
| No cross-user data access | Rules tests (AZ-01) + logout isolation test (AUTH-08) | Zero known incidents | |
| AI answers | Best effort | none | Optional feature; failure must never block learning |

Error budget: with 99.9 % monthly reachability, about 43 minutes a month. When the cloud-save objective is missed two days in a month, stop feature work and fix capacity first.

## Severity levels

| Level | Example | Response |
|---|---|---|
| SEV1 | Learners can read others' progress; leaked credential; site defaced or down for everyone | Act at once; consider taking the site offline (revert / disable Pages) |
| SEV2 | Cloud saves failing for everyone (quota); login broken; a deploy broke a main flow | Same day |
| SEV3 | One feature broken (AI, a lesson page, audio clip) | Within a week |
| SEV4 | Cosmetic | Backlog |

Owner: the repository owner (only maintainer). Escalation contacts: Firebase support (console), GitHub support. Status communication *(to do)*: a pinned GitHub issue or a notice line on the home page.

## Runbooks

### Cloud saves failing (quota exhausted, SEV2)
1. Firebase console → Usage: confirm writes reached 20,000 for the day.
2. Learners lose nothing: progress stays on their device and is sent after the reset (midnight Pacific).
3. If it happens repeatedly: ship SCL-01 (fewer writes), look for an abusive account (AZ-02), and decide on Blaze.

### Leaked or abused key / account compromise (SEV1)
1. Firebase web API key: it is public by design; if it is abused, tighten its restrictions (SEC-05) or create a new key, update `app/js/config.js`, deploy, then delete the old key.
2. Owner Google or GitHub account: change password, revoke sessions, check 2-step verification (AUTH-13), check Firebase IAM members and GitHub collaborators/deploy keys.
3. A learner reports account takeover: a password reset revokes all their sessions; if needed disable the user in Firebase Authentication.

### Bad deploy (SEV2)
1. `git revert <commit>` then `git push` to main; GitHub Pages republishes in a minute or two.
2. Learners with the service worker get the fixed files on their next load (network first).
3. Until OPS-02 is done, deploys are not gated by tests: run `npm test` before pushing.

### Data loss in Firestore (SEV1/2)
1. There is no server-side backup on the free plan (DB-02). Each learner's devices keep a local copy that is uploaded again at their next visit; learners can also import an exported file.
2. With Blaze: restore the daily backup into a new database, then copy back the affected documents.

### Security report received
Acknowledge within 3 days, fix by severity above, credit the reporter if they agree. See [SECURITY.md](../../SECURITY.md).

## Recovery objectives

| | Today (free plan) | With Blaze backups |
|---|---|---|
| RPO (data that may be lost) | Since a learner's last visit on another device; nothing for the device itself | 24 h (daily backup), minutes with PITR |
| RTO (time to restore service) | Site: minutes (revert). Data: not restorable server-side | Hours |

A backup counts only after a restore drill has succeeded.

## Deploy and rollback

- Deploy: push to `main`. GitHub Pages publishes the repository root. CI (`.github/workflows/test.yml`) runs data checks, CSS check, unit and browser tests on the same push, but does not gate the deploy (OPS-02).
- Before pushing: `npm run check:data && npm test`. Bump `VERSION` in `sw.js` when the shell file list changes.
- Firestore rules are deployed by hand: paste `firestore.rules` into the console (OPS-04). Keep the repo copy the source of truth.
- Rollback: `git revert` and push. No database migrations exist: the progress format is versioned (`v` in `app/js/store.js`) and old data is migrated on load.

## Maintenance schedule

| When | What |
|---|---|
| Every push | CI green |
| Weekly | Firebase Usage (writes, reads, auth), GitHub issues |
| Monthly | `npm audit`, Dependabot PRs, GitHub Pages traffic |
| Quarterly | Review register.json statuses; restore drill (once backups exist); check Firebase/Gemini/GitHub limits and prices again |
| Yearly | Privacy policy and licences (CONTENT register in README) |

## Retention *(proposal, needs legal review)*

- Progress: kept while the account exists; deleted at once on account deletion.
- Inactive accounts: email notice after 3 years without login, deletion 30 days later *(to do: needs a scheduled job, which needs a backend)*.
- No server logs are kept by this project; Google keeps its own service logs under its terms.

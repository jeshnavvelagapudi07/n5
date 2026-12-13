# Architecture blueprint

Current-state diagrams (architecture, data flow, trust boundaries, journey, ER): [docs/audit/README.md §3](../audit/README.md#3-diagrams).

## 1. Current architecture (summary)

Static SPA on a CDN + Firebase used directly from the browser over REST. The browser is untrusted; the only server-enforced controls are Firebase Authentication and `firestore.rules`. All learning, exams, scoring and SRS scheduling run on the device; the cloud stores one progress document per learner. Local-first: learning never waits for the network.

## 2. Decisions (ADR style)

| # | Decision | Why | Revisit when |
|---|---|---|---|
| ADR-1 | **Keep the static + Firebase architecture; no own backend** | Free, no servers to patch or scale, small attack surface; nothing today needs server logic | Results gain outside value (certificates, leaderboards, payments), or per-user AI quotas are required |
| ADR-2 | **Exams stay client-scored self-assessment** (EX-01) | Answer keys must reach the device for instant feedback and offline use; cheating only harms the cheater; "anti-cheat" in the browser would be theatre | Same as ADR-1 — then move question delivery and scoring to a Cloud Function and keep keys server-side |
| ADR-3 | **One Firestore document per learner** | O(1) key lookups at any user count; no queries, indexes or joins; well under 1 MiB (213 KB for a fully finished learner) | Document > 500 KB on average → split per level (`users/{uid}/levels/{n5|n4}`) |
| ADR-4 | **Local-first sync: pull+merge before push, batched writes, optimistic concurrency** | Correctness across devices and offline; quota economy | — |
| ADR-5 | **Merge is a CRDT-like union** (steps united, best scores, SRS item with more reviews, max counters) | Order-independent, idempotent (`merge(m, m) = m`, unit-tested), so retries and concurrent devices converge | Adding data where "max/union" is wrong (e.g. undo, deletions) → needs tombstones |
| ADR-6 | **AI is optional and degrades** | Free tiers run out; learning must never depend on AI | — |
| ADR-7 | **No Redis/queues/microservices/Kubernetes** | No server workload exists to cache, queue or scale; adding them adds cost and risk | A backend is introduced (ADR-1) |
| ADR-8 | **Free-only operation** is an owner rule; capacity above ~1,650 daily learners, backups (DB-02) and server-side AI quotas require the Blaze plan | Owner constraint | Owner decides (see SCALABILITY_PLAN §5) |

## 3. Recommended production architecture (when the owner allows billing)

```mermaid
flowchart LR
  B["Browser SPA + service worker"] -->|static| CF["Cloudflare Pages (free): _headers with CSP, HSTS, frame-ancestors"]
  B -->|ID token + App Check token| FS["Firestore (Blaze): users/{uid}, rules with throttle, PITR + daily backups"]
  B -->|Auth REST| AU["Firebase Auth: enumeration protection, password policy, email verification"]
  B -->|App Check| FN["Cloud Function 'ai' (only if per-user AI quotas are needed): verifies ID + App Check tokens, per-uid daily counter in Firestore, calls Gemini"]
  MON["GitHub Actions: tests gate deploy, uptime cron, Dependabot"] --> CF
  BUD["Budget alerts $1/$10/$50"] -.-> FS
```

Free-plan version (now): the same minus Blaze features — GitHub Pages or Cloudflare Pages, rules throttle, App Check, no backups, AI on the free tier with client caps.

### Authentication architecture
Firebase Auth email/password via REST; ID token 1 h, refresh token in localStorage (same exposure class as the Firebase SDK's IndexedDB; mitigated by no HTML sinks + CSP). Server-side settings: enumeration protection, password policy (min 8), email verification. Optional Google sign-in per SECURITY_AUDIT.md (Firebase provider, no auto-linking by email). Admin = console owners with 2-step verification; no in-app admin.

### Authorization architecture
Deny by default; `users/{uid}` readable/writable only when `request.auth.uid == uid`; field whitelist; size cap; server-time write throttle (T-04). App Check enforced for Firestore and AI Logic once the client sends tokens (T-09).

### Data architecture
Document fields: `progress` (JSON string, versioned by `v`, migrated on load), `updated` (client ms, informational), `at` (server timestamp, throttle). Concurrency by `updateTime` preconditions. Deletion: re-auth → doc → auth user. Backups: daily Firestore backups + PITR on Blaze; on the free plan, device copies + learner export are the only recovery.

### Caching / load balancing / background work
CDN caching for immutable static files; browser + service worker for offline; nothing private in shared caches. Load balancing is the CDN's and Google's. Background work: none server-side; on the client, sync retries with jittered backoff. Scheduled jobs (uptime check, future inactive-account cleanup) run as GitHub Actions or, with Blaze, Cloud Scheduler.

## 4. Failure scenarios and recovery

| Failure | Effect today | Recovery |
|---|---|---|
| Firestore write quota exhausted | Saves fail; learning continues locally; red sync dot | Retries with backoff; succeeds after the daily reset. Prevent with SCL-01 (done) + throttle |
| Firestore read quota exhausted / outage at load | Fixed SYNC-01: device does not push until it has merged | Retries; no overwrite |
| Two devices open | Lost updates (API-02) | T-03 |
| Auth outage | Logged-in learners continue (token refresh fails → stays logged in until refresh error code); new logins fail | Wait; status message |
| AI quota/outage | Friendly message; own-key option | None needed |
| GitHub Pages outage | Learners with the service worker can use cached pages offline | Move host if prolonged |
| Bad deploy | Broken site for everyone (deploy not gated, OPS-02) | `git revert` + push; T-08 adds a test gate |
| Owner account compromise | Full control of site/data | 2SV (AUTH-13); runbook in docs/audit/operations.md |
| Clock skew on a device | Settings from the skewed device win (CLK-01) | Prefer server `updateTime` (with T-03) |
| Malformed URL hash | Blank page (ROB-01) | T-07 |

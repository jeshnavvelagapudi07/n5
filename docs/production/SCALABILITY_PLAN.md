# Scalability plan: capacity, workload model and cost

Part of the [production readiness audit](../audit/README.md). Checkpoints: SCL-01…04, DB-01, INF-01.

**No load test has been run** (SCL-02). Every number below is either *measured* (marked **M**, with the command that produced it) or *estimated* from stated assumptions (marked **E**). Nothing here proves that the site supports a given number of users.

## 1. What actually serves a learner

| Path | Served by | Our limit |
|---|---|---|
| HTML, JS, CSS, JSON content, audio, pictures | GitHub Pages (CDN) | 100 GB/month soft bandwidth, 1 GB site |
| Sign-up, log-in, token refresh, password reset | Firebase Authentication (Spark) | per-IP sign-up limit; ~150 reset emails/day |
| Progress save/load | Cloud Firestore (Spark), one document per learner | **20,000 writes / 50,000 reads per day**, 1 GiB stored, 10 GiB egress/month |
| AI explanations, Talk | Gemini via Firebase AI Logic (free tier) or the learner's own key | project-wide free-tier requests/minute and /day (Google publishes them per model; not verified here) |

Learning, reviews, tests and mocks run entirely in the browser and keep working when every cloud service is down; only cloud saving and AI stop.

## 2. Measured behaviour (M)

`node tools/measure_sync.mjs` drives the real app with a fake Firebase and counts requests (run on 2026-12-13, commit after fdc9618):

| Activity | Reads | Writes |
|---|---|---|
| Opening the app while logged in | 1 | 1 (even when nothing changed) |
| 12-question practice quiz | 0 | 1 (when the step is recorded) |
| 12 reviews at 3 s per answer | 0 | **12** (one per answer: the 2.5 s debounce expires between answers) |
| 12 reviews at 0.8 s per answer | 0 | 1 |

Each write uploads the learner's whole progress document. Document size (M, synthetic learner who finished all 2,765 items, 30 tests × 10 attempts, a year of activity): **213,552 bytes**, under the 900,000-character rule cap and Firestore's 1 MiB limit.

Cold load on localhost without throttling (M, `weigh` script in the audit notes): 57 requests, ~660–680 KB uncompressed from our origin + ~790–890 KB of Google Fonts; LCP 268–540 ms; CLS ≤ 0.089; 0 console errors. One N5 mock's listening audio is 3.9 MB (M, `du`).

## 3. Assumptions for the model (E)

- A learner studies **20 minutes a day**: 40 % reviews (one answer per 6 s), 40 % lessons/practice (a step finished every ~3 min), 20 % tests and mocks (writes only at the end).
- Peak concurrency: most study happens in ~6 evening hours, so **peak concurrent learners ≈ DAU ÷ 18**. 10,000 concurrent learners therefore means roughly **180,000 daily learners**.
- 5 % of active learners ask the AI once every 2 minutes.
- Average progress document mid-course: 100 KB.

Writes per concurrent learner per minute, today: reviews 0.4 × 10 + lessons 0.4 × ⅓ + session start 1/20 ≈ **4.2 writes/min (0.07/s)**.
After the SCL-01 fix (at most one save per 60 s while active, save on step/test end, no write on unchanged load): 0.4 × 1 + 0.4 × ⅓ ≈ **0.55 writes/min (0.009/s)**.

Per daily learner: today ≈ **84 writes/day**; after the fix ≈ **12 writes/day**. Reads ≈ 2/day (two sessions).

## 4. Scenarios (E)

| Concurrent learners | ≈ DAU | Firestore writes/s today | after fix | reads/s | CDN requests/s | AI requests/min | Upload to Firestore today |
|---|---|---|---|---|---|---|---|
| 100 | 1,800 | 7 | 0.9 | 0.08 | 7 | 2.5 | 0.7 MB/s |
| 500 | 9,000 | 35 | 4.6 | 0.4 | 35 | 12.5 | 3.5 MB/s |
| 1,000 | 18,000 | 70 | 9 | 0.8 | 70 | 25 | 7 MB/s |
| 5,000 | 90,000 | 350 | 46 | 4 | 350 | 125 | 35 MB/s |
| **10,000** | 180,000 | **700** | **92** | 8 | 700 | 250 | 70 MB/s |
| 25,000 | 450,000 | 1,750 | 230 | 21 | 1,750 | 625 | 175 MB/s |
| 100,000 (future) | 1,800,000 | 7,000 | 920 | 83 | 7,000 | 2,500 | 700 MB/s |

What breaks first:

1. **Firestore free daily writes.** 20,000 writes/day ÷ 84 ≈ **240 daily learners today**; ÷ 12 ≈ **1,650 after the fix**. At 10,000 concurrent learners today's code would use the whole day's free quota in under 30 seconds. When the quota is gone, saves fail with an error (learners keep learning locally; the sync dot turns red; it retries every 30 s).
2. **Gemini free tier.** The project-wide free requests/minute are in the tens for most models (check the current table in Google AI Studio). AI help will be saturated from a few hundred concurrent learners; the app shows "today's limit" and suggests the learner's own key.
3. **GitHub Pages bandwidth.** With ~0.5 MB per learner-day (gzip, service-worker revalidation) plus mocks, the 100 GB/month soft limit is reached at about **3,000–5,000 DAU**.
4. Firestore throughput itself is not the limit at these sizes: each learner writes their own document (well under one write per second per document), and the database scales far beyond 1,000 writes/s on the paid plan with gradual ramp-up ("500/50/5" rule).

**Maximum verified concurrent capacity: none verified.** Theoretical, free plan, after the SCL-01 fix: about 1,650 DAU ≈ 90 concurrent learners for cloud saving; learning itself is limited only by the CDN.

## 5. Cost (E, USD per month)

Prices: Firestore Standard in us-central1 as shown on Google's pricing page when checked (2026-12-13): $0.03 per 100k reads, $0.09 per 100k writes, after the daily free quota; regional prices differ (the database region is not recorded, DB-03). Storage and network egress prices are taken as roughly $0.15–0.18/GiB-month and ~$0.12/GB and must be checked. AI is kept on free tiers with hard limits, so it costs $0. GitHub Pages and Cloudflare Pages static hosting: $0.

| | 100 DAU | 1,000 DAU | 10,000 DAU | 100,000 DAU | 10,000 concurrent (~180k DAU) |
|---|---|---|---|---|---|
| Static hosting | $0 (Pages) | $0 | $0 (Pages limit near; Cloudflare Pages $0) | $0 (Cloudflare Pages) | $0 (Cloudflare Pages) |
| Firestore writes, today's code | $0 | ~$2 (over free quota → Blaze needed) | ~$22 | ~$226 | ~$408 |
| Firestore writes, after SCL-01 | $0 | $0 | ~$3 | ~$32 | ~$58 |
| Firestore reads + storage | $0 | $0 | ~$1 | ~$3 | ~$5 |
| Firestore egress (2 doc reads/day × 100 KB) | $0 | $0 (6 GB < 10 GiB free) | ~$6 (60 GB) | ~$70 | ~$130 |
| Auth (email/password) | $0 | $0 | $0 | $0 (check Identity Platform tiers if upgraded) | $0 |
| Email (reset) | $0 | $0 | Spark 150/day may run out → Blaze | Blaze | Blaze |
| AI | $0 (free tier, rationed) | $0 | $0 | $0 | $0 |
| Backups (DB-02) | n/a on Spark | n/a | ~$1 | ~$5 | ~$8 |
| Domain (optional) | ~$1 | ~$1 | ~$1 | ~$1 | ~$1 |
| **Total after SCL-01** | **$0** | **$0** | **≈ $12** | **≈ $110** | **≈ $200** |

Everything above ~1,650 DAU needs the Blaze plan (a billing account). That conflicts with the owner's "fully free" rule, so it is an owner decision (BLOCKED), not something this audit changes. With Blaze: set a budget with alerts at $1, $10, $50, and cap AI by keeping it on the free tier.

Biggest cost drivers, in order: whole-document writes on every review answer (fixed by SCL-01), whole-document reads on every session start (could be cut by reading only when the cloud copy changed), audio bandwidth (already compressed to 64 kbps mono).

Upgrade thresholds: fix SCL-01 now; move static hosting at ~60 GB/month; decide on Blaze before ~1,500 DAU; consider splitting the progress document (e.g. one document per level) only if documents approach 500 KB.

## 6. Load testing plan (not executed)

Authorised targets only: never the production Firebase project, GitHub Pages or Google APIs.

1. Firebase Emulator Suite (Firestore + Auth) in CI.
2. k6 script: N virtual learners, each signs in against the emulator and saves a 100 KB document at the measured rate (baseline, ramp to 2× expected peak, spike, 1-hour soak), with think times from §3.
3. Record p50/p95/p99 latency, error rate, emulator CPU/memory. Note: the emulator is not a performance replica of production; it validates the client's retry/backoff and rules, not Google's capacity.
4. Production evidence then comes from a staged beta while watching the Firebase usage dashboard.

## 7. Exam submission spikes

A mock exam has no server-side submission: answers are scored in the browser (EX-01) and the result is one milestone save (`store.recordTest` → `save(true)` → one Firestore write 2.5 s later). If 10,000 learners finish a timed mock at the same minute (e.g. a class or a "mock day" event), that is a spike of ~10,000 writes spread over a few seconds, each to a different document. Firestore handles this only on the paid plan and after gradual ramp-up (start of traffic at ≤ 500 writes/s, +50 % every 5 min); on the free plan it is half the day's quota at once.

Mitigations, in order: (1) the result is already safe on the device — a failed write is retried with backoff (Batch 2) and never blocks the score report; (2) add 0–30 s random jitter to milestone saves that follow `recordTest` when the device has many peers (not needed below ~1,000 simultaneous finishers); (3) for organised events, pre-warm by ramping traffic, or stagger start times.

## 8. Horizontal scaling, caching, CDN

- **No servers to scale.** Static files come from a CDN (GitHub Pages / Fastly; Cloudflare Pages when headers or bandwidth matter). Firestore and Auth scale on Google's side; there are no database connections or pools to size (REST over HTTPS, one request per save).
- **Caching:** content is immutable per deploy and cached by the browser + service worker (`sw.js`, network-first). Progress is private and never cached by the CDN (it is fetched cross-origin from Firestore with a Bearer token). A shared cache such as Redis is **not needed**: there is no server-side computation to cache.
- **Media:** listening audio is static 64 kbps mono MP3 (3.9 MB per N5 mock), preloaded per section; served by the CDN with range requests. Consider Opus (~40 % smaller) only if bandwidth becomes a cost.
- **AI:** cannot scale on the free tier; it degrades to a clear message. Scaling AI needs a paid tier with per-user quotas enforced server-side (a Cloud Function behind App Check), which the current free-only rule excludes.

## 9. Acceptance criteria for "supports N concurrent learners"

A capacity claim is accepted only with all of: (1) a load test at 1.5 × N on the emulator for the rules/write path with p95 save latency < 1 s and error rate < 0.1 %; (2) a staged beta at ≥ N/10 real learners with zero quota exhaustion for 7 days; (3) Firestore daily writes ≤ 70 % of the plan's quota at that size; (4) static bandwidth ≤ 70 % of the host's limit. **Verified capacity today: none.** Theoretical (free plan, after Batch 2): ~1,650 daily learners ≈ 90 concurrent.

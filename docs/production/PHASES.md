# Phases: the remaining work, one phase per prompt

All remaining work, in the order it gets done. Claude does **one phase each time the owner sends a prompt**, along with whatever else that prompt asks for. Each phase ends with tests run, `PROGRESS.md` updated, and a commit pushed to main.

The task ids (T-, O-, L-) are in [IMPLEMENTATION_TASKS.md](IMPLEMENTATION_TASKS.md). Owner steps (O-) need the Firebase or Google consoles or GitHub secrets. Claude can't do those, so each phase lists them.

Rule for every phase: everything stays **free**, with no billing, no second project, and no extra keys to get around quotas.

| # | Phase | Status |
|---|---|---|
| 1 | Study goal: level, lessons studied before, pace per day and per week, AI study plan | **Done** (this commit) |
| 2 | Data integrity: two devices at once (T-03) and Firestore rules tests with a write throttle (T-04) | **Done** (owner: deploy rules, O-07) |
| 3 | Accounts: Continue with Google, a branded password-reset page, email verification, name and email change, safe delete, guest consent (T-12, T-10, T-05) | **Done** (owner: docs/accounts.md "Extra setup") |
| 4 | Streaks and reminders: streak freeze (**done early**), push notifications for the installed app, email for laptop-only learners | **Done** (owner: docs/reminders.md). Not yet: milestone messages, weekly summary email |
| 5 | Security hardening: CSP, self-hosted fonts, App Check (T-06, T-09) | CSP, fonts, referrer policy, T-07 robustness **done**; App Check waits for the owner (O-05: reCAPTCHA key + app registration) |
| 6 | CI/CD and monitoring: deploy checks, uptime, error reports (T-08) | Pinned actions, permissions, Dependabot, ESLint in CI, daily uptime check **done**; gated deploy waits for the owner (O-06: Pages → GitHub Actions) |
| 7 | Exams UX, accessibility, performance, SEO, robustness (T-11, T-13, T-07, T-01) | **Done**: exam resume, audio warning, report link, axe scan, SEO, T-07, T-01 (Phase 2). Not done: lazy-loaded views (FE-02) |
| 8 | Privacy policy, terms and legal (T-14, L-01…L-04); see also [../legal/PATENT_AND_IP.md](../legal/PATENT_AND_IP.md) | Drafts **done** (privacy.html, terms.html); legal review and L-01…L-04 are the owner's ([../OWNER_TODO.md](../OWNER_TODO.md)) |
| + | Own reading and recorded listening for N4 mocks 2–5 (mocks 2–5 exist; they borrow checkpoint sets for now) | |

---

## Phase 1: study goal (done)

- On Home, the learner first picks the level they are taking (JLPT N5 or N4), then the exam date: the next two JLPT Sundays, or another date.
- **Studied before:** a learner can say "I already studied up to lesson n" on Home or in Settings.
  - Those lessons count as done and show "Studied before" on the line and on the Progress page.
  - Their tests stay open.
  - The plan and the "next lesson" skip them.
  - N4 covers lessons 1–50, because the N4 exam builds on N5.
- **Pace** is given by the day and by the week, for example:
  - "about 2 lessons a day (10 a week)";
  - "1 lesson every 4 days (2 a week)".
- **AI study plan:**
  - The AI gets the real data: today, exam date, study weeks, lessons done, the lessons left with their themes, reviews due, activity, streak, and test and mock scores.
  - It returns a week-by-week plan, a summary, mock-exam advice and tips.
  - `app/js/studyplan.js` checks the answer. It is used only if every lesson left appears exactly once, in course order, within the weeks available. Otherwise the plan falls back to an even pace.
  - The plan is **made once** for a goal (level + date + lessons studied before) and stored in the progress, so it syncs.
  - It is reused until the goal changes or the learner presses **Make a new plan**.
  - Without the AI, an even-pace plan is shown.
- **Tests:**
  - unit: "study plan: …";
  - e2e: "exam goal: pick a JLPT date …" (updated);
  - e2e: "exam goal: N4 with 12 lessons studied before; the AI plans once …".

## Phase 2: data integrity (T-03 + T-04)

This is the highest-risk change left.

1. Switch saves to `documents:commit` with an `updateTime` precondition. On a conflict: pull, merge and retry.
2. Rules: allow only the expected keys and `at == request.time`, and require at least 10 s between writes.
3. Rules tests on the emulator.
4. e2e test: "two devices at once keep both devices' progress".

**Owner:** deploy the rules (O-07).

## Phase 3: accounts

### Already works: forgot password by email
- "Forgot password?" on the login page calls Firebase `sendOobCode` (`PASSWORD_RESET`).
- Firebase emails a link, and the learner sets a new password on Firebase's page.
- On the free plan Firebase allows about 150 reset emails a day.

### To build
1. **Continue with Google** (the button style Duolingo uses):
   - Google Identity Services gives an ID token, and the site sends it to `accounts:signInWithIdp`. No SDK is needed.
   - An existing email+password account with the same email is **not** merged automatically. The learner is asked to log in with their password first and then link Google, which avoids account takeover.
   - **Owner:** enable the Google provider in Firebase Auth, add the site to authorised domains, and create the OAuth consent screen (free) (O-02).
2. **Branded password-reset page:**
   - set Firebase's email action URL to `#/reset` on our site;
   - the page reads `oobCode`, checks it with `accounts:resetPassword`, and sets the new password with the same rules as sign-up;
   - **Owner:** edit the email template's action URL (O-03).
3. **Sign-up extras:**
   - show and hide password, a strength hint, and "confirm email" (a verification email with a banner until it is verified);
   - change name, email and password; sign out of other devices (T-10).
4. **Safe delete and guest consent** (T-05).

## Phase 4: streaks and reminders

**What we send** (researched; modelled on what Duolingo is reported to do, in our own words):
- **Daily reminder** at the learner's chosen time, only if they haven't studied today. For example: "5 reviews are waiting. Two minutes keeps your 12-day streak."
- **Streak at risk**, late evening, only for streaks of 3 or more days: "Your 12-day streak ends at midnight."
- **Streak saved or lost:** a streak freeze, earned every 7 days with up to 2 kept, protects one missed day.
  - The next visit shows "Your freeze saved your streak" or offers to start again.
- **Milestones:** 7, 30, 100 and 365 days; a passed lesson or checkpoint.
- **Exam countdown,** from Phase 1's goal: "30 days to your JLPT N5: this week, lessons 18–19", and the day before, "Good luck tomorrow".
- **Weekly summary email** (opt-in): lessons done, words learned, reviews, streak, and next week's plan lessons.
- **Win-back** after 3, 7 and 14 days away, then stop. Never more than one email a day or two pushes a day.

**How, for free:**
- **Phone or installed app:** web push through Firebase Cloud Messaging.
  - Android works in the browser or the installed app.
  - iPhone works only after "Add to Home Screen", on iOS 16.4 or later.
  - The service worker shows the notification. The learner turns it on in Settings, and the browser asks permission.
  - The FCM token is stored in the learner's document.
- **Laptop only:** email reminders.
  - Free transactional email: Brevo's free plan is reported at about 300 emails a day, and Resend's at 100 a day and 3,000 a month (figures from third-party summaries; check before choosing).
  - Every email has a one-click unsubscribe link and a settings link.
- **The sender:**
  - Cloud Functions and Cloud Scheduler need the paid Blaze plan, so we don't use them.
  - Instead, a **GitHub Actions scheduled workflow** runs every hour. It is free for public repos.
  - It reads the learners who opted in from Firestore using a service account, decides who is due a reminder in their own time zone, sends FCM HTTP v1 messages and emails, and records what it sent so nothing is sent twice.
- **Owner:**
  - create the FCM web push key (VAPID) and a service account, and add them to GitHub Actions secrets;
  - sign up for the email provider and verify the sending domain or address (O-11, O-12, to be added).
- **Consent:** off by default. Explicit opt-in per channel, quiet hours, time zone, and an easy stop.
  - This needs the privacy policy wording in Phase 8 before launch.

## Phases 5–8

These follow [IMPLEMENTATION_TASKS.md](IMPLEMENTATION_TASKS.md) as written: T-06/T-09, T-08, T-11/T-13/T-07/T-01, and T-14 with L-01…L-04. Legal L-01 (MinnaNoDS licence) and L-02 (age and parental consent) are P0, so the owner should start on them now.

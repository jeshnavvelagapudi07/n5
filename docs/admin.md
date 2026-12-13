# Admin dashboard

`#/admin` shows the site owner totals about the learners: accounts and sign-ups, active learners per day,
how far learners get through the 50 lessons, streaks, goals, checkpoint and mock exam results, the review
items answered wrong most often, reminders, and the size of saved progress. Totals only: no names, emails or uids.

## How it works
- `.github/workflows/admin-stats.yml` runs `tools/admin-stats.mjs` every 6 hours (and on "Run workflow").
- The job reads every account (Firebase Auth) and progress document with the service account, and writes
  the totals to `admin/stats` (`tools/admin-stats-logic.mjs`, unit-tested).
- It also marks the admin: the account whose email is the `ADMIN_EMAIL` secret, once that email is confirmed,
  gets `admins/{uid}`. The address stays out of the public code.
- `firestore.rules`: only a marked admin with a confirmed email can read `admin/stats`; nobody can write it or
  make themselves admin from the browser.
- Cost: one Firestore read per learner per run (4 a day) — free up to roughly 10,000 learners.

## Set up (owner, once — about 5 minutes)
1. Firebase → Firestore → **Rules**: paste the whole of `firestore.rules` and **Publish** (it adds the admin rules).
2. GitHub → repo → Settings → Secrets and variables → Actions → **New repository secret**:
   name `ADMIN_EMAIL`, value: the email of the account you log in with.
3. Make sure that account exists on the site and its email is confirmed (Google sign-in counts as confirmed).
4. GitHub → Actions → **admin stats** → **Run workflow**. The log should say `admin: set`.
5. Open `https://jeshnavvelagapudi07.github.io/n5/#/admin` while logged in with that account.

The page has no link in the menu; bookmark it.

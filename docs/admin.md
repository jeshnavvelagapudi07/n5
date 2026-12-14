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

## Admin mode
The admin account sees only the admin pages: log in on the normal login page and you land on `#/admin`
(Dashboard, Content, Preview site). Any other link sends you back there, also after a reload: the browser
remembers that the account is the admin (`n5-admin` in localStorage, per account) and checks
`admins/{uid}` again in the background on every visit. **Preview site** shows the learner pages in that tab
only, with a "Back to admin" bar. Logging out forgets it.

## Content editor (`#/admin/content`)
Fix or add anything learners see: words, grammar, kanji, lesson tests, sentence questions, reading and
listening, the lesson list. **Find text anywhere** searches every file; open a match, edit the fields, then
**Review and publish**. Each publish is one commit on `main` (the site updates in 1–2 minutes; the test
workflow checks the data afterwards and GitHub emails you if something is wrong).
- Only the edited lines change in the file (`app/js/jsonfmt.js`), so the history stays readable.
- Ids (and kanji characters) of existing items can't be changed: learners' reviews use them.
- Broken items can't be published: duplicate choices or ids, a right answer that isn't a choice, a word-order
  question whose order doesn't match its pieces, a sentence question without exactly one （　）.
- Sentence questions are built from `tools/sentences/*.txt`; the editor changes the line there too.
- Listening: the recorded audio isn't remade. If you change what is said, run `tools/make-audio-aivis.py`.
- Not editable here (made by tools): `data/strokes.json`, `data/n5/kana.json`.

### Connect GitHub (once per browser, free)
1. Open https://github.com/settings/personal-access-tokens/new (logged in as the repository owner).
2. Name `n5 content editor`, expiration 90 days.
3. Repository access: **Only select repositories** → `n5`.
4. Repository permissions → **Contents: Read and write**. Nothing else.
5. **Generate token**, copy it and paste it on `#/admin/content` → **Save key**.

The key stays in that browser only (localStorage), is sent only to `api.github.com`, and is removed when you
log out. If it leaks, delete it on the same GitHub page: nothing else can use it. Make a new one when it expires.

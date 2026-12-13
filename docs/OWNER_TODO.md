# What only you (the owner) can do

Everything else is built and tested. These steps need your Google, Firebase, GitHub or Brevo login.
All of them are free. Do them in this order; each says how long it takes and what it unlocks.

Already done by you: Google sign-in client ID, email links, database rules, notification keys, reminder secrets (Brevo), contact email, App ID, Firestore location (nam5), App Check (Fraud Defense key; Settings → Check shows "✓ Working"), Search Console (verified, sitemap submitted). Minimum age decided: 13+.

## Do now (about 30 minutes in total)

### 1. Deploy the database rules — 5 min · needed for saving and reminders
On your computer, in the project folder:
```
npx firebase-tools login
npx firebase-tools deploy --only firestore:rules --project n5-japanese-38ab9
```
Unlocks: the 10-second save limit, streak reminder settings (they are refused until this is done).

### 2. Protect your accounts — 10 min · security
- Turn on 2-step verification (passkey or authenticator app) on the Google account that owns Firebase, and on GitHub.
- Firebase → Authentication → Settings → User actions → **Email enumeration protection: on**.
- Firebase → Authentication → Settings → Password policy → minimum length 8, **enforce**.
- GitHub → repository → Settings → Code security → turn on **Secret scanning**, **Push protection** and **Private vulnerability reporting**.

### 3. Write down where the data is stored — 1 min
Firebase → Firestore → Settings: note the **location** (for example `asia-south1`) and tell me. It goes into the privacy policy.

### 4. A private contact address — 1 min
Give me an email address for privacy and copyright requests (it can be a new free address). The privacy policy and terms then show it instead of only GitHub issues, which are public.

## Do when you want the feature

### 5. Streak reminders (notifications + email) — 20 min
Follow [reminders.md](reminders.md):
1. `npx web-push generate-vapid-keys` → send me the **public** key (it goes into `app/js/config.js`); keep the private one.
2. Firebase → Project settings → Service accounts → **Generate new private key** (a JSON file; never send it in chat or commit it).
3. GitHub → Settings → Secrets and variables → Actions → add `FIREBASE_SERVICE_ACCOUNT`, `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` (`mailto:` + your address).
4. For email reminders too: a free Brevo account, verify a sender address, then add `BREVO_API_KEY` and `REMINDER_FROM`.
5. Actions tab → **streak reminders** → Run workflow, and check the log line.

### 6. Publish only after tests pass — 2 min
GitHub → Settings → Pages → Source: **GitHub Actions**. Then Settings → Secrets and variables → Actions → **Variables** → add `DEPLOY_FROM_ACTIONS` = `true`.
From then on, a push whose tests fail is not published.

### 7. App Check (stops other people's scripts from using your free AI and database quota) — 10 min
✅ Done (Fraud Defense key; Settings → App → Check says "✓ Working"). Don't press "Enforce" until the App Check metrics show mostly verified requests for a few days. Firebase AI Logic enforces by itself on 21 Jan 2027.

### 8. Search engines — 5 min
✅ Done (verified with the HTML tag; sitemap.xml submitted).

### 8b. Admin dashboard — 5 min
Follow [admin.md](admin.md): paste the new `firestore.rules` in Firebase, add the `ADMIN_EMAIL` secret on GitHub, run the **admin stats** workflow, then open `#/admin`.

## Needs a decision or outside help

### 9. Legal (before advertising the site widely)
- **Word lists (most important):** decided: keep the current lists (every word, in the book's order) and ask the MinnaNoDS author for permission in a GitHub issue at github.com/vitto4/MinnaNoDS/issues/new. If there's no answer or the answer is no, the fallback is to check each lesson's list against your own copy of the book and record that the lists were made from it. Either way, which words a commercial textbook uses is a legal question that a lawyer should confirm before the site is advertised.
- **Children:** ✅ decided: accounts are for 13 or older (sign-up page, terms and privacy policy say so).
- **Voices:** ✅ done: licence records, page PDFs and the ACML 1.0 text are saved in `docs/legal/voices/`.
- **Review:** have someone with legal knowledge read `privacy.html` and `terms.html` (both say "Draft" until then).

### 10. If the site grows past about 1,500 learners a day
The free Firebase plan's daily limits start to matter, and the free plan has no backups. Then decide whether to upgrade to the Blaze plan (pay as you go, with a budget alert). Nothing to do before that.

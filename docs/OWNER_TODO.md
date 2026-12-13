# What only you (the owner) can do

Everything else is built and tested. These steps need your Google, Firebase, GitHub or Brevo login.
All of them are free. Do them in this order; each says how long it takes and what it unlocks.

Already done by you: Google sign-in client ID, email links, database rules, notification keys, reminder secrets (Brevo), contact email, reCAPTCHA site key, Search Console tag. App ID and Firestore location also received. Still to do: save the reCAPTCHA secret key in Firebase App Check (the site gets "App not registered" until then).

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
Firebase → App Check → register the web app with **reCAPTCHA v3** → send me the **site key** (it's public). Don't press "Enforce" yet; I'll wire it up and tell you when it's safe.

### 8. Search engines — 5 min
Google Search Console → add the property `https://jeshnavvelagapudi07.github.io/n5/` → Sitemaps → submit `sitemap.xml`.

## Needs a decision or outside help

### 9. Legal (before advertising the site widely)
- **Word lists (most important):** the lesson word lists came from the MinnaNoDS project, which has no licence. Ask its author for permission (or a licence), or I replace the data with my own lists.
- **Children:** decide the minimum age and whether parents must agree (India's DPDP Act; COPPA/GDPR if you have learners there). The policy now asks under-13s to ask a parent first.
- **Voices:** save a copy of each AivisHub voice model's licence page (morioki, まお, fumifumi).
- **Review:** have someone with legal knowledge read `privacy.html` and `terms.html` (both say "Draft" until then).

### 10. If the site grows past about 1,500 learners a day
The free Firebase plan's daily limits start to matter, and the free plan has no backups. Then decide whether to upgrade to the Blaze plan (pay as you go, with a budget alert). Nothing to do before that.

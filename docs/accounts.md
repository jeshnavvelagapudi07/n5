# Accounts and cloud progress

Learners sign up with an email and password. Each learner's progress is saved
to their own document in a Firebase Firestore database, so it follows them to
any device. Firebase's free "Spark" plan is enough for this site.

Until `app/js/config.js` has a Firebase API key and project ID, accounts are
switched off and the site works without login (progress stays in the browser).

## One-time setup (about 10 minutes)

1. Go to https://console.firebase.google.com and click **Create a project**
   (any name, e.g. `n5-japanese`). Google Analytics is not needed.
2. **Build → Authentication → Get started → Sign-in method → Email/Password →
   Enable → Save.**
3. **Build → Firestore Database → Create database.** Choose a location near your
   learners, start in **production mode**.
4. In Firestore open the **Rules** tab, replace everything with the contents of
   [`firestore.rules`](../firestore.rules) and click **Publish**.
5. **Project settings (gear icon) → General → Your apps → Web (`</>`)**.
   Register an app (no hosting needed). Copy `apiKey` and `projectId` from the
   config it shows.
6. Put them in `app/js/config.js`:

   ```js
   export const FIREBASE = globalThis.__N5_FIREBASE__ || { apiKey: "AIza…", projectId: "n5-japanese" };
   ```

   These two values are **not secrets**: every Firebase web app ships them to
   the browser. Security comes from the rules in step 4.
7. Recommended: in https://console.cloud.google.com/apis/credentials open the
   "Browser key" of the project, set **Application restrictions → Websites** and
   add `https://jeshnavvelagapudi07.github.io/*` and `http://localhost:*/*`.

## Extra setup for the new account features (owner, free)

### 1. Deploy the security rules (needed for the 10-second save limit)
Run this once from the repo folder, on your computer:
```
npx firebase-tools login
npx firebase-tools deploy --only firestore:rules --project n5-japanese-38ab9
```
Until you do, the site still saves, but without the server-time stamp, so the save limit isn't enforced.

### 2. Continue with Google
1. Firebase console → **Authentication → Sign-in method → Add new provider → Google → Enable**. Choose a support email and save.
2. Open the Google provider again and expand **Web SDK configuration**. Copy the **Web client ID** (it ends in `.apps.googleusercontent.com`).
3. Google Cloud console (same project) → **APIs & Services → Credentials** → open that OAuth client:
   - **Authorized JavaScript origins:** add `https://jeshnavvelagapudi07.github.io`
   - **Authorized redirect URIs:** add `https://jeshnavvelagapudi07.github.io/n5/` (with the slash at the end)
4. **APIs & Services → OAuth consent screen:** app name "Nihongo Michi", your support email, and the logo. The scopes are `openid`, `email` and `profile` only. Publish the app; with these basic scopes, Google doesn't need to review it.
5. Paste the client ID into `app/js/config.js`: `export const GOOGLE_CLIENT_ID = globalThis.__N5_GOOGLE__ ?? "…your id…";` and push. The button appears on the login and sign-up pages.

Keep the Firebase setting **One account per email address** (the default). With it, a Google sign-in never takes over an existing password account: the learner is asked to log in with the password first and then press **Connect Google** on the Account page.

### 3. Email action link (our own "new password" and "email confirmed" pages)
First add the site to **Authentication → Settings → Authorized domains → Add domain**: `jeshnavvelagapudi07.github.io` (without https:// or /n5). Otherwise saving the action URL fails with "An error occurred when updating action URL".

Then Firebase console → **Authentication → Templates**. For each template (Password reset, Email address verification, Email address change), choose **Customize action URL** and set it to:
```
https://jeshnavvelagapudi07.github.io/n5/
```
Firebase adds `?mode=…&oobCode=…`, and the site opens its own page for it. Until you change this, the links still work, but they open Firebase's own page.

**"Try verifying your email again — expired or already used"** on Firebase's own page (`…firebaseapp.com/__/auth/action`): checked on 2026-12-13, the real cause is the API key's **website restriction**. The key only works from `jeshnavvelagapudi07.github.io`, so Firebase's own page (on `n5-japanese-38ab9.firebaseapp.com`) is refused and shows this generic message. The link was **not** used. Two fixes (pick one; the first is better):
1. Set the action URL above, so links open the site's own page, or
2. Google Cloud console → APIs & Services → Credentials → the browser key → Website restrictions → add `https://n5-japanese-38ab9.firebaseapp.com/*`.

Until then, learners can paste the link on the site: the "Confirm your email" page and the "Reset your password" page have a **Paste the link from the email** box. Only the newest email's link is sure to work.

### New email accounts confirm their address
Sign-up asks **Continue with Google** or **Continue with email**. After an email sign-up, the learner sees "Confirm your email" and can't go on until the link is clicked ("I've confirmed it", "Send the link again" with a 60-second wait). Google accounts are already confirmed. Accounts made before 13 December 2026 are not asked.

### 4. Streak reminders
See [reminders.md](reminders.md).

Optional: in each template, set the sender name to "Nihongo Michi". The free plan sends about 150 password-reset emails a day.

## How it works

- `app/js/auth.js` – sign up / log in / password reset through the Firebase Auth
  REST API (no SDK, no extra download).
- `app/js/cloud.js` – reads and writes `users/{uid}` through the Firestore REST API.
- `app/js/sync.js` – on login, merges the device copy with the cloud copy
  (nothing is lost: for each item the further-along record wins), then saves a
  few seconds after every change and when the tab is hidden.
- Progress is also kept in the browser per user (`n5-progress:<uid>`), so the
  site works offline and catches up when back online.
- Progress made before signing up on that device is moved into the new account.
- The Account page shows the save status and lets the learner log out, reset
  their password or delete their account and data.

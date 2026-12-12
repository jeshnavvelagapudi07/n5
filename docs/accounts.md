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

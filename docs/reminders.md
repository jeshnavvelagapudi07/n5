# Streak reminders (owner setup, free)

Learners choose a time in **Settings → Streak reminders** and turn on notifications on a device, emails, or both.
The site saves their choice to Firestore (`remind/{uid}`). Every hour, the GitHub Actions workflow
`.github/workflows/reminders.yml` runs `tools/reminders.mjs`, which reads only the learners whose hour it is and sends:

- a reminder to keep the streak (studied yesterday, not yet today),
- a daily nudge (away up to 2 days), or a come-back note (after 3, 7 and 14 days),
- the evening before their exam date.

At most one message a day per learner. Email goes only to confirmed addresses, with an unsubscribe link (Settings).
Until the secrets below exist, the workflow runs and does nothing.

## Costs
All free: GitHub Actions on a public repository, Firestore free tier (about one read a day per learner),
Web Push (browser services, no account), Brevo free plan for email (about 300 emails a day at the time of writing; check Brevo's pricing page).

## Steps
1. **Rules:** deploy `firestore.rules` (see accounts.md, step 1). Reminder records are refused until then.
2. **Push keys:** open https://jeshnavvelagapudi07.github.io/n5/tools/keys/ and press "Make a key pair" (made in your browser, nothing is sent), or on a computer run `npx web-push generate-vapid-keys`.
   - Put the **public** key in `app/js/config.js`: `export const VAPID_PUBLIC_KEY = globalThis.__N5_VAPID__ ?? "…public key…";` and push. It's public.
   - Keep the **private** key for step 4. Never commit it.
3. **Service account:** Firebase console → Project settings → Service accounts → **Generate new private key**. A JSON file downloads. Never commit it.
4. **GitHub secrets:** repository → Settings → Secrets and variables → Actions → New repository secret:
   - `FIREBASE_SERVICE_ACCOUNT`: the whole JSON file's contents
   - `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`: from step 2
   - `VAPID_SUBJECT`: `mailto:` and an address you read
   - `BREVO_API_KEY`: Brevo → SMTP & API → API keys (only if you want email reminders)
   - `REMINDER_FROM`: a sender address you verified in Brevo
5. Actions tab → **streak reminders** → **Run workflow** once, and read the log line `hour N UTC: … learners, … notifications, … emails`.

## Notes
- iPhone and iPad: notifications work only after **Add to Home Screen** (iOS 16.4 or later).
- A device whose subscription is gone (browser data cleared) is removed from the record automatically.
- Tests: `npm run test:rules` runs the sender against the Firestore emulator with a fake push service.

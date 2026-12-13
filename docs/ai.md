# AI help

Three features use Google's Gemini AI, free of charge:

- **Explain with AI** — under a wrong answer (practice questions, test results, mock exam review). Explains why the answer is wrong, with follow-up questions.
- **Ask the AI about this grammar** — a question box on every grammar page.
- **Sora, the AI tutor** — one conversation engine (`app/js/tutor.js`) used in two places:
  - **Talk** (`#/chat`): role-play topics (shopping, restaurant, asking the way…).
  - **Talk with Sora** on every lesson (`#/lesson/:n/talk`): a mission built from the lesson's can-do goal and first grammar points, using only words and grammar met so far. Goals tick off as the learner reaches them.
  - Speak (browser speech recognition, ja-JP; Chrome, Edge, Safari) or type. Sora answers aloud (Voice switch), corrects real mistakes under the learner's message, and coaches in English when they press **Help** or write in English.
  - **Finish & get feedback** gives 1–3 stars, what went well, up to 3 things to work on and words to remember (ideas from Duolingo Video Call, Speak and Praktika). Stars are saved with progress.
  - Quality guards: replies with a dropped verb (テニスを ませんか) are asked again once; "corrections" that equal the original are dropped.

Code: `app/js/ai.js` (the connection), `app/js/aiui.js` (explain button, ask box), `app/js/tutor.js` (Sora), `app/js/voice.js` (speech recognition), `app/js/views/chat.js` (Talk pages).
They take plain text describing the page, so a new level (N4…) gets them by calling the same functions.

## Where the answers come from

1. **The site's own Firebase project** through **Firebase AI Logic** with the *Gemini Developer API*.
   This works on Firebase's free Spark plan, without billing. The Gemini key stays inside Firebase;
   the browser sends only the public Firebase web key that the site already uses for accounts.
2. **A learner's own free Gemini key** (Settings → AI help). Kept only in that browser's localStorage,
   never synced, sent only to Google. Useful when the site's shared daily limit is used up.

Flash-Lite is tried first (its free daily limit is much larger), then Flash.
Each browser may use at most 60 answers a day from the site's shared quota (`DAILY` in `ai.js`),
so one learner can't use up everyone's free limit. Explanations are cached in the browser.

When the free limit is reached, the features say so and work again the next day. Nothing is ever billed.

## Switching on the site's AI (once, in the Firebase console)

Until this is done, the site's AI answers "permission denied", and the features ask learners to add their own key.

1. Open <https://console.firebase.google.com> and choose the project **n5-japanese-38ab9**.
2. In the left menu open **AI Logic** (under *Build* or *AI*), then **Get started**.
3. Choose **Gemini Developer API** (the free one). Do **not** choose the Vertex AI option: it needs the paid Blaze plan.
4. Follow the steps to the end. Firebase turns on the two APIs it needs and makes a Gemini key that it keeps to itself.
5. Only if the site's browser key has an *API restrictions* list (Google Cloud console → APIs & Services → Credentials →
   "Browser key (auto created by Firebase)"): add **Firebase AI Logic API** to that list. Keep the website restriction.

6. **Don't enforce App Check for Firebase AI Logic.** The site doesn't use App Check, so enforcing it
   makes every answer fail with "Firebase App Check token is invalid" (401). If it was turned on:
   Firebase console → **App Check** → **APIs** tab → **Firebase AI Logic** → **Unenforce**.
   The API key's website restriction already stops other sites from using the key.

Never link the project to a billing account: the free tier only applies while it has none.

## Privacy

Questions and conversation messages are sent to Google to get an answer. The Talk page asks learners not to type personal details.
No AI text is stored on a server; Talk conversations are kept only in the browser tab (sessionStorage).

## Tests

`tests/e2e.mjs` replaces the model with a fake (`globalThis.__N5_AI__`), so the tests never use the free quota.
The fake can throw `{ kind: "quota" }` (or `off`, `limit`, `key`, `net`, `blocked`, `empty`) to test the error messages.

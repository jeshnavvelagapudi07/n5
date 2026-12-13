// Firebase project settings (public values — safe to commit; access is controlled by
// firestore.rules and the API key's website restriction). See docs/accounts.md.
// When apiKey is empty, the site runs without accounts and keeps progress in the browser.
export const FIREBASE = globalThis.__N5_FIREBASE__ || {
  apiKey: "AIzaSyACSW3XFmcXQ-w7Ni1evAwoqOPha5prFEQ",
  projectId: "n5-japanese-38ab9",
};

export const accountsEnabled = () => !!(FIREBASE.apiKey && FIREBASE.projectId);

/** Google sign-in ("Continue with Google"): the OAuth web client ID that Firebase made when the Google provider
 * was turned on (Firebase console → Authentication → Sign-in method → Google → Web SDK configuration).
 * Public, like the API key. Empty: the Google button is hidden. See docs/accounts.md. */
export const GOOGLE_CLIENT_ID = globalThis.__N5_GOOGLE__ ?? "549391498236-qbk1dqkmmbau946tvg8c5p6d3i9h976p.apps.googleusercontent.com";

/** Web push for streak reminders: the VAPID public key (the private key is a GitHub Actions secret).
 * Make a pair with `npx web-push generate-vapid-keys`. Empty: the notifications option says it's coming soon. */
/** App Check (reCAPTCHA v3): public values. siteKey from the reCAPTCHA admin page; appId from Firebase →
 * Project settings → General → Your apps (looks like 1:549391498236:web:…). Either empty: App Check is off. */
export const APP_CHECK = globalThis.__N5_APPCHECK__ ?? { siteKey: "6Ld9n0YuAAAAAMOlP-QQtiTmrl8MqP_dxnMq0euI", appId: "1:549391498236:web:d2b2d702fa9b9de3475079", provider: "enterprise" };

export const VAPID_PUBLIC_KEY = globalThis.__N5_VAPID__ ?? "BLaeD6CNSwljHGDiHk6BW6OKm5IPdQqgW8HGG3z3Ggycd89vTKJ-0kPMLccrTTEW1wSJr5s0MuYSoh7uDDjMOI4";

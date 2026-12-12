// Firebase project settings (public values — safe to commit; access is controlled by
// firestore.rules and the API key's website restriction). See docs/accounts.md.
// When apiKey is empty, the site runs without accounts and keeps progress in the browser.
export const FIREBASE = globalThis.__N5_FIREBASE__ || {
  apiKey: "AIzaSyACSW3XFmcXQ-w7Ni1evAwoqOPha5prFEQ",
  projectId: "n5-japanese-38ab9",
};

export const accountsEnabled = () => !!(FIREBASE.apiKey && FIREBASE.projectId);

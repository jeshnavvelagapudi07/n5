import { h, fill, page, btn, link, toast } from "../ui.js";
import * as auth from "../auth.js";
import * as sync from "../sync.js";
import * as cloud from "../cloud.js";
import * as store from "../store.js";
import { go } from "../router.js";
import * as ai from "../ai.js";
import { forgetTalks } from "../tutor.js";
import * as adminmode from "../adminmode.js";
import * as github from "../github.js";

/** Everything personal this browser holds besides progress: the next person here must not see or use it. */
export function forgetPerson() {
  ai.forget();
  forgetTalks();
  adminmode.forget();
  github.forget(); // the admin's content-editor key
  try { sessionStorage.removeItem("n5-after-login"); } catch {}
}

function field(label, attrs) {
  const id = `f-${attrs.name}`;
  return h("div", { class: "field" }, h("label", { for: id }, label), h("input", { id, ...attrs }));
}

function form(title, intro, fields, submitText, onSubmit, footer, above = null) {
  const msg = h("p", { class: "form-msg", role: "alert", "aria-live": "assertive" });
  const submit = h("button", { type: "submit", class: "btn btn-primary btn-block primary wide" }, submitText);
  const el = h("form", { class: "auth-form", novalidate: true, onsubmit: async (e) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(el));
    for (const [k, v] of Object.entries(data)) data[k] = k === "password" ? v : String(v).trim();
    msg.textContent = ""; msg.className = "form-msg";
    submit.disabled = true; submit.textContent = "Please wait…";
    try { await onSubmit(data, msg); }
    catch (err) { msg.textContent = err.message; msg.classList.add("error"); }
    finally { submit.disabled = false; submit.textContent = submitText; }
  } }, fields, msg, submit);
  return h("section", { class: "page auth" },
    h("div", { class: "auth-card" },
      h("p", { class: "auth-brand brand" }, h("img", { class: "seal logo", src: "app/icon.svg", alt: "", width: "34", height: "34" }), h("span", { class: "name" }, "Nihongo ", h("span", {}, "Michi"))),
      h("h1", { tabindex: "-1" }, title), intro ? h("p", { class: "sub" }, intro) : null, above, el, h("div", { class: "auth-foot" }, footer)));
}

/** "Continue with Google", with any error from the last try (Google sends the learner back to the site). */
function googleBlock() {
  if (!auth.googleEnabled()) return null;
  const err = sessionStorage.getItem("n5-google-error");
  sessionStorage.removeItem("n5-google-error");
  return h("div", { class: "auth-google" },
    err ? h("p", { class: "form-msg error", role: "alert" }, err) : null,
    h("button", { type: "button", class: "btn btn-block google-btn", onclick: () => auth.googleStart("login") },
      h("img", { src: "app/pics/google-g.svg", alt: "", width: "18", height: "18" }), "Continue with Google"),
    h("p", { class: "or" }, h("span", {}, "or")));
}

/** Back from Google's sign-in page: sign in (or up), or add Google to the account. Returns the page to open. */
export async function finishGoogle(back) {
  if (back.error) { sessionStorage.setItem("n5-google-error", back.error); return auth.user() ? "/account" : "/login"; }
  try {
    if (back.mode === "link") { await auth.googleSignIn(back.idToken, "link"); toast("Google is now connected to your account."); return "/account"; }
    const u = await auth.googleSignIn(back.idToken, "login");
    await sync.begin(u.uid, { askGuest: !u.isNew, email: u.email });
    return after();
  } catch (e) {
    sessionStorage.setItem("n5-google-error", e.message);
    return auth.user() ? "/account" : "/login";
  }
}

const after = () => { const t = sessionStorage.getItem("n5-after-login") || "#/"; sessionStorage.removeItem("n5-after-login"); return t.slice(1); };

export function login() {
  return form("Log in", "Welcome back! Log in to continue where you left off.",
    [field("Email", { name: "email", type: "email", autocomplete: "email", required: true, autofocus: true }),
     field("Password", { name: "password", type: "password", autocomplete: "current-password", required: true }),
     showPassword()],
    "Log in",
    async ({ email, password }) => {
      if (!email || !password) throw new Error("Enter your email and password.");
      const u = await auth.logIn(email, password);
      await auth.checkVerified();
      await sync.begin(u.uid, { askGuest: true, email: u.email });
      go(auth.needsVerify() ? "/verify" : after());
    },
    [h("p", {}, "New here? ", link("#/signup", "Create an account")), h("p", {}, link("#/reset", "Forgot your password?"))], googleBlock());
}

export function signup() {
  // First the choice: Google, or email (the email form opens after "Continue with email").
  const el = form("Create your account", "Free. Your progress is saved to your account, so you can continue on any device.",
    [field("Name", { name: "name", type: "text", autocomplete: "nickname", maxlength: 40, placeholder: "What should we call you?", autofocus: true }),
     field("Email", { name: "email", type: "email", autocomplete: "email", required: true }),
     field("Password (at least 8 characters)", { name: "password", type: "password", autocomplete: "new-password", required: true, minlength: 8 }),
     showPassword()],
    "Sign up",
    async ({ name, email, password }) => {
      if (!email) throw new Error("Enter your email.");
      if (password.length < 8) throw new Error("Use a password of at least 8 characters.");
      const u = await auth.signUp(email, password, name);
      await auth.sendVerify().catch(() => {}); // the confirm page can send it again
      await sync.begin(u.uid);
      go("/verify");
    },
    [h("p", {}, "Already have an account? ", link("#/login", "Log in")),
     h("p", { class: "sub small" }, "By signing up you confirm you are 13 or older and agree to the ", h("a", { href: "terms.html" }, "Terms of use"), " and the ", h("a", { href: "privacy.html" }, "Privacy policy"), ".")], googleBlock());
  const f = el.querySelector(".auth-form");
  f.hidden = true;
  const choose = h("button", { type: "button", class: "btn btn-block email-btn", onclick: () => { choose.remove(); f.hidden = false; f.querySelector("input").focus(); } }, "✉ Continue with email");
  f.before(choose);
  return el;
}

/** Paste the link from a Firebase email: our own page uses it (Firebase's own page can't, because the API key only works on this site). */
function pasteLink(label) {
  return mini(label, { type: "url", placeholder: "https://…", autocomplete: "off" }, "Use this link", async (v) => {
    let q;
    try { q = new URL(v).searchParams; } catch { q = new URLSearchParams(v.includes("?") ? v.slice(v.indexOf("?")) : ""); }
    if (!q.get("oobCode") || !q.get("mode")) throw new Error("That isn't the link from the email. Copy the whole link and paste it here.");
    sessionStorage.setItem("n5-action", new URLSearchParams({ mode: q.get("mode"), oobCode: q.get("oobCode") }).toString());
    setTimeout(() => go("/action"));
    return "Opening…";
  });
}

/** A new email account confirms its address here before going on. */
export function verify() {
  const u = auth.user();
  if (!auth.needsVerify()) { setTimeout(() => go(after())); return h("div", {}); }
  const msg = h("p", { class: "form-msg", role: "status", "aria-live": "polite" });
  const say = (text, ok) => { msg.textContent = text; msg.className = `form-msg ${ok ? "ok" : "error"}`; };
  let busy = false;
  async function check(quiet) {
    if (busy) return; busy = true;
    try {
      const info = await auth.lookup();
      if (info.emailVerified) { auth.markVerified(); toast("Email confirmed ✓"); go(after()); return; }
      if (!quiet) say("Not confirmed yet. Open the link in the email, then come back here.", false);
    } catch (e) { if (!quiet) say(e.message, false); } finally { busy = false; }
  }
  const onShow = () => { if (!document.body.contains(msg)) return document.removeEventListener("visibilitychange", onShow); if (document.visibilityState === "visible") check(true); };
  document.addEventListener("visibilitychange", onShow);
  setTimeout(() => check(true), 0);
  const again = h("button", { type: "button", class: "btn btn-block", onclick: async () => {
    again.disabled = true;
    try { await auth.sendVerify(); say(`A new link is on its way to ${u.email}. Only the newest link works.`, true); }
    catch (e) { say(e.message, false); }
    let left = 60;
    const tick = setInterval(() => { left--; again.textContent = left > 0 ? `Send the link again (${left} s)` : "Send the link again"; if (left <= 0) { clearInterval(tick); again.disabled = false; } }, 1000);
  } }, "Send the link again");
  return h("section", { class: "page auth" },
    h("div", { class: "auth-card" },
      h("p", { class: "auth-brand brand" }, h("img", { class: "seal logo", src: "app/icon.svg", alt: "", width: "34", height: "34" }), h("span", { class: "name" }, "Nihongo ", h("span", {}, "Michi"))),
      h("h1", { tabindex: "-1" }, "Confirm your email"),
      h("p", { class: "sub" }, "We sent a link to ", h("strong", {}, u.email), ". Open it to finish creating your account. It can take a minute, so check your spam folder too."),
      msg,
      h("button", { type: "button", class: "btn btn-primary btn-block primary wide", onclick: () => check(false) }, "I've confirmed it"),
      again,
      h("div", { class: "paste-link" }, h("p", { class: "sub" }, "Did the link open a page saying it \"expired or has already been used\"? Copy the link from the email (the newest one) and paste it here instead:"),
        pasteLink("Paste the link from the email")),
      h("div", { class: "auth-foot" }, h("p", {}, "Wrong address? ", h("button", { type: "button", class: "linklike", onclick: () => logout() }, "Log out"), " and sign up again."))));
}

export function reset() {
  return form("Reset your password", "We'll email you a link to choose a new password.",
    [field("Email", { name: "email", type: "email", autocomplete: "email", required: true, autofocus: true })],
    "Send reset link",
    async ({ email }, msg) => {
      if (!email) throw new Error("Enter your email.");
      await auth.sendReset(email);
      msg.textContent = "If an account exists for that email, a reset link is on its way. Check your inbox (and spam).";
      msg.classList.add("ok");
      const f = msg.closest("form");
      if (!f.nextElementSibling?.classList.contains("paste-link")) f.after(h("div", { class: "paste-link" }, h("p", { class: "sub" }, "If the link says it expired, paste it here:"), pasteLink("Paste the link from the email")));
    },
    h("p", {}, link("#/login", "← Back to log in")));
}

/** Links in Firebase's emails open this page: choose a new password, or confirm an email address. */
export async function action() {
  const q = new URLSearchParams(sessionStorage.getItem("n5-action") || "");
  const mode = q.get("mode"), code = q.get("oobCode");
  const done = (title, text, ok = true) => form(title, null, [h("p", { class: `form-msg ${ok ? "ok" : "error"}`, role: "status" }, text)], "Continue",
    async () => { sessionStorage.removeItem("n5-action"); go(auth.user() ? "/" : "/login"); }, h("p", {}, link("#/login", "Log in")));
  if (!code) return done("Nothing to do here", "This link is incomplete. Open it again from the email.", false);
  if (mode === "resetPassword") {
    let email;
    try { email = await auth.checkResetCode(code); } catch (e) { return done("Reset your password", e.message, false); }
    return form("Choose a new password", `For ${email}.`,
      [field("New password (at least 8 characters)", { name: "password", type: "password", autocomplete: "new-password", required: true, minlength: 8, autofocus: true }), showPassword()],
      "Save new password",
      async ({ password }, msg) => {
        if (password.length < 8) throw new Error("Use a password of at least 8 characters.");
        await auth.confirmReset(code, password);
        sessionStorage.removeItem("n5-action");
        msg.textContent = "Your password is changed. You can log in with it now."; msg.classList.add("ok");
        setTimeout(() => go("/login"), 1500);
      }, h("p", {}, link("#/login", "← Back to log in")));
  }
  if (["verifyEmail", "verifyAndChangeEmail", "recoverEmail"].includes(mode)) {
    try { await auth.applyCode(code); } catch (e) {
      // Already used (a second click, or a mail scanner opened it first) or an older link: check the account itself.
      const info = mode === "verifyEmail" && auth.user() ? await auth.lookup().catch(() => null) : null;
      sessionStorage.removeItem("n5-action");
      if (info?.emailVerified) { auth.markVerified(); return done("Email confirmed", "Your email address is already confirmed. You're all set."); }
      return done(mode === "verifyEmail" ? "Confirm your email" : "Email link", mode === "verifyEmail"
        ? "This link has expired or was already used. Only the newest link works: log in and press \"Send the link again\" if you still need one."
        : e.message, false);
    }
    sessionStorage.removeItem("n5-action");
    if (mode === "verifyEmail") auth.markVerified();
    if (mode !== "verifyEmail" && auth.user()) auth.logOut(); // the email changed: log in with the new one
    return done(mode === "verifyEmail" ? "Email confirmed" : "Email address changed",
      mode === "verifyEmail" ? "Thanks! Your email address is confirmed." : "Done. Log in with your email address.");
  }
  return done("Nothing to do here", "This link isn't one this site knows.", false);
}

function showPassword() {
  return h("label", { class: "check small" }, h("input", { type: "checkbox", onchange: (e) => {
    e.target.closest("form").querySelectorAll("input[name=password]").forEach((i) => { i.type = e.target.checked ? "text" : "password"; });
  } }), " Show password");
}

export async function logout() {
  const ok = await sync.end();
  if (!ok && !confirm("Your latest progress couldn't be saved to the cloud (are you offline?). It stays on this device. Log out anyway?")) {
    return false;
  }
  auth.logOut();
  forgetPerson();
  store.load(null);
  go("/login");
  return true;
}

/** A small inline form on the Account page. */
function mini(label, attrs, button, onSubmit) {
  const msg = h("p", { class: "form-msg", role: "status", "aria-live": "polite" });
  const input = h("input", { class: "answer-input", "aria-label": label, ...attrs });
  const f = h("form", { class: "mini-form", onsubmit: async (e) => {
    e.preventDefault(); msg.textContent = ""; msg.className = "form-msg";
    try { msg.textContent = await onSubmit(input.value.trim(), input) || "Saved."; msg.classList.add("ok"); }
    catch (err) { msg.textContent = err.message; msg.classList.add("error"); }
  } }, input, h("button", { type: "submit", class: "btn small" }, button));
  return h("div", {}, h("label", { class: "mini-label" }, label), f, msg);
}

export function account() {
  const u = auth.user();
  const st = h("p", {});
  const showStatus = () => {
    const { status, error } = sync.getStatus();
    fill(st, "Cloud save: ", { saved: "✓ All progress saved", saving: "Saving…", offline: "Offline — will save when you're back online", error: `Problem saving: ${error}`, idle: "—" }[status]);
  };
  showStatus();
  const off = sync.onStatus(() => (document.body.contains(st) ? showStatus() : off()));
  const google = h("div", {});
  const delBox = h("div", {});
  let providers = ["password"];
  const gErr = sessionStorage.getItem("n5-google-error");
  sessionStorage.removeItem("n5-google-error");
  auth.lookup().then((info) => {
    providers = info.providers.length ? info.providers : providers;
    if (auth.googleEnabled()) {
      fill(google, h("h2", {}, "Google"), providers.includes("google.com") ? h("p", {}, "✓ You can log in with Google.")
        : h("div", {}, h("p", {}, "Log in with your Google account as well as your password."), gErr ? h("p", { class: "form-msg error" }, gErr) : null, btn("Connect Google", () => auth.googleStart("link"))));
    }
    drawDelete();
  }, () => drawDelete());

  function drawDelete() {
    const pw = providers.includes("password");
    fill(delBox, mini(pw ? "Type your password to delete your account" : `Type your email (${u.email}) to delete your account`,
      { type: pw ? "password" : "email", autocomplete: pw ? "current-password" : "off", required: true }, "Delete my account",
      async (value) => {
        if (!value) throw new Error(pw ? "Enter your password." : "Type your email.");
        if (!pw && value.toLowerCase() !== u.email.toLowerCase()) throw new Error("That isn't your email address.");
        if (!confirm("Delete your account and all your progress? This can't be undone.")) return "Not deleted.";
        if (pw) await auth.logIn(u.email, value); // a fresh login: proves it's you, and the server needs it for deleting
        await sync.end({ keepLocal: true });
        await cloud.leaveLeague(u.uid, store.settings().league);
        await cloud.remove(u.uid);
        await cloud.removeRemind(u.uid).catch(() => {});
        await auth.deleteAccount();
        store.dropLocal(u.uid);
        forgetPerson();
        store.load(null);
        toast("Account deleted.");
        go("/signup");
        return "Deleted.";
      }));
  }
  drawDelete();

  return page("Your account",
    h("dl", { class: "account" }, h("dt", {}, "Name"), h("dd", {}, u.name || "—"), h("dt", {}, "Email"), h("dd", {}, u.email)),
    st,
    h("div", { class: "row" },
      btn("Save now", () => sync.flush().then(() => toast("Saved ✓"), (e) => toast(`Couldn't save: ${e.message}`))),
      btn("Log out", () => logout(), "primary")),
    h("h2", {}, "Your details"),
    h("div", { class: "account-forms" },
      mini("Name", { type: "text", maxlength: 40, value: u.name || "", autocomplete: "nickname" }, "Save name", async (v) => { await auth.setName(v); updateName(v); return "Name saved."; }),
      mini("New email address", { type: "email", autocomplete: "email" }, "Change email", async (v) => {
        if (!v) throw new Error("Enter the new email address.");
        await auth.changeEmail(v);
        return `We sent a link to ${v}. Your email changes when you click it.`;
      })),
    h("h2", {}, "Password"),
    h("div", { class: "account-forms" },
      mini("New password (at least 8 characters)", { type: "password", autocomplete: "new-password", minlength: 8 }, "Change password", async (v, input) => {
        if (v.length < 8) throw new Error("Use a password of at least 8 characters.");
        await auth.changePassword(v);
        input.value = "";
        return "Password changed. Other devices will need to log in again.";
      })),
    h("p", { class: "sub" }, "Forgot it? ", h("button", { type: "button", class: "btn-link", onclick: () => auth.sendReset(u.email).then(() => toast("Reset email sent."), (e) => toast(e.message)) }, "Email me a reset link"),
      ". To sign out on all your devices, change your password."),
    google,
    h("h2", {}, "Delete account"),
    h("p", {}, "Deletes your account and all saved progress. This can't be undone."),
    delBox);
}

function updateName(v) {
  const el = document.querySelector("#account-link .name");
  if (el) el.textContent = v || "Account";
  const dd = document.querySelector("dl.account dd");
  if (dd) dd.textContent = v || "—";
}

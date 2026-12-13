import { h, add, fill, page, btn, btnLink, link, toast } from "../ui.js";
import * as auth from "../auth.js";
import * as sync from "../sync.js";
import * as cloud from "../cloud.js";
import * as store from "../store.js";
import { go } from "../router.js";
import * as ai from "../ai.js";
import { forgetTalks } from "../tutor.js";

/** Everything personal this browser holds besides progress: the next person here must not see or use it. */
export function forgetPerson() {
  ai.forget();
  forgetTalks();
  try { sessionStorage.removeItem("n5-after-login"); } catch {}
}

function field(label, attrs) {
  const id = `f-${attrs.name}`;
  return h("div", { class: "field" }, h("label", { for: id }, label), h("input", { id, ...attrs }));
}

function form(title, intro, fields, submitText, onSubmit, footer) {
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
      h("h1", { tabindex: "-1" }, title), intro ? h("p", { class: "sub" }, intro) : null, el, h("div", { class: "auth-foot" }, footer)));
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
      await sync.begin(u.uid);
      go(after());
    },
    [h("p", {}, "New here? ", link("#/signup", "Create an account")), h("p", {}, link("#/reset", "Forgot your password?"))]);
}

export function signup() {
  return form("Create your account", "Free. Your progress is saved to your account, so you can continue on any device.",
    [field("Name", { name: "name", type: "text", autocomplete: "nickname", maxlength: 40, placeholder: "What should we call you?", autofocus: true }),
     field("Email", { name: "email", type: "email", autocomplete: "email", required: true }),
     field("Password (at least 8 characters)", { name: "password", type: "password", autocomplete: "new-password", required: true, minlength: 8 }),
     showPassword()],
    "Sign up",
    async ({ name, email, password }) => {
      if (!email) throw new Error("Enter your email.");
      if (password.length < 8) throw new Error("Use a password of at least 8 characters.");
      const u = await auth.signUp(email, password, name);
      await sync.begin(u.uid);
      go(after());
    },
    h("p", {}, "Already have an account? ", link("#/login", "Log in")));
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
    },
    h("p", {}, link("#/login", "← Back to log in")));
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

export function account() {
  const u = auth.user();
  const st = h("p", {});
  const showStatus = () => {
    const { status, error } = sync.getStatus();
    fill(st, "Cloud save: ", { saved: "✓ All progress saved", saving: "Saving…", offline: "Offline — will save when you're back online", error: `Problem saving: ${error}`, idle: "—" }[status]);
  };
  showStatus();
  const off = sync.onStatus(() => (document.body.contains(st) ? showStatus() : off()));
  return page("Your account",
    h("dl", { class: "account" }, h("dt", {}, "Name"), h("dd", {}, u.name || "—"), h("dt", {}, "Email"), h("dd", {}, u.email)),
    st,
    h("div", { class: "row" },
      btn("Save now", () => sync.flush().then(() => toast("Saved ✓"), (e) => toast(`Couldn't save: ${e.message}`))),
      btn("Log out", () => logout(), "primary")),
    h("h2", {}, "Password"),
    h("p", {}, "We'll email you a link to set a new password."),
    btn("Send password reset email", () => auth.sendReset(u.email).then(() => toast("Reset email sent."), (e) => toast(e.message))),
    h("h2", {}, "Delete account"),
    h("p", {}, "Deletes your account and all saved progress. This can't be undone."),
    btn("Delete my account", async () => {
      if (!confirm("Delete your account and all your progress? This can't be undone.")) return;
      try {
        await sync.end({ keepLocal: true });
        await cloud.remove(u.uid);
        await auth.deleteAccount();
        store.dropLocal(u.uid);
        forgetPerson();
        store.load(null);
        toast("Account deleted.");
        go("/signup");
      } catch (e) {
        alert(`Couldn't delete the account: ${e.message}${/RECENT|CREDENTIAL_TOO_OLD/.test(e.message) ? " — log out and in again, then retry." : ""}`);
      }
    }, "danger"));
}

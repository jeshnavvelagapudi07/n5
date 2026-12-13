// Theme and motion before first paint (no flash). Reads the logged-in learner's copy when there is one.
// A classic script in <head> (not a module), so it runs before the page is drawn. Kept out of index.html for the CSP.
try {
  var sess = JSON.parse(localStorage.getItem("n5-session") || "null");
  var raw = (sess && localStorage.getItem("n5-progress:" + sess.uid)) || localStorage.getItem("n5-progress") || "{}";
  var st = JSON.parse(raw).settings || {};
  var t = st.theme || "auto";
  if (t === "auto") t = matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  document.documentElement.dataset.theme = t;
  if (st.motion === "reduce") document.documentElement.dataset.motion = "reduce";
} catch (e) {}

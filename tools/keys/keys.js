// Makes a VAPID key pair (P-256) with the browser's Web Crypto, in the same format as `npx web-push generate-vapid-keys`.
const b64url = (bytes) => btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
document.getElementById("make").addEventListener("click", async (e) => {
  const pair = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
  document.getElementById("pub").value = b64url(await crypto.subtle.exportKey("raw", pair.publicKey));
  document.getElementById("priv").value = (await crypto.subtle.exportKey("jwk", pair.privateKey)).d;
  document.getElementById("out").hidden = false;
  e.target.disabled = true;
});
document.addEventListener("click", async (e) => {
  const id = e.target.dataset?.copy;
  if (!id) return;
  await navigator.clipboard.writeText(document.getElementById(id).value);
  e.target.textContent = "Copied ✓";
});

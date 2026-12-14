// The admin content editor's link to the site's GitHub repository. Edits are saved as commits on main
// through GitHub's REST API with a fine-grained key that the owner makes (Contents: read and write, this
// repository only) and pastes in once. The key stays in this browser only (localStorage), is sent only to
// api.github.com, and is removed when the admin logs out. GitHub Pages then publishes the change.
export const REPO = "jeshnavvelagapudi07/n5";
const BRANCH = "main";
const API = "https://api.github.com";
const KEY = "n5-gh-token";

export const token = () => { try { return localStorage.getItem(KEY) || ""; } catch { return ""; } };
export const setToken = (t) => localStorage.setItem(KEY, t.trim());
export const forget = () => { try { localStorage.removeItem(KEY); } catch {} };

export class GitHubError extends Error {
  constructor(message, http) { super(message); this.http = http; }
  get conflict() { return this.http === 409 || this.http === 422; }
}

async function gh(path, { method = "GET", body } = {}) {
  const t = token();
  if (!t) throw new GitHubError("Add your GitHub key first.", 401);
  const res = await fetch(`${API}/repos/${REPO}${path}`, {
    method,
    headers: { authorization: `Bearer ${t}`, accept: "application/vnd.github+json", "x-github-api-version": "2022-11-28", ...(body ? { "content-type": "application/json" } : {}) },
    body: body ? JSON.stringify(body) : undefined,
    cache: "no-store",
  });
  if (res.ok) return res.json();
  const d = await res.json().catch(() => ({}));
  const msg = {
    401: "GitHub didn't accept the key. It may have expired: make a new one (see the steps) and paste it again.",
    403: "This key can't change the repository. Give it Contents: Read and write, for the n5 repository only.",
    404: "This key can't see the repository. When you make it, choose Only select repositories → n5.",
  }[res.status] || `GitHub: ${d.message || res.status}`;
  throw new GitHubError(msg, res.status);
}

const utf8 = new TextDecoder();
const fromB64 = (b64) => utf8.decode(Uint8Array.from(atob(b64.replace(/\s/g, "")), (c) => c.charCodeAt(0)));

/** The latest commit on main. */
export const head = async () => (await gh(`/git/ref/heads/${BRANCH}`)).object.sha;

/** A file at a commit (default: latest): { text, sha } (sha: the file's blob, to notice later changes). */
export async function read(path, ref = BRANCH) {
  const f = await gh(`/contents/${path.split("/").map(encodeURIComponent).join("/")}?ref=${encodeURIComponent(ref)}`);
  const text = f.content ? fromB64(f.content) : fromB64((await gh(`/git/blobs/${f.sha}`)).content); // files over 1 MB come without content
  return { text, sha: f.sha };
}

/** Names of the files in a folder. */
export const list = async (dir) => (await gh(`/contents/${dir}?ref=${BRANCH}`)).filter((f) => f.type === "file").map((f) => f.name);

/** Every file path in the repository under a folder (e.g. "data/"). */
export async function tree(prefix) {
  const t = await gh(`/git/trees/${BRANCH}?recursive=1`);
  return t.tree.filter((x) => x.type === "blob" && x.path.startsWith(prefix)).map((x) => x.path);
}

/** Checks the key can read the repository. */
export const test = () => gh(`/git/ref/heads/${BRANCH}`).then(() => true);

/**
 * Saves files in one commit on main: files = [{ path, text, sha }], where sha is the version the edit started
 * from. Refuses (GitHubError, conflict) if any of them changed on GitHub since, so nobody's edit is lost.
 * Returns { sha, url } of the new commit.
 */
export async function commit(files, message) {
  for (let attempt = 0; ; attempt++) {
    const parent = await head();
    const base = await gh(`/git/commits/${parent}`);
    for (const f of files) {
      if (!f.sha) continue;
      const now = await gh(`/contents/${f.path.split("/").map(encodeURIComponent).join("/")}?ref=${parent}`).catch(() => null);
      if (now && now.sha !== f.sha) throw new GitHubError(`${f.path} was changed on GitHub after you opened it. Reload the page to see the latest version, then make your change again.`, 409);
    }
    const tree = await gh("/git/trees", { method: "POST", body: { base_tree: base.tree.sha, tree: files.map((f) => ({ path: f.path, mode: "100644", type: "blob", content: f.text })) } });
    const c = await gh("/git/commits", { method: "POST", body: { message, tree: tree.sha, parents: [parent] } });
    try {
      await gh(`/git/refs/heads/${BRANCH}`, { method: "PATCH", body: { sha: c.sha, force: false } });
      return { sha: c.sha, url: `https://github.com/${REPO}/commit/${c.sha}` };
    } catch (e) {
      if (!e.conflict || attempt >= 2) throw e; // someone else committed in between: start again from the new head
    }
  }
}

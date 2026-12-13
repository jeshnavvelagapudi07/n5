# Security policy

## Reporting a vulnerability

Please report security problems **privately**, not in a public issue:

- Use GitHub's **"Report a vulnerability"** button on this repository's *Security* tab (private vulnerability reporting).
- If that button is not available, open an issue titled "Security contact request" **without any details**, and the maintainer will reply with a private channel.

Please include what you found, the steps to reproduce it, and what an attacker could do with it. Do not access other people's accounts or data, do not run load or denial-of-service tests against the live site or its Firebase project, and give us reasonable time to fix the problem before telling others.

We aim to acknowledge reports within 3 days and to fix serious problems within 30 days. With your permission we will credit you.

## Scope

In scope: the website at https://jeshnavvelagapudi07.github.io/n5/, the code in this repository, and the `firestore.rules` security rules.
Out of scope: Google Firebase, Gemini and GitHub themselves (report those to Google or GitHub), and findings that need a compromised device or browser.

## How the site is protected

See [docs/audit/README.md](docs/audit/README.md) for the architecture, threat model and the open items in the production-readiness register.

# Putting Nihongo Michi in app stores (free)

The store apps are thin wrappers around the website: they open https://jeshnavvelagapudi07.github.io/n5/.
**Every change pushed to the site shows up in the store apps automatically.** A new store upload is only
needed to change the app's name or icon.

Packages are made with **PWABuilder** (free, by Microsoft) at <https://www.pwabuilder.com>, in your browser.

## Where we are (13 Dec 2026)

**Microsoft Store**
- [x] Developer account made (individual, free)
- [x] Name "Nihongo Michi" reserved — first made as a *Game* by mistake; check it was remade as **MSIX or PWA app** (overview page must say "App overview")
- [x] PWABuilder Windows package downloaded: `Downloads\Nihongo Michi.zip` (Package ID `Jeshnav.NihongoMichi`, publisher display name `Jeshnav`)
- [ ] Extract the zip (ignore `*.sideload.msix`, `install`, `utils` — those are only for testing)
- [ ] Partner Center → **Start submission**: Pricing (Free) → Properties (Education, privacy URL) → Age ratings → Packages (`.msixbundle` + `.classic.appxbundle`) → Store listing (text below, `wide-*.png`) → Submit

**Samsung Galaxy Store**
- [ ] Not started. First check whether Seller Portal lets an individual get commercial seller status without a company number.

Everything the stores ask for is ready in this repo:

| Needed | Where |
|---|---|
| Website address | `https://jeshnavvelagapudi07.github.io/n5/` |
| Privacy policy URL | `https://jeshnavvelagapudi07.github.io/n5/privacy.html` |
| Icon (512×512) | `app/icon-512.png` |
| Screenshots, wide (1366×768) | `store/screens/wide-*.png` |
| Screenshots, phone (1082×2202) | `store/screens/phone-*.png` |
| Listing text | below |

---

## 1. Microsoft Store (Windows) — free for individuals

### a. Make the developer account (once)
1. Follow Microsoft's sign-up page, <https://learn.microsoft.com/windows/apps/get-started/sign-up>, and choose **Individual developer**.
2. Sign in with a **personal** Microsoft account (Outlook/Hotmail/Live — not a work or school account).
3. Verify with a photo of your government ID and a selfie when asked. Registration is free; if a fee appears, stop and tell Claude.

### b. Reserve the name
1. In Partner Center: **Apps and games → New product → MSIX or PWA app**.
2. Reserve the name **Nihongo Michi** (if taken: *Nihongo Michi – JLPT N5*).
3. Open **Product management → Product identity** and keep that page open. You need three values from it:
   **Package/Identity/Name**, **Package/Identity/Publisher** (starts with `CN=`) and **Package/Properties/PublisherDisplayName**.

### c. Build the package
1. Open <https://www.pwabuilder.com>, paste `https://jeshnavvelagapudi07.github.io/n5/`, click **Start**.
2. Click **Package for stores → Windows → Generate package**.
3. Paste the three values from step b.3 into *Package ID*, *Publisher ID* and *Publisher display name*. Leave the rest.
4. Download the zip. Inside it are two packages (`.msixbundle` and a `.classic.appxbundle`) and instructions.

### d. Submit
1. Partner Center → your app → **Start your submission**.
2. **Pricing and availability**: Free, all markets.
3. **Properties**: Category **Education**; privacy policy URL from the table above.
4. **Age ratings**: answer the questionnaire (no violence, no gambling; *users can interact / share info*: yes for the AI chat). It will come out as suitable for everyone or 7+.
5. **Packages**: upload both files from the zip.
6. **Store listings → English**: paste the text below; add the 6 `wide-*.png` screenshots; icon if asked.
7. **Submit to the Store.** Review usually takes 1–3 days.

---

## 2. Samsung Galaxy Store (Samsung phones) — no fee

Samsung charges nothing, but it asks for **commercial seller** status, and some individual sellers have been told
to register as a business. Check this first, before building anything.

### a. Make the seller account (once)
1. Go to <https://seller.samsungapps.com>, sign up with a Samsung account.
2. When asked, choose **Request commercial seller status** as an individual / private seller.
3. If Samsung asks for a company registration or D-U-N-S number you don't have, stop here: it can't be done for free.

### b. Build the Android package
1. Open <https://www.pwabuilder.com>, paste the site address, **Package for stores → Android → Generate package**.
2. Package ID: `io.github.jeshnavvelagapudi07.n5`. App name: *Nihongo Michi*. Launcher name: *Michi*. Keep the defaults otherwise.
   Signing key: **Create new**.
3. Download the zip. **Keep `signing.keystore` and `signing-key-info.txt` safe forever** (a private place, never in this repo):
   every future update of the app must be signed with that same key.
4. The zip also has `assetlinks.json`. Give it to Claude: it proves the site and the app belong together, so the app opens
   full-screen without a browser address bar. (It must be served at `https://jeshnavvelagapudi07.github.io/.well-known/assetlinks.json`,
   which needs a second small repository named `jeshnavvelagapudi07.github.io`; create it on GitHub, empty and public, and Claude will add the file.)

### c. Submit
1. Seller Portal → **Add new application → Android**.
2. Upload the **`.apk`** file from the zip (not the `.aab`).
3. Category **Education**; price Free; privacy policy URL from the table.
4. Paste the listing text below; add at least 4 `phone-*.png` screenshots and the 512×512 icon.
5. Submit. Review usually takes a few days.

---

## Listing text (paste into both stores)

**Name:** Nihongo Michi

**Short description:**
Learn Japanese from zero to JLPT N5 — lessons, reviews, mock exams and AI help.

**Description:**
Nihongo Michi takes you from your first hiragana to passing the JLPT N5.

• Kana course: learn hiragana and katakana with stroke order, typing practice and speed reading.
• 25 lessons in Minna no Nihongo order: vocabulary, grammar, kanji and a JLPT-style test in every lesson.
• Spaced reviews so you don't forget what you learned.
• Five full JLPT N5 mock exams in the real format, with timing, scoring, recorded listening and pictures.
• Timed drills for every question type.
• AI help: explanations of why an answer is wrong, a question box on every grammar point, and Talk — short conversations in easy Japanese with gentle corrections.
• Works offline, light and dark themes, progress saved to your account.

All lessons, questions, reading passages and recordings are original. Not affiliated with 3A Corporation or the JLPT.

**Keywords / tags:** Japanese, JLPT, N5, hiragana, katakana, kanji, Minna no Nihongo, learn Japanese, flashcards, listening

**Category:** Education · **Price:** Free · **Ads:** none · **In-app purchases:** none

---

## After the apps are live

- Update the site as usual: the apps change with it.
- Only upload a new package (same keys!) to change the name or icon, or when a store asks for a technical update.

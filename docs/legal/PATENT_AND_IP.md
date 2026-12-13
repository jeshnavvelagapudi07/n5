# Patent and intellectual property: what can be protected

> This is not legal advice. Before filing anything, talk to a registered **patent agent** (in India, registered with the Patent Office) or a lawyer. The facts below are general and can change.

## Short answer

**A patent is possible to file but unlikely to be granted for this app as it is.**

- **Most of the app is not patentable subject matter.**
  - India's Patents Act s.3(k) excludes "a mathematical or business method or a computer programme per se or algorithms".
  - s.3(m) excludes "a mere scheme or rule or method of performing mental act".
  - Teaching methods, quizzes, spaced review and study plans usually fall here.
  - In the US, software ideas face the *Alice* "abstract idea" test.
- **Prior art.** Each of these is already widely known, which counts against novelty and inventive step:
  - lessons with tests;
  - spaced repetition (SM-2 / Leitner);
  - streaks and streak freezes (Duolingo);
  - JLPT mock exams;
  - countdown study planners;
  - AI-written study plans.
- **Public disclosure.** The code and the live site have been public on GitHub since December 2026.
  - Publishing an invention before filing destroys novelty in most countries.
  - India has only narrow grace periods.
  - The US allows 12 months after the inventor's own disclosure.
  - So any filing would have to cover something **new** that has not been published yet, and it must be filed **before** it is pushed to the public repo.
- **Cost.** Filing fees, the patent agent's fees and examination are paid services, so this is not free.
  - For an individual in India, official fees start at a few thousand rupees.
  - Professional drafting usually costs much more.

## What protects this project better (and costs little or nothing)

| Protection | Covers | Cost | Action |
|---|---|---|---|
| **Copyright** | The code, the original lessons, questions, reading passages, listening scripts, recordings and pictures you made | Free and automatic when created | Keep a clear licence and copyright notice in the repo (see L-01/L-03). Optional: register the software with the Indian Copyright Office (small fee). |
| **Trademark** | The name **"Nihongo Michi"** and the 道 logo | Paid (government fee per class; class 41 education, class 9 software) | Search the trademark registry for conflicts first, then file. This stops others from using the name. |
| **Trade secret** | Anything you keep private (for example, future server-side reminder logic) | Free | Don't publish it, and keep it out of the public repo. |
| **Design registration** | Only for designs applied to physical articles in India. Screens and icons are generally not registrable there. | Paid | Usually not applicable. |

## If you still want to try a patent: an invention disclosure to take to a patent agent

This is the most technical part of the app. Its claimed effect is technical: fewer and cheaper AI calls, and AI output checked automatically before use. It is written as a disclosure, not as claims; the agent drafts the claims.

**Title (working):** System for generating a constraint-checked, cached study schedule from a language model, using a learner's recorded progress and an exam date.

1. **Problem.**
   - AI-written study plans can drop, repeat or reorder lessons, and can exceed the time left.
   - Making them on every page load costs money and quota, and gives a different plan each time.
2. **What the system does:**
   1. Records per-lesson status, including lessons the learner declares were studied elsewhere, so they are excluded.
   2. From the exam date, computes study days, a mock-exam buffer (21 days when 6+ weeks are left, 7 days when 2+ weeks are left), and a daily and weekly pace.
   3. Sends a model the structured facts: the remaining lessons in order, scores, reviews due and activity. It requests a JSON schema of weeks.
   4. **Validates** the answer deterministically. Every remaining lesson must appear exactly once, in course order, within the available weeks. Otherwise it falls back to an even-pace schedule.
   5. Stores the plan with a **goal key** (level | exam date | lessons studied before). The plan is reused until the key changes or the learner asks for a new one, so the model is called once per goal. The plan syncs across devices with a last-made-wins merge.
   6. Shows "this week", including lessons carried over from earlier weeks.
3. **Where it is in the code:**
   - `app/js/studyplan.js` (goalKey, validate, evenWeeks, make, weekOf);
   - `app/js/plan.js` (makePlan, paceWords);
   - `app/js/store.js` (lessonStatus "skipped", setKnown, setPlan, merge).
4. **Already public:** yes. Commit "Study goal: …" was pushed on 13 Dec 2026, so this exact version is prior art against a new filing in most countries. A US filing would have to be made within 12 months.
5. **Likely objections:**
   - an algorithm or computer programme per se (India s.3(k));
   - obvious over known AI prompting with output validation and caching.

## Recommendation

1. Don't spend money on a patent for the current features.
2. **Do** these, in this order:
   1. sort out the content licences (L-01, MinnaNoDS; L-03);
   2. keep copyright notices;
   3. do a trademark search;
   4. if the name is free, file a trademark for "Nihongo Michi" and the logo.
3. If you plan something genuinely new and technical later, keep it private and see a patent agent **before** publishing it.

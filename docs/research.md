# Research notes

What we found while planning the N5 course, and where it came from.

## 1. Minna no Nihongo Shokyu I (lessons 1–25)

- *Minna no Nihongo Shokyu I* (3A Corporation) has 25 lessons. Together they cover roughly the JLPT N5 range. Shokyu II (lessons 26–50) covers N4.
- Each lesson in the book has: vocabulary, sentence patterns, example sentences, a conversation, practice drills and review questions. Kanji are taught in a separate companion book.
- **Vocabulary:** lessons 1–25 introduce **1,052 words** (2nd edition, not counting words that only appear in the 1st edition). Lessons range from 17 words (L25) to 61 (L5, L11). Counts come from the open dataset [vitto4/MinnaNoDS](https://github.com/vitto4/MinnaNoDS).
- **Grammar:** we listed **134 grammar points** across the 25 lessons (see [n5-syllabus.md](n5-syllabus.md)). They follow the book's order. The explanations are written in our own words.
- **Kanji:** there has been no official JLPT kanji list since 2010, so N5 lists range from 79 to about 120. The current list most sites use (Jonathan Waller's) has 79, the old pre-2010 Level 4 list had 103, and many study sites teach 100–120. **We teach 120**: all 103 from both lists, plus 17 that show up very often in lessons 1–25 (曜, 朝, 昼, 物, 茶, 肉, 事, 館, 教, 方, 自, 家, 帰, 歩, 歌, 字, 屋). They're grouped by lesson topic (numbers with prices, days of the week, body parts in the lesson that describes people, and so on) and spread over all 25 lessons, 2–8 per lesson.

## 2. Official JLPT N5 format

These are the question types our lesson tests and the final mock exam should copy.

| Section | Time | 問題 (question type) | What it tests |
|---|---|---|---|
| Vocabulary (文字・語彙) | 20 min | 1 Kanji reading | choose the reading of an underlined kanji word |
| | | 2 Orthography | choose the kanji for a word written in hiragana |
| | | 3 Contextually-defined expressions | choose the word that fits the sentence |
| | | 4 Paraphrases | choose the sentence that means the same |
| Grammar & Reading (文法・読解) | 40 min | 1 Sentential grammar | choose the right grammar form or particle |
| | | 2 Sentence composition (★) | put 4 pieces in order; answer the ★ slot |
| | | 3 Text grammar | fill gaps in a short passage |
| | | 4 Short passages | ~80-character texts |
| | | 5 Mid-size passages | ~250-character texts |
| | | 6 Information retrieval | read a poster, schedule or notice |
| Listening (聴解) | 30 min | 1 Task-based | what will the person do next? |
| | | 2 Point comprehension | catch a specific detail |
| | | 3 Verbal expressions | what do you say in this situation? (picture) |
| | | 4 Quick response | choose the right reply |

**Scoring:** Language knowledge + reading is scored 0–120 and listening 0–60, for a total of 180. To pass you need **80/180 overall**, plus at least **38** on the first section and **19** on listening. All questions are multiple choice with 4 options.

## 3. How popular learning sites are structured

| Site | Unit of learning | Order | Review | Unlocking / gating | Assessment |
|---|---|---|---|---|---|
| **WaniKani** (kanji) | Levels of radicals → kanji → vocab | Simple parts first; each item builds on earlier ones | SRS with 9 stages: Apprentice 1–4 (4h, 8h, 1d, 2d), Guru 1–2 (1w, 2w), Master (1mo), Enlightened (4mo), Burned. A wrong answer moves the item back. | Kanji unlock once their parts reach "Guru"; the next level unlocks once most of the level's kanji reach Guru | Typed answers (meaning + reading) |
| **Bunpro** (grammar) | One grammar point (explanation + many example sentences) | By JLPT level, or following a textbook (Genki, Minna, etc.) | SRS; you type the missing grammar into a sentence; extra "cram" sessions | Free order, guided by the path | Typed cloze sentences |
| **Duolingo** | Path → units → short lessons | Fixed linear path | Mixed practice, mistakes reviewed later | Linear unlock; can test out of a unit | Many short exercise types; streaks, XP |
| **Marugoto / JF Standard** (Japan Foundation) | Topic lessons with *can-do* goals ("I can introduce myself") | By real-life topic | Classroom review | — | Can-do self-check after each lesson |

What learners like: short lessons, clear progress, typing the answer instead of only picking one, and seeing real example sentences.
What they complain about: review piles that grow too big when they skip days (WaniKani, Bunpro), and Duolingo's slow pace and lack of grammar explanations.

## 4. Learning-science principles we will build on

1. **Spaced repetition:** review each item just before you'd forget it.
2. **Retrieval practice:** make the learner recall the answer (type it), not just re-read it.
3. **Small chunks:** about 10–12 new words per sitting (we split each lesson's vocabulary into "parts").
4. **Recognition first, then recall:** multiple choice first, then typing.
5. **Interleaving:** mix vocab, grammar and kanji in practice and tests instead of drilling each in isolation.
6. **Immediate feedback with an explanation:** say *why* an answer is wrong.
7. **Mastery gating:** pass a lesson test before the next lesson is marked "ready", while still letting learners look ahead.
8. **Cumulative checkpoints:** every 5 lessons, test everything learned so far.
9. **Test in the real exam format**, so learners get used to the JLPT question types early.
10. **Can-do goals and visible progress** (Marugoto style) for motivation; cap daily reviews so the pile doesn't grow out of control.

## 5. Copyright — what we can and cannot use

- The vocabulary lists, translations, example sentences, conversations and exercises in *Minna no Nihongo* belong to **3A Corporation**. The MinnaNoDS author says the dataset is for non-commercial use, alongside the books. **We must not copy the book's sentences, conversations or exercises.**
- We follow the book's **lesson order and grammar sequence**, which is fine to do. We write **our own explanations, example sentences and questions**.
- We also must not reuse official JLPT questions. We write original questions in the JLPT *format*.
- Kanji readings and meanings come from **KANJIDIC** (© EDRDG, CC BY-SA 4.0) through [davidluzgouveia/kanji-data](https://github.com/davidluzgouveia/kanji-data) (MIT). These need attribution, see [ATTRIBUTION.md](../ATTRIBUTION.md).
- **Decision:** we follow the book's word list for each lesson, in the book's order, but take the English meanings from JMdict or write them ourselves. Made-up names from the book's stories are left out.

## Sources

- [vitto4/MinnaNoDS](https://github.com/vitto4/MinnaNoDS): Minna no Nihongo vocabulary by lesson (used here only to count words per lesson)
- [davidluzgouveia/kanji-data](https://github.com/davidluzgouveia/kanji-data): KANJIDIC + JLPT levels
- [JLPT official: test sections](https://jlpt.jp/e/guideline/testsections.html), [JLPT results & pass marks](https://jlpt.jp/e/guideline/results.html), [Wikibooks: About JLPT](https://en.wikibooks.org/wiki/JLPT_Guide/About_JLPT)
- [WaniKani: SRS stages](https://knowledge.wanikani.com/wanikani/srs-stages/)
- [Tofugu: Bunpro review](https://tofugu.com/reviews/bunpro)
- [3A Corporation: Minna no Nihongo structure](https://plus.3anet.co.jp/mnc/touser_en/)

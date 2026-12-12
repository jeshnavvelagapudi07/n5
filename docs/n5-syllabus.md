# N5 syllabus — lesson by lesson

Lessons follow the order of *Minna no Nihongo Shokyu I* (lessons 1–25). Grammar wording, goals and kanji placement are our own. Generated from `data/n5/lessons.json` by `tools/build_n5.py` — edit the script, not this file.

## Kanji: why 120?

There has been no official JLPT kanji list since 2010, so lists differ. We teach **120**:

- **79** from the current N5 list (Jonathan Waller / tanos.co.uk), used by most sites
- **+24** from the old Level 4 list (103 kanji in total)
- **+17** that appear very often in the vocabulary of lessons 1–25 (曜, 朝, 物, 茶, …)

Each kanji in `data/n5/kanji.json` has a `list` field (`core` / `old` / `extra`), so the site can label them.

| Lesson | Theme | Words (parts) | Grammar points | Kanji |
|---|---|---|---|---|
| 1 | Introductions | 41 (4) | 7 | 日本人学生先何名 |
| 2 | Things around you | 46 (4) | 7 | 一二三四五六七 |
| 3 | Places & prices | 49 (5) | 6 | 八九十百千万円 |
| 4 | Time & daily routine | 60 (5) | 6 | 時分半今朝昼 |
| 5 | Going places | 61 (6) | 6 | 午前後行来帰 |
| ✅ | **Checkpoint test: lessons 1–5** | | | |
| 6 | Actions & invitations | 55 (5) | 6 | 食飲見聞読書 |
| 7 | Giving, receiving & tools | 46 (4) | 5 | 月火水木金土曜 |
| 8 | Describing things | 60 (5) | 8 | 大小高安新古 |
| 9 | Likes, skills & reasons | 52 (5) | 5 | 語話字歌 |
| 10 | Where things are | 49 (5) | 5 | 上下中外右左 |
| ✅ | **Checkpoint test: lessons 6–10** | | | |
| 11 | Counting & duration | 61 (6) | 5 | 男女子年週 |
| 12 | Past & comparison | 53 (5) | 5 | 天気雨空多少 |
| 13 | Wants & purpose | 33 (3) | 5 | 買物店肉魚 |
| 14 | Te-form & requests | 46 (4) | 6 | 入出立休 |
| 15 | Permission & states | 24 (2) | 4 | 国東西南北 |
| ✅ | **Checkpoint test: lessons 11–15** | | | |
| 16 | Linking actions & descriptions | 58 (5) | 6 | 手足目口耳 |
| 17 | Nai-form & obligation | 35 (3) | 6 | 父母友家 |
| 18 | Dictionary form & ability | 30 (3) | 6 | 電車駅道 |
| 19 | Ta-form & experiences | 26 (3) | 5 | 山川長間 |
| 20 | Plain (casual) style | 22 (2) | 3 | 会社白 |
| ✅ | **Checkpoint test: lessons 16–20** | | | |
| 21 | Opinions & quoting | 51 (5) | 7 | 言方 |
| 22 | Noun-modifying clauses | 31 (3) | 3 | 花茶 |
| 23 | When & natural results | 28 (3) | 5 | 歩毎校 |
| 24 | Giving & receiving favors | 18 (2) | 3 | 教館屋 |
| 25 | Conditionals & concession | 17 (2) | 4 | 自事 |
| ✅ | **Checkpoint test: lessons 21–25** | | | |

Totals: 1052 words, 134 grammar points, 120 kanji.

## Lesson 1 — Introductions

**Can-do:** Introduce yourself: name, country, job, age.

**Vocabulary:** 41 words in 4 parts

**Grammar:**

1. `N1 は N2 です` — N1 is N2 (topic + polite statement)
2. `N1 は N2 じゃ（では）ありません` — N1 is not N2
3. `…か` — turning a sentence into a yes/no question
4. `N も` — also / too
5. `N1 の N2` — N2 belonging to / of N1 (affiliation)
6. `～さん／～ちゃん／～じん` — name suffixes; nationality
7. `なんさい／おいくつ` — asking age

**Kanji:** 日 (day, sun)、本 (book, present)、人 (person)、学 (study, learning)、生 (life, genuine)、先 (before, ahead)、何 (what)、名 (name, noted)

## Lesson 2 — Things around you

**Can-do:** Ask what something is and whose it is.

**Vocabulary:** 46 words in 4 parts

**Grammar:**

1. `これ／それ／あれ` — this / that / that over there (pronouns)
2. `この／その／あの N` — this / that N (before a noun)
3. `そうです／そうじゃありません` — short yes/no answers
4. `S1 か、S2 か` — choice question: A or B?
5. `N1 の N2 (about / owner)` — a book ABOUT…, the bag OF…
6. `N の (pronoun)` — the one belonging to N
7. `そうですか` — I see (acknowledging new info)

**Kanji:** 一 (one)、二 (two)、三 (three)、四 (four)、五 (five)、六 (six)、七 (seven)

## Lesson 3 — Places & prices

**Can-do:** Ask where places are and how much things cost.

**Vocabulary:** 49 words in 5 parts

**Grammar:**

1. `ここ／そこ／あそこ／こちら…` — place words, polite direction words
2. `N は 場所 です` — N is at (place)
3. `どこ／どちら` — where / which way (polite)
4. `N1 の N2 (origin / maker)` — a Japanese car, a watch made by…
5. `いくら` — how much (price)
6. `お～` — polite prefix

**Kanji:** 八 (eight)、九 (nine)、十 (ten)、百 (hundred)、千 (thousand)、万 (ten thousand, 10,000)、円 (circle, yen)

## Lesson 4 — Time & daily routine

**Can-do:** Tell the time and describe your daily schedule.

**Vocabulary:** 60 words in 5 parts

**Grammar:**

1. `いま ～じ ～ふん です` — telling the time
2. `V ます／ません／ました／ませんでした` — polite verb: present, negative, past, past negative
3. `N(time) に V` — at (a specific time)
4. `N1 から N2 まで` — from N1 until N2
5. `N1 と N2` — N1 and N2 (listing nouns)
6. `～ね` — sentence ending seeking agreement

**Kanji:** 時 (time, hour)、分 (part, minute of time)、半 (half, middle)、今 (now)、朝 (morning, dynasty)、昼 (daytime, noon)

## Lesson 5 — Going places

**Can-do:** Say where, when, how and with whom you go.

**Vocabulary:** 61 words in 6 parts

**Grammar:**

1. `N(place) へ 行きます／来ます／帰ります` — go / come / return to
2. `どこ[へ]も 行きません` — not going anywhere (question word + も + negative)
3. `N(vehicle) で 行きます` — by (means of transport)
4. `N(person) と V` — together with someone
5. `いつ` — when
6. `～よ` — sentence ending: telling new info

**Kanji:** 午 (noon, sign of the horse)、前 (in front, before)、後 (behind, back)、行 (going, journey)、来 (come, due)、帰 (homecoming, arrive at)

## Lesson 6 — Actions & invitations

**Can-do:** Talk about what you do and invite someone.

**Vocabulary:** 55 words in 5 parts

**Grammar:**

1. `N を V` — object marker
2. `N を します` — do (sport, homework, …)
3. `なに を しますか` — what do you do?
4. `N(place) で V` — where an action happens
5. `V ませんか` — won't you…? (invitation)
6. `V ましょう` — let's…

**Kanji:** 食 (eat, food)、飲 (drink, smoke)、見 (see, hopes)、聞 (hear, ask)、読 (read)、書 (write)

## Lesson 7 — Giving, receiving & tools

**Can-do:** Talk about gifts and how you do things.

**Vocabulary:** 46 words in 4 parts

**Grammar:**

1. `N(tool/means) で V` — with / by means of
2. `「word」は ～語 で なんですか` — how do you say … in (language)?
3. `N(person) に あげます／かします／おしえます` — give / lend / teach TO someone
4. `N(person) に／から もらいます／かります／ならいます` — receive / borrow / learn FROM someone
5. `もう V ました` — already did

**Kanji:** 月 (month, moon)、火 (fire)、水 (water)、木 (tree, wood)、金 (gold)、土 (soil, earth)、曜 (weekday)

## Lesson 8 — Describing things

**Can-do:** Describe people, places and things with adjectives.

**Vocabulary:** 60 words in 5 parts

**Grammar:**

1. `N は な-adj [な] です` — na-adjective predicate
2. `N は い-adj です` — i-adjective predicate
3. `じゃありません／～くないです` — adjective negatives
4. `な-adj な N／い-adj N` — adjective before a noun
5. `とても／あまり (+neg.)` — very / not very
6. `N は どうですか／どんな N` — how is…? / what kind of N?
7. `S1 が、S2` — but (contrast)
8. `どれ` — which one (of three or more)

**Kanji:** 大 (large, big)、小 (little, small)、高 (tall, high)、安 (relax, cheap)、新 (new)、古 (old)

## Lesson 9 — Likes, skills & reasons

**Can-do:** Say what you like, what you can do, and why.

**Vocabulary:** 52 words in 5 parts

**Grammar:**

1. `N が あります／わかります` — have / understand
2. `N が すき／きらい／じょうず／へた です` — like / dislike / good at / bad at
3. `よく／だいたい／たくさん／すこし／あまり／ぜんぜん` — degree & quantity adverbs
4. `S1 から、S2` — because S1, S2
5. `どうして` — why

**Kanji:** 語 (word, speech)、話 (tale, talk)、字 (character, letter)、歌 (song, sing)

## Lesson 10 — Where things are

**Can-do:** Say where people and things are located.

**Vocabulary:** 49 words in 5 parts

**Grammar:**

1. `N が あります／います` — there is (thing / living being)
2. `場所 に N が あります／います` — at (place) there is N
3. `N は 場所 に あります／います` — N is at (place)
4. `N1 の 上／下／前／うしろ／中／となり…` — position words
5. `N1 や N2 [など]` — N1, N2 and so on (non-exhaustive list)

**Kanji:** 上 (above, up)、下 (below, down)、中 (in, inside)、外 (outside)、右 (right)、左 (left)

## Lesson 11 — Counting & duration

**Can-do:** Count things and people, say how long something takes.

**Vocabulary:** 61 words in 6 parts

**Grammar:**

1. `～つ／～人／～だい／～まい／～かい` — counters
2. `quantity + V` — position of quantities in a sentence
3. `期間 に ～回 V` — frequency: …times per period
4. `quantity だけ／N だけ` — only
5. `～かかります` — it takes (time / money)

**Kanji:** 男 (male)、女 (woman, female)、子 (child, sign of the rat)、年 (year, counter for years)、週 (week)

## Lesson 12 — Past & comparison

**Can-do:** Talk about the past and compare things.

**Vocabulary:** 53 words in 5 parts

**Grammar:**

1. `N／な-adj でした・じゃありませんでした` — past of nouns / na-adjectives
2. `い-adj かったです・くなかったです` — past of i-adjectives
3. `N1 は N2 より adj です` — N1 is more … than N2
4. `N1 と N2 と どちらが adj ですか／N1 の ほうが` — which is more…? / N1 is
5. `N[の 中] で なに／どこ／だれ／いつ が いちばん adj ですか` — superlative: the most…

**Kanji:** 天 (heavens, sky)、気 (spirit, mind)、雨 (rain)、空 (empty, sky)、多 (many, frequent)、少 (few, little)

## Lesson 13 — Wants & purpose

**Can-do:** Say what you want and the purpose of going somewhere.

**Vocabulary:** 33 words in 3 parts

**Grammar:**

1. `N が ほしいです` — I want (a thing)
2. `V(ます-stem) たいです` — I want to do
3. `場所 へ V(stem)／N に 行きます` — go somewhere in order to…
4. `どこか／なにか` — somewhere / something
5. `ご～` — polite prefix

**Kanji:** 買 (buy)、物 (thing, object)、店 (store, shop)、肉 (meat)、魚 (fish)

## Lesson 14 — Te-form & requests

**Can-do:** Make requests, offer help, describe ongoing actions.

**Vocabulary:** 46 words in 4 parts

**Grammar:**

1. `Verb groups I / II / III` — how verbs are classified
2. `V て-form` — how to build the て-form
3. `V て ください` — please do…
4. `V て います (progressive)` — is doing…
5. `V ましょうか` — shall I…? (offer)
6. `N が V (natural phenomena)` — describing what you see/hear

**Kanji:** 入 (enter, insert)、出 (exit, leave)、立 (stand up, rise)、休 (rest, day off)

## Lesson 15 — Permission & states

**Can-do:** Ask permission, state rules, talk about your situation.

**Vocabulary:** 24 words in 2 parts

**Grammar:**

1. `V て も いいですか` — may I…?
2. `V て は いけません` — you must not…
3. `V て います (state / habit / job)` — result state, habitual, occupation
4. `しって います／すんで います` — know / live (state verbs)

**Kanji:** 国 (country)、東 (east)、西 (west, spain)、南 (south)、北 (north)

## Lesson 16 — Linking actions & descriptions

**Can-do:** Describe a sequence of actions and describe people.

**Vocabulary:** 58 words in 5 parts

**Grammar:**

1. `V1 て、V2 て、～` — sequence of actions
2. `い-adj (～くて)、～` — linking i-adjectives
3. `N／な-adj で、～` — linking nouns / na-adjectives
4. `V1 て から、V2` — after doing V1
5. `N1 は N2 が adj` — N1 has an adj N2 (e.g. tall, long hair)
6. `どうやって／どの N` — how (method) / which N

**Kanji:** 手 (hand)、足 (leg, foot)、目 (eye, class)、口 (mouth)、耳 (ear)

## Lesson 17 — Nai-form & obligation

**Can-do:** Say what you must and don't have to do.

**Vocabulary:** 35 words in 3 parts

**Grammar:**

1. `V ない-form` — how to build the plain negative
2. `V ないで ください` — please don't…
3. `V なければ なりません` — must…
4. `V なくても いいです` — don't have to…
5. `N(object) は (topic)` — making the object the topic
6. `N(time) までに V` — by (deadline)

**Kanji:** 父 (father)、母 (mother)、友 (friend)、家 (house, home)

## Lesson 18 — Dictionary form & ability

**Can-do:** Talk about abilities and hobbies; say what you do before something.

**Vocabulary:** 30 words in 3 parts

**Grammar:**

1. `V dictionary form` — how to build the plain present
2. `N／V る こと が できます` — can do
3. `しゅみ は V る こと です` — my hobby is …ing
4. `V1 る／N の／quantity まえに、V2` — before…
5. `なかなか (+neg.)` — not easily
6. `ぜひ` — by all means

**Kanji:** 電 (electricity)、車 (car)、駅 (station)、道 (road-way, street)

## Lesson 19 — Ta-form & experiences

**Can-do:** Talk about past experiences and list activities.

**Vocabulary:** 26 words in 3 parts

**Grammar:**

1. `V た-form` — how to build the plain past
2. `V た こと が あります` — have done before (experience)
3. `V たり、V たり します` — do things like A and B
4. `い-adj (～く)／な-adj に／N に なります` — become
5. `そうですね` — yes, let me see (agreeing / thinking)

**Kanji:** 山 (mountain)、川 (stream, river)、長 (long, leader)、間 (interval, space)

## Lesson 20 — Plain (casual) style

**Can-do:** Speak casually with friends and family.

**Vocabulary:** 22 words in 2 parts

**Grammar:**

1. `普通体 (plain style)` — polite vs plain forms for all word types
2. `Plain-style conversation` — dropping particles, question intonation, うん／ううん
3. `～けど` — but (casual)

**Kanji:** 会 (meeting, meet)、社 (company, firm)、白 (white)

## Lesson 21 — Opinions & quoting

**Can-do:** Give opinions and report what someone said.

**Vocabulary:** 51 words in 5 parts

**Grammar:**

1. `plain と おもいます` — I think that…
2. `「…」／plain と いいます` — say that… (quoting)
3. `plain でしょう？` — …right? (seeking confirmation)
4. `N1(place) で N2 が あります` — (event) takes place at
5. `N(occasion) で` — at / during (an occasion)
6. `N でも V` — or something (suggestion)
7. `V ないと…` — I have to… (casual)

**Kanji:** 言 (say, word)、方 (direction, person)

## Lesson 22 — Noun-modifying clauses

**Can-do:** Describe people and things with whole clauses.

**Vocabulary:** 31 words in 3 parts

**Grammar:**

1. `Clause (plain form) + N` — relative clauses: the person who…
2. `V る 時間／約束／用事 が あります` — have time / plans to…
3. `Clause が の (subject in clause)` — subject marker inside a modifying clause

**Kanji:** 花 (flower)、茶 (tea)

## Lesson 23 — When & natural results

**Can-do:** Say when something happens and what happens if…

**Vocabulary:** 28 words in 3 parts

**Grammar:**

1. `V る／V ない／adj／N の とき、～` — when…
2. `V る とき vs V た とき` — timing nuance of とき
3. `V る と、～` — whenever / if (natural consequence)
4. `N が adj／V` — describing states
5. `N(place) を V (movement)` — cross / walk along a place

**Kanji:** 歩 (walk, counter for steps)、毎 (every)、校 (exam, school)

## Lesson 24 — Giving & receiving favors

**Can-do:** Talk about favors done for you and for others.

**Vocabulary:** 18 words in 2 parts

**Grammar:**

1. `くれます` — someone gives (to me)
2. `V て あげます／もらいます／くれます` — do a favor / receive a favor
3. `N(person) が V` — who did it (subject focus)

**Kanji:** 教 (teach, faith)、館 (building, mansion)、屋 (roof, house)

## Lesson 25 — Conditionals & concession

**Can-do:** Talk about conditions and "even if".

**Vocabulary:** 17 words in 2 parts

**Grammar:**

1. `plain past ら、～ (たら)` — if… (conditional)
2. `V たら、～` — when / after… (completed)
3. `V て も／い-adj くても／な-adj・N でも` — even if…
4. `もし／いくら` — if (emphasis) / no matter how

**Kanji:** 自 (oneself)、事 (matter, thing)

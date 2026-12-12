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
| 1 | Introductions | 37 (4) | 7 | 日本人学生先何名 |
| 2 | Things around you | 46 (4) | 7 | 一二三四五六七 |
| 3 | Places & prices | 49 (5) | 6 | 八九十百千万円 |
| 4 | Time & daily routine | 56 (5) | 6 | 時分半今朝昼 |
| 5 | Going places | 61 (6) | 6 | 午前後行来帰 |
| ✅ | **Checkpoint test: lessons 1–5** | | | |
| 6 | Actions & invitations | 51 (5) | 6 | 食飲見聞読書 |
| 7 | Giving, receiving & tools | 46 (4) | 5 | 月火水木金土曜 |
| 8 | Describing things | 60 (5) | 8 | 大小高安新古 |
| 9 | Likes, skills & reasons | 52 (5) | 5 | 語話字歌 |
| 10 | Where things are | 48 (4) | 5 | 上下中外右左 |
| ✅ | **Checkpoint test: lessons 6–10** | | | |
| 11 | Counting & duration | 61 (6) | 5 | 男女子年週 |
| 12 | Past & comparison | 51 (5) | 5 | 天気雨空多少 |
| 13 | Wants & purpose | 31 (3) | 5 | 買物店肉魚 |
| 14 | Te-form & requests | 45 (4) | 6 | 入出立休 |
| 15 | Permission & states | 23 (2) | 4 | 国東西南北 |
| ✅ | **Checkpoint test: lessons 11–15** | | | |
| 16 | Linking actions & descriptions | 57 (5) | 6 | 手足目口耳 |
| 17 | Nai-form & obligation | 35 (3) | 6 | 父母友家 |
| 18 | Dictionary form & ability | 30 (3) | 6 | 電車駅道 |
| 19 | Ta-form & experiences | 26 (3) | 5 | 山川長間 |
| 20 | Plain (casual) style | 22 (2) | 3 | 会社白 |
| ✅ | **Checkpoint test: lessons 16–20** | | | |
| 21 | Opinions & quoting | 50 (5) | 7 | 言方 |
| 22 | Noun-modifying clauses | 30 (3) | 3 | 花茶 |
| 23 | When & natural results | 25 (3) | 5 | 歩毎校 |
| 24 | Giving & receiving favors | 18 (2) | 3 | 教館屋 |
| 25 | Conditionals & concession | 17 (2) | 4 | 自事 |
| ✅ | **Checkpoint test: lessons 21–25** | | | |

Totals: 1027 words, 134 grammar points, 120 kanji.

## Lesson 1 — Introductions

**Can-do:** Introduce yourself: name, country, job, age.

**Vocabulary:** 37 words in 4 parts

**Grammar:**

1. `N1 は N2 です` — N1 is N2
2. `N1 は N2 じゃ（では）ありません` — N1 is not N2
3. `S か` — Making a question
4. `N も` — N also / too
5. `N1 の N2` — N2 of / at N1
6. `～さん／～ちゃん／～じん` — Name suffixes and nationality
7. `なんさい／おいくつ` — Asking someone's age

**Kanji:** 日 (day, sun)、本 (book, present)、人 (person)、学 (study, learning)、生 (life, genuine)、先 (before, ahead)、何 (what)、名 (name, noted)

## Lesson 2 — Things around you

**Can-do:** Ask what something is and whose it is.

**Vocabulary:** 46 words in 4 parts

**Grammar:**

1. `これ／それ／あれ` — this / that / that over there
2. `この／その／あの N` — this N / that N
3. `そうです／そうじゃ ありません` — Short yes / no answers
4. `S1 か、S2 か` — Choice question: A or B?
5. `N1 の N2（about / owner）` — N2 about N1 / N1's N2
6. `N の（= N's one）` — Mine, yours, Tanaka's
7. `そうですか` — I see

**Kanji:** 一 (one)、二 (two)、三 (three)、四 (four)、五 (five)、六 (six)、七 (seven)

## Lesson 3 — Places & prices

**Can-do:** Ask where places are and how much things cost.

**Vocabulary:** 49 words in 5 parts

**Grammar:**

1. `ここ／そこ／あそこ／こちら／そちら／あちら` — here / there / over there
2. `N は 場所 です` — N is at (place)
3. `どこ／どちら` — where / which way
4. `N1 の N2（origin / maker）` — Made in / made by
5. `いくら` — How much?
6. `お～` — Polite prefix お

**Kanji:** 八 (eight)、九 (nine)、十 (ten)、百 (hundred)、千 (thousand)、万 (ten thousand, 10,000)、円 (circle, yen)

## Lesson 4 — Time & daily routine

**Can-do:** Tell the time and describe your daily schedule.

**Vocabulary:** 56 words in 5 parts

**Grammar:**

1. `今 ～時 ～分 です` — Telling the time
2. `V ます／ません／ました／ませんでした` — Polite verb forms
3. `N（time）に V` — at (a time)
4. `N1 から N2 まで` — from N1 to N2
5. `N1 と N2` — N1 and N2
6. `～ね` — …isn't it? / …right?

**Kanji:** 時 (time, hour)、分 (part, minute of time)、半 (half, middle)、今 (now)、朝 (morning, dynasty)、昼 (daytime, noon)

## Lesson 5 — Going places

**Can-do:** Say where, when, how and with whom you go.

**Vocabulary:** 61 words in 6 parts

**Grammar:**

1. `N（place）へ 行きます／来ます／帰ります` — go / come / return to a place
2. `どこ[へ]も 行きません` — not … anywhere
3. `N（vehicle）で 行きます` — by (means of transport)
4. `N（person）と V` — with (someone)
5. `いつ` — when?
6. `～よ` — telling someone something new

**Kanji:** 午 (noon, sign of the horse)、前 (in front, before)、後 (behind, back)、行 (going, journey)、来 (come, due)、帰 (homecoming, arrive at)

## Lesson 6 — Actions & invitations

**Can-do:** Talk about what you do and invite someone.

**Vocabulary:** 51 words in 5 parts

**Grammar:**

1. `N を V` — Object marker を
2. `N を します` — do (a sport, game, homework…)
3. `何を しますか` — What do you do?
4. `N（place）で V` — at / in (place of action)
5. `V ませんか` — Won't you…? (invitation)
6. `V ましょう` — Let's…

**Kanji:** 食 (eat, food)、飲 (drink, smoke)、見 (see, hopes)、聞 (hear, ask)、読 (read)、書 (write)

## Lesson 7 — Giving, receiving & tools

**Can-do:** Talk about gifts and how you do things.

**Vocabulary:** 46 words in 4 parts

**Grammar:**

1. `N（tool / means）で V` — with / by means of
2. `「word」は ～語で 何ですか` — How do you say … in (language)?
3. `N（person）に あげます／貸します／教えます` — give / lend / teach TO someone
4. `N（person）に／から もらいます／借ります／習います` — receive / borrow / learn FROM someone
5. `もう V ました` — already did

**Kanji:** 月 (month, moon)、火 (fire)、水 (water)、木 (tree, wood)、金 (gold)、土 (soil, earth)、曜 (weekday)

## Lesson 8 — Describing things

**Can-do:** Describe people, places and things with adjectives.

**Vocabulary:** 60 words in 5 parts

**Grammar:**

1. `N は な-adj です` — na-adjectives as the predicate
2. `N は い-adj です` — i-adjectives as the predicate
3. `～じゃ ありません／～くないです` — Adjective negatives
4. `な-adj な N／い-adj N` — Adjective + noun
5. `とても／あまり` — very / not very
6. `N は どうですか／どんな N` — How is…? / What kind of…?
7. `S1 が、S2` — …, but …
8. `どれ` — which one?

**Kanji:** 大 (large, big)、小 (little, small)、高 (tall, high)、安 (relax, cheap)、新 (new)、古 (old)

## Lesson 9 — Likes, skills & reasons

**Can-do:** Say what you like, what you can do, and why.

**Vocabulary:** 52 words in 5 parts

**Grammar:**

1. `N が あります／わかります` — have / understand
2. `N が 好き／嫌い／上手／下手 です` — like / dislike / good at / bad at
3. `よく／だいたい／たくさん／少し／あまり／全然` — How well / how much
4. `S1 から、S2` — because S1, S2
5. `どうして` — why?

**Kanji:** 語 (word, speech)、話 (tale, talk)、字 (character, letter)、歌 (song, sing)

## Lesson 10 — Where things are

**Can-do:** Say where people and things are located.

**Vocabulary:** 48 words in 4 parts

**Grammar:**

1. `N が あります／います` — there is / there are
2. `場所 に N が あります／います` — In (place) there is N
3. `N は 場所 に あります／います` — N is in (place)
4. `N1 の 上／下／前／後ろ／中／外／右／左／隣／近く／間` — Position words
5. `N1 や N2［など］` — N1, N2 and so on

**Kanji:** 上 (above, up)、下 (below, down)、中 (in, inside)、外 (outside)、右 (right)、左 (left)

## Lesson 11 — Counting & duration

**Can-do:** Count things and people, say how long something takes.

**Vocabulary:** 61 words in 6 parts

**Grammar:**

1. `～つ／～人／～台／～枚／～回` — Counters
2. `quantity + V` — Where the number goes
3. `期間 に ～回 V` — …times per (period)
4. `quantity だけ／N だけ` — only
5. `～かかります` — It takes (time / money)

**Kanji:** 男 (male)、女 (woman, female)、子 (child, sign of the rat)、年 (year, counter for years)、週 (week)

## Lesson 12 — Past & comparison

**Can-do:** Talk about the past and compare things.

**Vocabulary:** 51 words in 5 parts

**Grammar:**

1. `N／な-adj でした・じゃ ありませんでした` — Past of nouns and na-adjectives
2. `い-adj かったです・くなかったです` — Past of i-adjectives
3. `N1 は N2 より adj です` — N1 is more … than N2
4. `N1 と N2 と どちらが adj ですか／N1 の ほうが` — Which is more…? (two things)
5. `N［の 中］で 何／どこ／だれ／いつ が いちばん adj ですか` — The most … (three or more)

**Kanji:** 天 (heavens, sky)、気 (spirit, mind)、雨 (rain)、空 (empty, sky)、多 (many, frequent)、少 (few, little)

## Lesson 13 — Wants & purpose

**Can-do:** Say what you want and the purpose of going somewhere.

**Vocabulary:** 31 words in 3 parts

**Grammar:**

1. `N が 欲しいです` — I want (something)
2. `V（ます-stem）たいです` — I want to (do)
3. `場所 へ V（ます-stem）／N に 行きます` — go somewhere to do something
4. `どこか／何か` — somewhere / something
5. `ご～` — Polite prefix ご

**Kanji:** 買 (buy)、物 (thing, object)、店 (store, shop)、肉 (meat)、魚 (fish)

## Lesson 14 — Te-form & requests

**Can-do:** Make requests, offer help, describe ongoing actions.

**Vocabulary:** 45 words in 4 parts

**Grammar:**

1. `Verb groups I・II・III` — The three verb groups
2. `V て-form` — Making the て-form
3. `V て ください` — Please do…
4. `V て います（progressive）` — is doing…
5. `V ましょうか` — Shall I…? (offer)
6. `N が V（natural phenomena）` — Describing what you see or hear

**Kanji:** 入 (enter, insert)、出 (exit, leave)、立 (stand up, rise)、休 (rest, day off)

## Lesson 15 — Permission & states

**Can-do:** Ask permission, state rules, talk about your situation.

**Vocabulary:** 23 words in 2 parts

**Grammar:**

1. `V て も いいですか` — May I…?
2. `V て は いけません` — You must not…
3. `V て います（state / habit / job）` — Result states, habits and jobs
4. `知って います／住んで います` — know / live (somewhere)

**Kanji:** 国 (country)、東 (east)、西 (west, spain)、南 (south)、北 (north)

## Lesson 16 — Linking actions & descriptions

**Can-do:** Describe a sequence of actions and describe people.

**Vocabulary:** 57 words in 5 parts

**Grammar:**

1. `V1 て、V2 て、～` — Doing things in sequence
2. `い-adj（～くて）、～` — Linking i-adjectives
3. `N／な-adj で、～` — Linking nouns and na-adjectives
4. `V1 て から、V2` — After doing V1, V2
5. `N1 は N2 が adj` — N1 has (adj) N2
6. `どうやって／どの N` — How (by what method)? / Which N?

**Kanji:** 手 (hand)、足 (leg, foot)、目 (eye, class)、口 (mouth)、耳 (ear)

## Lesson 17 — Nai-form & obligation

**Can-do:** Say what you must and don't have to do.

**Vocabulary:** 35 words in 3 parts

**Grammar:**

1. `V ない-form` — Making the ない-form
2. `V ないで ください` — Please don't…
3. `V なければ なりません` — must…
4. `V なくても いいです` — don't have to…
5. `N（object）は` — Making the object the topic
6. `N（time）までに V` — by (a deadline)

**Kanji:** 父 (father)、母 (mother)、友 (friend)、家 (house, home)

## Lesson 18 — Dictionary form & ability

**Can-do:** Talk about abilities and hobbies; say what you do before something.

**Vocabulary:** 30 words in 3 parts

**Grammar:**

1. `V dictionary form` — Making the dictionary form
2. `N／V る こと が できます` — can (do)
3. `趣味は V る こと です` — My hobby is …ing
4. `V1 る／N の／quantity まえに、V2` — before…
5. `なかなか（＋ negative）` — not easily / hardly
6. `ぜひ` — by all means / really want to

**Kanji:** 電 (electricity)、車 (car)、駅 (station)、道 (road-way, street)

## Lesson 19 — Ta-form & experiences

**Can-do:** Talk about past experiences and list activities.

**Vocabulary:** 26 words in 3 parts

**Grammar:**

1. `V た-form` — Making the た-form
2. `V た こと が あります` — have done (experience)
3. `V たり、V たり します` — do things like A and B
4. `い-adj（～く）／な-adj に／N に なります` — become
5. `そうですね` — Agreeing / taking a moment to think

**Kanji:** 山 (mountain)、川 (stream, river)、長 (long, leader)、間 (interval, space)

## Lesson 20 — Plain (casual) style

**Can-do:** Speak casually with friends and family.

**Vocabulary:** 22 words in 2 parts

**Grammar:**

1. `普通体（plain style）` — Polite style vs plain style
2. `Plain-style conversation` — Talking casually
3. `～けど` — …but (casual)

**Kanji:** 会 (meeting, meet)、社 (company, firm)、白 (white)

## Lesson 21 — Opinions & quoting

**Can-do:** Give opinions and report what someone said.

**Vocabulary:** 50 words in 5 parts

**Grammar:**

1. `plain と 思います` — I think that…
2. `「…」／plain と 言います` — say that… (quoting)
3. `plain でしょう？` — …, right? (checking)
4. `N1（place）で N2 が あります` — (an event) takes place at…
5. `N（occasion）で` — at / during (an occasion)
6. `N でも V` — …or something
7. `V ないと…` — I have to… (casual)

**Kanji:** 言 (say, word)、方 (direction, person)

## Lesson 22 — Noun-modifying clauses

**Can-do:** Describe people and things with whole clauses.

**Vocabulary:** 30 words in 3 parts

**Grammar:**

1. `Clause（plain form）+ N` — Describing a noun with a clause
2. `V る 時間／約束／用事 が あります` — have time / an appointment to…
3. `N が V + N（subject inside a clause）` — Subjects inside describing clauses take が

**Kanji:** 花 (flower)、茶 (tea)

## Lesson 23 — When & natural results

**Can-do:** Say when something happens and what happens if…

**Vocabulary:** 25 words in 3 parts

**Grammar:**

1. `V る／V ない／adj／N の とき、～` — when…
2. `V る とき vs V た とき` — Before or after?
3. `V る と、～` — whenever / if (natural result)
4. `N が adj／V（in とき・と clauses）` — Subjects in とき and と clauses take が
5. `N（place）を V（movement）` — cross / walk along / pass through

**Kanji:** 歩 (walk, counter for steps)、毎 (every)、校 (exam, school)

## Lesson 24 — Giving & receiving favors

**Can-do:** Talk about favors done for you and for others.

**Vocabulary:** 18 words in 2 parts

**Grammar:**

1. `くれます` — someone gives (to me / us)
2. `V て あげます／もらいます／くれます` — Doing favors
3. `N（person）が V` — Who did it? (subject focus)

**Kanji:** 教 (teach, faith)、館 (building, mansion)、屋 (roof, house)

## Lesson 25 — Conditionals & concession

**Can-do:** Talk about conditions and "even if".

**Vocabulary:** 17 words in 2 parts

**Grammar:**

1. `plain past ら、～（たら）` — if… (conditional)
2. `V たら、～（when / after）` — when / after … (certain to happen)
3. `V て も／い-adj くても／な-adj・N でも` — even if…
4. `もし／いくら` — if (emphasis) / no matter how

**Kanji:** 自 (oneself)、事 (matter, thing)

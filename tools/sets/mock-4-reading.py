"""Source for data/n5/reading/mock-4.json (original content). Run: python3 -I tools/sets/mock-4-reading.py
Each passage: lines of (kanji text, kana text, English). Answers are listed first; check_sets.py --shuffle mixes them."""
import json, pathlib

passages = []
def P(kind, title, lines, questions):
    passages.append({"type": kind, "title": title, "text": [l[0] for l in lines], "kana": [l[1] for l in lines], "en": [l[2] for l in lines],
                     "questions": [{"q": q, "choices": c, "answer": 0, "why": w} for q, c, w in questions]})

P("text-grammar", "国の 友達への 手紙", [
    ("お元気ですか。わたしは 今 東京［１］ 日本語を 勉強して います。", "おげんきですか。わたしは いま とうきょう［１］ にほんごを べんきょうして います。", "How are you? I'm studying Japanese in Tokyo now."),
    ("学校は 家［２］ 歩いて 15分です。", "がっこうは いえ［２］ あるいて じゅうごふんです。", "The school is a 15-minute walk from home."),
    ("クラスには いろいろな 国の 学生［３］ います。", "クラスには いろいろな くにの がくせい［３］ います。", "There are students from many countries in my class."),
    ("日本語は 難しいですが、［４］。", "にほんごは むずかしいですが、［４］。", "Japanese is hard, but it's interesting."),
    ("夏休みに 会い［５］ 来て ください。", "なつやすみに あい［５］ きて ください。", "Please come to see me in the summer holidays."),
], [
    ("［１］", ["で", "に", "を", "へ"], "Place of an action: 東京で 勉強して います."),
    ("［２］", ["から", "まで", "に", "で"], "Distance from home: 家から."),
    ("［３］", ["が", "を", "で", "へ"], "Existence: 学生が います."),
    ("［４］", ["おもしろいです", "つまらないです", "簡単です", "難しくないです"], "が (but) contrasts: hard, but interesting."),
    ("［５］", ["に", "で", "を", "が"], "Purpose with 来ます: 会いに 来て ください."),
])
P("short", "店の お知らせ", [
    ("さくらパン", "さくらパン", "Sakura Bakery"),
    ("あしたから 1週間、店が 新しく なりますから、休みます。", "あしたから いっしゅうかん、みせが あたらしく なりますから、やすみます。", "From tomorrow we will be closed for a week while the shop is renovated."),
    ("来週の 土曜日から また 開きます。", "らいしゅうの どようびから また あきます。", "We open again from next Saturday."),
], [
    ("店は どうして 休みますか。", ["店が 新しく なりますから", "パンが ありませんから", "店の 人が 病気ですから", "土曜日ですから"], "店が 新しく なりますから、休みます."),
])
P("short", "先生への メール", [
    ("鈴木先生", "すずきせんせい", "Dear Ms Suzuki,"),
    ("きょうは 頭が 痛いですから、学校を 休みます。", "きょうは あたまが いたいですから、がっこうを やすみます。", "I have a headache today, so I'll be absent from school."),
    ("きのうの 宿題は 友達に 渡しました。", "きのうの しゅくだいは ともだちに わたしました。", "I gave yesterday's homework to a friend."),
    ("ワン", "ワン", "Wang"),
], [
    ("ワンさんの 宿題は 今 どこに ありますか。", ["友達の ところ", "ワンさんの 家", "先生の 机の 上", "学校の 図書館"], "宿題は 友達に 渡しました."),
])
P("short", "わたしの 町の 公園", [
    ("家の 近くに 大きい 公園が あります。", "いえの ちかくに おおきい こうえんが あります。", "There is a big park near my home."),
    ("春は 桜が きれいですから、人が とても 多いです。", "はるは さくらが きれいですから、ひとが とても おおいです。", "In spring the cherry blossoms are pretty, so it's very crowded."),
    ("わたしは 人が 少ない 秋の 公園が いちばん 好きです。", "わたしは ひとが すくない あきの こうえんが いちばん すきです。", "I like the park best in autumn, when there are few people."),
], [
    ("この 人は いつの 公園が いちばん 好きですか。", ["秋", "春", "夏", "冬"], "人が 少ない 秋の 公園が いちばん 好きです."),
])
P("mid", "日本の お正月", [
    ("去年の 12月、わたしは 日本人の 友達の 家へ 行きました。", "きょねんの じゅうにがつ、わたしは にほんじんの ともだちの いえへ いきました。", "Last December I went to my Japanese friend's home."),
    ("友達の 家族と いっしょに お正月を しました。", "ともだちの かぞくと いっしょに おしょうがつを しました。", "I spent New Year with her family."),
    ("1月1日の 朝、みんなで 特別な 料理を 食べました。とても おいしかったです。", "いちがつ ついたちの あさ、みんなで とくべつな りょうりを たべました。とても おいしかったです。", "On the morning of 1 January we all ate special food. It was delicious."),
    ("それから、近くの 神社へ 行きました。人が 多くて、30分 待ちました。", "それから、ちかくの じんじゃへ いきました。ひとが おおくて、さんじゅっぷん まちました。", "Then we went to a nearby shrine. It was crowded and we waited 30 minutes."),
    ("来年も また 日本で お正月を したいです。", "らいねんも また にほんで おしょうがつを したいです。", "I want to spend New Year in Japan again next year."),
], [
    ("1月1日の 朝、この 人は 何を しましたか。", ["友達の 家族と 料理を 食べました", "神社へ 行きました", "国へ 帰りました", "30分 待ちました"], "朝、みんなで 特別な 料理を 食べました. The shrine came after."),
    ("神社は どうでしたか。", ["人が 多かったです", "人が 少なかったです", "遠かったです", "静かでした"], "人が 多くて、30分 待ちました."),
])
P("info", "さくら駅から 空港への バス", [
    ("さくら駅 → 空港　バスの 時間", "さくらえき → くうこう　バスの じかん", "Sakura Station → Airport: bus times"),
    ("6:30　7:30　8:30　9:30　10:30（毎時 30分）", "ろくじさんじゅっぷん　しちじさんじゅっぷん　はちじさんじゅっぷん　くじさんじゅっぷん　じゅうじさんじゅっぷん（まいじ さんじゅっぷん）", "6:30, 7:30, 8:30, 9:30, 10:30 (every hour at :30)"),
    ("空港まで 1時間 かかります。", "くうこうまで いちじかん かかります。", "It takes one hour to the airport."),
    ("料金：大人 1,200円　子ども 600円", "りょうきん：おとな せんにひゃくえん　こども ろっぴゃくえん", "Fare: adults 1,200 yen, children 600 yen"),
], [
    ("キムさんは 10時までに 空港に 着きたいです。いちばん 遅い バスは 何時の バスですか。", ["8:30", "9:30", "7:30", "10:30"], "8:30 + 1 hour = 9:30 (in time); 9:30 arrives at 10:30 (too late)."),
])

for i, p in enumerate(passages, 1):
    p_id = f"n5-mock4-r{i}"
    for j, q in enumerate(p["questions"], 1):
        q["id"] = f"{p_id}-q{j}"
        p["questions"][j - 1] = {"id": q.pop("id"), **q}
    passages[i - 1] = {"id": p_id, **p}
out = pathlib.Path(__file__).resolve().parents[2] / "data/n5/reading/mock-4.json"
out.write_text(json.dumps({"set": "mock-4", "uptoLesson": 25, "passages": passages}, ensure_ascii=False, indent=1), encoding="utf-8")
print(len(passages), "passages →", out)

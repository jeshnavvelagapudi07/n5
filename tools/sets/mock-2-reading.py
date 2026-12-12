"""Source for data/n5/reading/mock-2.json (original content). Run: python3 -I tools/sets/mock-2-reading.py
Each passage: lines of (kanji text, kana text, English). Answers are listed first; check_sets.py --shuffle mixes them."""
import json, pathlib

passages = []
def P(kind, title, lines, questions):
    passages.append({"type": kind, "title": title, "text": [l[0] for l in lines], "kana": [l[1] for l in lines], "en": [l[2] for l in lines],
                     "questions": [{"q": q, "choices": c, "answer": 0, "why": w} for q, c, w in questions]})

P("text-grammar", "わたしの 一日", [
    ("わたしは 毎朝 6時半［１］ 起きます。", "わたしは まいあさ ろくじはん［１］ おきます。", "I get up at 6:30 every morning."),
    ("朝ご飯を 食べて［２］、駅まで 歩いて 行きます。", "あさごはんを たべて［２］、えきまで あるいて いきます。", "After eating breakfast, I walk to the station."),
    ("会社は 駅［３］ 近いですから、とても 便利です。", "かいしゃは えき［３］ ちかいですから、とても べんりです。", "My company is close to the station, so it's very convenient."),
    ("仕事は 9時から 6時［４］ です。", "しごとは くじから ろくじ［４］ です。", "Work is from 9 to 6."),
    ("夜は 疲れて いますから、早く 寝［５］。", "よるは つかれて いますから、はやく ね［５］。", "In the evening I'm tired, so I go to bed early."),
], [
    ("［１］", ["に", "で", "を", "が"], "A clock time takes に: 6時半に 起きます."),
    ("［２］", ["から", "まで", "ので", "が"], "V-て から: after doing."),
    ("［３］", ["から", "に", "を", "で"], "Close to a place: 駅から 近い."),
    ("［４］", ["まで", "に", "へ", "と"], "From … to …: 9時から 6時まで."),
    ("［５］", ["ます", "ません", "ました", "ましょう"], "A daily habit: 早く 寝ます."),
])
P("short", "図書館の お知らせ", [
    ("市の 図書館から", "しの としょかんから", "From the city library"),
    ("図書館は 毎週 月曜日が 休みです。", "としょかんは まいしゅう げつようびが やすみです。", "The library is closed every Monday."),
    ("来週は 水曜日も 休みです。本の 整理を しますから。", "らいしゅうは すいようびも やすみです。ほんの せいりを しますから。", "Next week it is also closed on Wednesday, because we are sorting the books."),
    ("本は 一人 5冊まで 借りる ことが できます。", "ほんは ひとり ごさつまで かりる ことが できます。", "Each person can borrow up to five books."),
], [
    ("来週、図書館が 休みの 日は いつですか。", ["月曜日と 水曜日", "月曜日だけ", "水曜日だけ", "火曜日と 水曜日"], "Every Monday, and next week Wednesday too."),
])
P("short", "友達からの メール", [
    ("リーさん", "リーさん", "Dear Lee,"),
    ("あしたの テニスですが、雨ですから、やめましょう。", "あしたの テニスですが、あめですから、やめましょう。", "About tomorrow's tennis: it's going to rain, so let's not."),
    ("かわりに、駅の 近くの 喫茶店で 会いませんか。", "かわりに、えきの ちかくの きっさてんで あいませんか。", "Instead, shall we meet at the café near the station?"),
    ("時間は 同じ 2時で いいです。", "じかんは おなじ にじで いいです。", "The same time, 2 o'clock, is fine."),
    ("マリア", "マリア", "Maria"),
], [
    ("あした 二人は 何を しますか。", ["2時に 喫茶店で 会います", "2時に テニスを します", "雨ですから、会いません", "喫茶店で テニスの 話を しません"], "Tennis is off; they meet at the café at the same time, 2."),
])
P("short", "わたしの 家族", [
    ("わたしは 父と 母と 姉の 4人家族です。", "わたしは ちちと ははと あねの よにんかぞくです。", "There are four in my family: father, mother, older sister and me."),
    ("父は 銀行で 働いて います。母は 料理が 上手です。", "ちちは ぎんこうで はたらいて います。ははは りょうりが じょうずです。", "My father works at a bank. My mother is good at cooking."),
    ("姉は 去年 結婚して、今は 大阪に 住んで います。", "あねは きょねん けっこんして、いまは おおさかに すんで います。", "My sister got married last year and now lives in Osaka."),
], [
    ("今 この 人の 家に 何人 住んで いますか。", ["3人", "4人", "2人", "5人"], "Four in the family, but the sister lives in Osaka now."),
])
P("mid", "初めての 日本の 冬", [
    ("わたしは 去年の 秋に タイから 日本へ 来ました。", "わたしは きょねんの あきに タイから にほんへ きました。", "I came to Japan from Thailand last autumn."),
    ("タイは 一年中 暑いですから、日本の 冬は 初めてでした。", "タイは いちねんじゅう あついですから、にほんの ふゆは はじめてでした。", "Thailand is hot all year, so it was my first Japanese winter."),
    ("12月に 初めて 雪を 見ました。とても きれいでしたが、寒くて 大変でした。", "じゅうにがつに はじめて ゆきを みました。とても きれいでしたが、さむくて たいへんでした。", "In December I saw snow for the first time. It was beautiful, but very cold and hard."),
    ("それで、友達と デパートへ 行って、暖かい コートを 買いました。", "それで、ともだちと デパートへ いって、あたたかい コートを かいました。", "So I went to a department store with a friend and bought a warm coat."),
    ("今は 冬が 好きです。来年は 北海道へ スキーに 行きたいです。", "いまは ふゆが すきです。らいねんは ほっかいどうへ スキーに いきたいです。", "Now I like winter. Next year I want to go skiing in Hokkaido."),
], [
    ("この 人は どうして コートを 買いましたか。", ["日本の 冬が 寒かったですから", "雪が きれいでしたから", "デパートが 好きですから", "スキーに 行きますから"], "寒くて 大変でした → それで コートを 買いました."),
    ("この 人は 来年 何を したいですか。", ["北海道で スキーを したいです", "タイへ 帰りたいです", "雪を 見たいです", "新しい コートを 買いたいです"], "来年は 北海道へ スキーに 行きたいです."),
])
P("info", "さくら市 スポーツセンター", [
    ("さくら市 スポーツセンター　料金", "さくらし スポーツセンター　りょうきん", "Sakura City Sports Centre: prices"),
    ("プール　大人 400円　子ども 200円（2時間）", "プール　おとな よんひゃくえん　こども にひゃくえん（にじかん）", "Pool: adults 400 yen, children 200 yen (2 hours)"),
    ("テニスコート　1時間 1,000円（4人まで）", "テニスコート　いちじかん せんえん（よにんまで）", "Tennis court: 1,000 yen an hour (up to 4 people)"),
    ("トレーニングルーム　大人 300円（16歳から）", "トレーニングルーム　おとな さんびゃくえん（じゅうろくさいから）", "Training room: adults 300 yen (16 and over)"),
    ("月曜日は 休みです。", "げつようびは やすみです。", "Closed on Mondays."),
], [
    ("日曜日に お父さんと 10歳の 子どもが 二人で プールに 行きます。全部で いくらですか。", ["600円", "400円", "800円", "700円"], "Adult 400 + child 200 = 600 yen."),
])

for i, p in enumerate(passages, 1):
    p_id = f"n5-mock2-r{i}"
    for j, q in enumerate(p["questions"], 1):
        q["id"] = f"{p_id}-q{j}"
        p["questions"][j - 1] = {"id": q.pop("id"), **q}
    passages[i - 1] = {"id": p_id, **p}
out = pathlib.Path(__file__).resolve().parents[2] / "data/n5/reading/mock-2.json"
out.write_text(json.dumps({"set": "mock-2", "uptoLesson": 25, "passages": passages}, ensure_ascii=False, indent=1), encoding="utf-8")
print(len(passages), "passages →", out)

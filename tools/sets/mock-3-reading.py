"""Source for data/n5/reading/mock-3.json (original content). Run: python3 -I tools/sets/mock-3-reading.py
Each passage: lines of (kanji text, kana text, English). Answers are listed first; check_sets.py --shuffle mixes them."""
import json, pathlib

passages = []
def P(kind, title, lines, questions):
    passages.append({"type": kind, "title": title, "text": [l[0] for l in lines], "kana": [l[1] for l in lines], "en": [l[2] for l in lines],
                     "questions": [{"q": q, "choices": c, "answer": 0, "why": w} for q, c, w in questions]})

P("text-grammar", "週末の 買い物", [
    ("土曜日、わたしは 姉［１］ デパートへ 行きました。", "どようび、わたしは あね［１］ デパートへ いきました。", "On Saturday I went to a department store with my older sister."),
    ("デパートは 人が 多くて、とても にぎやか［２］。", "デパートは ひとが おおくて、とても にぎやか［２］。", "The store was crowded and very lively."),
    ("わたしは 青い シャツ［３］ 買いました。", "わたしは あおい シャツ［３］ かいました。", "I bought a blue shirt."),
    ("姉は 靴が 欲しかったですが、いい 靴が ［４］。", "あねは くつが ほしかったですが、いい くつが ［４］。", "My sister wanted shoes, but there weren't any good ones."),
    ("買い物の あとで、レストラン［５］ 昼ご飯を 食べました。", "かいものの あとで、レストラン［５］ ひるごはんを たべました。", "After shopping, we had lunch at a restaurant."),
], [
    ("［１］", ["と", "を", "に", "が"], "Together with someone: 姉と."),
    ("［２］", ["でした", "です", "だ", "じゃ ありません"], "Past な-adjective: にぎやかでした."),
    ("［３］", ["を", "に", "が", "で"], "Object of 買いました: を."),
    ("［４］", ["ありませんでした", "ありました", "あります", "いませんでした"], "But (が) there were no good ones: ありませんでした."),
    ("［５］", ["で", "に", "へ", "を"], "Place of an action: レストランで 食べました."),
])
P("short", "教室の 前の お知らせ", [
    ("日本語クラスの みなさんへ", "にほんごクラスの みなさんへ", "To everyone in the Japanese class"),
    ("あしたの 授業は 10時からです。いつもより 1時間 遅いです。", "あしたの じゅぎょうは じゅうじからです。いつもより いちじかん おそいです。", "Tomorrow's class starts at 10, one hour later than usual."),
    ("教室は 同じです。", "きょうしつは おなじです。", "The classroom is the same."),
], [
    ("いつもの 授業は 何時からですか。", ["9時", "10時", "11時", "8時"], "10時 is one hour later than usual, so usually 9."),
])
P("short", "母への メモ", [
    ("お母さんへ", "おかあさんへ", "Mum,"),
    ("友達の 家へ 行きます。6時ごろ 帰ります。", "ともだちの いえへ いきます。ろくじごろ かえります。", "I'm going to my friend's house. I'll be back around 6."),
    ("晩ご飯は 家で 食べます。", "ばんごはんは いえで たべます。", "I'll eat dinner at home."),
    ("さくら", "さくら", "Sakura"),
], [
    ("さくらさんは 晩ご飯を どこで 食べますか。", ["家で", "友達の 家で", "レストランで", "学校で"], "晩ご飯は 家で 食べます."),
])
P("short", "わたしの 部屋", [
    ("わたしの 部屋は 広くないですが、明るいです。", "わたしの へやは ひろくないですが、あかるいです。", "My room isn't big, but it's bright."),
    ("窓の 前に 机が あります。机の 右に 本棚が あります。", "まどの まえに つくえが あります。つくえの みぎに ほんだなが あります。", "There's a desk in front of the window, and a bookshelf to the right of the desk."),
    ("ベッドは ドアの 隣に あります。", "ベッドは ドアの となりに あります。", "The bed is next to the door."),
], [
    ("本棚は どこに ありますか。", ["机の 右", "窓の 前", "ドアの 隣", "ベッドの 上"], "机の 右に 本棚が あります."),
])
P("mid", "わたしの アルバイト", [
    ("わたしは 大学生です。毎週 火曜日と 金曜日に コンビニで アルバイトを して います。", "わたしは だいがくせいです。まいしゅう かようびと きんようびに コンビニで アルバイトを して います。", "I'm a university student. Every Tuesday and Friday I work part-time at a convenience store."),
    ("時間は 夕方 5時から 9時までです。", "じかんは ゆうがた ごじから くじまでです。", "The hours are from 5 to 9 in the evening."),
    ("仕事は 少し 大変ですが、店の 人は みんな 親切です。", "しごとは すこし たいへんですが、みせの ひとは みんな しんせつです。", "The work is a little hard, but everyone at the store is kind."),
    ("アルバイトの お金で、来年の 春、友達と 京都へ 旅行に 行きたいです。", "アルバイトの おかねで、らいねんの はる、ともだちと きょうとへ りょこうに いきたいです。", "With the money, I want to travel to Kyoto with friends next spring."),
    ("京都で 古い お寺を 見たり、おいしい 物を 食べたり したいです。", "きょうとで ふるい おてらを みたり、おいしい ものを たべたり したいです。", "In Kyoto I want to see old temples and eat good food."),
], [
    ("この 人は 1週間に 何時間 アルバイトを しますか。", ["8時間", "4時間", "9時間", "5時間"], "Two days × 4 hours (5 to 9) = 8 hours."),
    ("この 人は どうして アルバイトを して いますか。", ["京都へ 旅行に 行きたいですから", "店の 人が 親切ですから", "仕事が 好きですから", "大学の 勉強の ためです"], "アルバイトの お金で 京都へ 旅行に 行きたいです."),
])
P("info", "さくら料理教室", [
    ("さくら料理教室　11月の クラス", "さくらりょうりきょうしつ　じゅういちがつの クラス", "Sakura Cooking School: November classes"),
    ("A　日本の 家庭料理　毎週 月曜日　10:00〜12:00　3,000円", "エー　にほんの かていりょうり　まいしゅう げつようび　じゅうじ〜じゅうにじ　さんぜんえん", "A: Japanese home cooking, Mondays 10:00–12:00, 3,000 yen"),
    ("B　かんたんな ケーキ　毎週 水曜日　18:30〜20:30　2,500円", "ビー　かんたんな ケーキ　まいしゅう すいようび　じゅうはちじはん〜にじゅうじはん　にせんごひゃくえん", "B: Easy cakes, Wednesdays 18:30–20:30, 2,500 yen"),
    ("C　すし　毎週 土曜日　13:00〜15:00　4,000円", "シー　すし　まいしゅう どようび　じゅうさんじ〜じゅうごじ　よんせんえん", "C: Sushi, Saturdays 13:00–15:00, 4,000 yen"),
], [
    ("マリアさんは 月曜日から 金曜日まで 9時から 5時まで 働いて います。3,000円より 安い クラスが いいです。どの クラスに 行きますか。", ["B", "A", "C", "どの クラスも だめです"], "A is during work hours and 3,000 yen; C is 4,000 yen. B is Wednesday evening, 2,500 yen."),
])

for i, p in enumerate(passages, 1):
    p_id = f"n5-mock3-r{i}"
    for j, q in enumerate(p["questions"], 1):
        q["id"] = f"{p_id}-q{j}"
        p["questions"][j - 1] = {"id": q.pop("id"), **q}
    passages[i - 1] = {"id": p_id, **p}
out = pathlib.Path(__file__).resolve().parents[2] / "data/n5/reading/mock-3.json"
out.write_text(json.dumps({"set": "mock-3", "uptoLesson": 25, "passages": passages}, ensure_ascii=False, indent=1), encoding="utf-8")
print(len(passages), "passages →", out)

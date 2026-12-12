"""Source for data/n5/reading/mock-5.json (original content). Run: python3 -I tools/sets/mock-5-reading.py
Each passage: lines of (kanji text, kana text, English). Answers are listed first; check_sets.py --shuffle mixes them."""
import json, pathlib

passages = []
def P(kind, title, lines, questions):
    passages.append({"type": kind, "title": title, "text": [l[0] for l in lines], "kana": [l[1] for l in lines], "en": [l[2] for l in lines],
                     "questions": [{"q": q, "choices": c, "answer": 0, "why": w} for q, c, w in questions]})

P("text-grammar", "わたしの 趣味", [
    ("わたしの 趣味は 料理［１］ 作る ことです。", "わたしの しゅみは りょうり［１］ つくる ことです。", "My hobby is cooking."),
    ("毎週 日曜日に 母［２］ 料理を 習って います。", "まいしゅう にちようびに はは［２］ りょうりを ならって います。", "Every Sunday I learn cooking from my mother."),
    ("先週は カレーを 作りました。少し 辛かった［３］、おいしかったです。", "せんしゅうは カレーを つくりました。すこし からかった［３］、おいしかったです。", "Last week I made curry. It was a little spicy, but tasty."),
    ("来週は 友達を 家に 呼んで、ケーキを ［４］ つもりです。", "らいしゅうは ともだちを いえに よんで、ケーキを ［４］ つもりです。", "Next week I plan to invite friends home and make a cake."),
    ("料理は 楽しい［５］、毎週 がんばります。", "りょうりは たのしい［５］、まいしゅう がんばります。", "Cooking is fun, so I'll keep at it every week."),
], [
    ("［１］", ["を", "が", "に", "で"], "Object of 作る: 料理を 作る こと."),
    ("［２］", ["に", "を", "で", "へ"], "Learning from someone: 母に 習います."),
    ("［３］", ["ですが", "ですから", "ですし", "でして"], "But: 辛かったですが、おいしかったです."),
    ("［４］", ["作る", "作って", "作った", "作りました"], "Dictionary form before つもり."),
    ("［５］", ["ですから", "ですが", "でも", "のに"], "Reason: 楽しいですから."),
])
P("short", "マンションの お知らせ", [
    ("3月10日（土）9:00〜12:00", "さんがつ とおか（ど）くじ〜じゅうにじ", "Saturday 10 March, 9:00–12:00"),
    ("エレベーターを 調べますから、使う ことが できません。", "エレベーターを しらべますから、つかう ことが できません。", "The lift will be inspected and can't be used."),
    ("階段を 使って ください。", "かいだんを つかって ください。", "Please use the stairs."),
], [
    ("3月10日の 10時に、何を 使いますか。", ["階段", "エレベーター", "車", "自転車"], "9時から 12時まで エレベーターは 使えません → 階段."),
])
P("short", "友達への メモ", [
    ("ケンさん", "ケンさん", "Ken,"),
    ("さっき 電話を しましたが、出ませんでしたから、メモを 書きます。", "さっき でんわを しましたが、でませんでしたから、メモを かきます。", "I called earlier but you didn't answer, so I'm writing a note."),
    ("あしたの 授業の 教科書を 貸して ください。わたしのは 学校に あります。", "あしたの じゅぎょうの きょうかしょを かして ください。わたしのは がっこうに あります。", "Please lend me the textbook for tomorrow's class. Mine is at school."),
    ("夜 8時ごろ 取りに 来ます。リー", "よる はちじごろ とりに きます。リー", "I'll come to get it around 8 tonight. Lee"),
], [
    ("リーさんは どうして ケンさんの 教科書が 要りますか。", ["自分の 教科書が 学校に ありますから", "教科書を なくしましたから", "ケンさんが 電話に 出ませんでしたから", "教科書を 買いたいですから"], "わたしのは 学校に あります."),
])
P("short", "わたしの 朝", [
    ("わたしは 毎朝 6時に 起きて、30分 走ります。", "わたしは まいあさ ろくじに おきて、さんじゅっぷん はしります。", "Every morning I get up at 6 and run for 30 minutes."),
    ("それから シャワーを 浴びて、朝ご飯を 食べます。", "それから シャワーを あびて、あさごはんを たべます。", "Then I take a shower and eat breakfast."),
    ("8時に 家を 出ます。", "はちじに いえを でます。", "I leave home at 8."),
], [
    ("この 人は 朝ご飯の 前に 何を しますか。", ["走って、シャワーを 浴びます", "家を 出ます", "シャワーだけ 浴びます", "何も しません"], "6時に 起きて 走ります。それから シャワー、それから 朝ご飯."),
])
P("mid", "初めての アルバイト", [
    ("わたしは 先月から レストランで アルバイトを して います。", "わたしは せんげつから レストランで アルバイトを して います。", "Since last month I've been working part-time at a restaurant."),
    ("初めは 日本語が よく わかりませんでしたから、とても 大変でした。", "はじめは にほんごが よく わかりませんでしたから、とても たいへんでした。", "At first I didn't understand Japanese well, so it was very hard."),
    ("でも、店の 人が いつも ゆっくり 話しましたから、少しずつ わかりました。", "でも、みせの ひとが いつも ゆっくり はなしましたから、すこしずつ わかりました。", "But the staff always spoke slowly, so little by little I understood."),
    ("今は お客さんと 話す ことも できます。", "いまは おきゃくさんと はなす ことも できます。", "Now I can even talk with customers."),
    ("アルバイトで 日本語が 上手に なりましたから、とても うれしいです。", "アルバイトで にほんごが じょうずに なりましたから、とても うれしいです。", "My Japanese has got better through the job, so I'm very happy."),
], [
    ("どうして 初めは 大変でしたか。", ["日本語が よく わかりませんでしたから", "店の 人が 速く 話しましたから", "お客さんが 多かったですから", "仕事が 長かったですから"], "日本語が よく わかりませんでしたから、大変でした."),
    ("この 人は 今 どうですか。", ["お客さんと 話す ことが できます", "まだ 日本語が わかりません", "アルバイトを やめたいです", "店の 人と 話しません"], "今は お客さんと 話す ことも できます."),
])
P("info", "さくら美術館", [
    ("さくら美術館", "さくらびじゅつかん", "Sakura Art Museum"),
    ("開いて いる 時間：9:30〜17:00（金曜日は 20:00まで）", "あいて いる じかん：くじはん〜ごご ごじ（きんようびは ごご はちじまで）", "Opening hours: 9:30–17:00 (Fridays until 20:00)"),
    ("休み：月曜日", "やすみ：げつようび", "Closed: Mondays"),
    ("入館料：大人 800円　学生 500円　小学生 無料", "にゅうかんりょう：おとな はっぴゃくえん　がくせい ごひゃくえん　しょうがくせい むりょう", "Admission: adults 800 yen, students 500 yen, primary school children free"),
], [
    ("会社員の アンナさんは 仕事の あとで 美術館へ 行きたいです。仕事は 6時に 終わります。何曜日に 行きますか。", ["金曜日", "月曜日", "水曜日", "日曜日"], "After 6 p.m. it's open only on Friday (until 20:00)."),
])

for i, p in enumerate(passages, 1):
    p_id = f"n5-mock5-r{i}"
    for j, q in enumerate(p["questions"], 1):
        q["id"] = f"{p_id}-q{j}"
        p["questions"][j - 1] = {"id": q.pop("id"), **q}
    passages[i - 1] = {"id": p_id, **p}
out = pathlib.Path(__file__).resolve().parents[2] / "data/n5/reading/mock-5.json"
out.write_text(json.dumps({"set": "mock-5", "uptoLesson": 25, "passages": passages}, ensure_ascii=False, indent=1), encoding="utf-8")
print(len(passages), "passages →", out)

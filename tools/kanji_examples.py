"""Add example words to data/<level>/kanji.json from the lesson vocabulary.

Prefers words from the kanji's own lesson or earlier, then later lessons.
usage: python3 -I tools/kanji_examples.py [repo dir] [n5|n4]
(N4 kanji draw on the words of lessons 1–50.)
"""
import json, re, sys, pathlib
repo = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else ".")
LEVEL = sys.argv[2] if len(sys.argv) > 2 else "n5"
words = []
for f in sorted((repo / "data/n5/vocab").glob("lesson-*.json")) + (sorted((repo / "data/n4/vocab").glob("lesson-*.json")) if LEVEL == "n4" else []):
    d = json.load(open(f, encoding="utf-8"))
    for w in d["words"]:
        k = w["kanji"] or ""
        if k and w["type"] not in ("name", "phrase") and not k.startswith(("～", "－")) and not k.endswith("。"):
            words.append((d["lesson"], w))

def clean(s):
    s = re.sub(r"[0-9]+", num_kanji, s.translate(FW))
    s = re.sub(r"［[^］]*］", "", s)
    s = re.split(r"[、／（]", s)[0]
    return s.replace(" ", "").replace("～", "").replace("－", "")

# Hand-picked common words for kanji the book mostly writes in kana or digits.
MANUAL = {
 "一": [("一つ","ひとつ","one (thing)"),("一月","いちがつ","January"),("一人","ひとり","one person")],
 "二": [("二つ","ふたつ","two (things)"),("二月","にがつ","February"),("二人","ふたり","two people")],
 "三": [("三つ","みっつ","three (things)"),("三月","さんがつ","March")],
 "四": [("四つ","よっつ","four (things)"),("四月","しがつ","April")],
 "五": [("五つ","いつつ","five (things)"),("五月","ごがつ","May")],
 "六": [("六つ","むっつ","six (things)"),("六月","ろくがつ","June")],
 "七": [("七つ","ななつ","seven (things)"),("七月","しちがつ","July")],
 "八": [("八つ","やっつ","eight (things)"),("八月","はちがつ","August")],
 "九": [("九つ","ここのつ","nine (things)"),("九月","くがつ","September")],
 "十": [("十","とお","ten (things)"),("十月","じゅうがつ","October")],
 "百": [("百","ひゃく","hundred"),("三百","さんびゃく","three hundred")],
 "千": [("千","せん","thousand"),("三千","さんぜん","three thousand")],
 "万": [("一万円","いちまんえん","10,000 yen"),("百万","ひゃくまん","one million")],
 "円": [("百円","ひゃくえん","100 yen"),("千円","せんえん","1,000 yen")],
 "半": [("半分","はんぶん","half"),("三時半","さんじはん","half past three")],
 "後": [("午後","ごご","afternoon; p.m."),("後ろ","うしろ","behind")],
 "火": [("火曜日","かようび","Tuesday"),("火","ひ","fire")],
 "小": [("小さい","ちいさい","small"),("小学校","しょうがっこう","elementary school")],
 "安": [("安い","やすい","cheap")],
 "古": [("古い","ふるい","old (not new)"),("中古","ちゅうこ","second-hand")],
 "右": [("右","みぎ","right"),("右手","みぎて","right hand")],
 "左": [("左","ひだり","left"),("左手","ひだりて","left hand")],
 "男": [("男の人","おとこのひと","man"),("男の子","おとこのこ","boy")],
 "女": [("女の人","おんなのひと","woman"),("女の子","おんなのこ","girl")],
 "雨": [("雨","あめ","rain"),("大雨","おおあめ","heavy rain")],
 "東": [("東","ひがし","east"),("東京","とうきょう","Tokyo")],
 "西": [("西","にし","west"),("関西","かんさい","Kansai region")],
 "南": [("南","みなみ","south"),("南口","みなみぐち","south exit")],
 "北": [("北","きた","north"),("北口","きたぐち","north exit")],
 "目": [("目","め","eye"),("一つ目","ひとつめ","the first")],
 "口": [("口","くち","mouth"),("入り口","いりぐち","entrance"),("出口","でぐち","exit")],
 "耳": [("耳","みみ","ear")],
 "駅": [("駅","えき","station"),("駅員","えきいん","station staff")],
 "道": [("道","みち","road; way"),("北海道","ほっかいどう","Hokkaido")],
 "言": [("言う","いう","to say"),("言葉","ことば","word; language")],
 "買": [("買い物","かいもの","shopping")],
 "分": [("十分","じゅっぷん","ten minutes"),("何分","なんぷん","how many minutes")],
 "帰": [("帰り","かえり","return; way home")],
 "多": [("多分","たぶん","probably")],
 "魚": [("魚屋","さかなや","fish shop")],
 "友": [("友人","ゆうじん","friend (formal)")],
 "川": [("小川","おがわ","stream")],
 "白": [("白","しろ","white (colour)")],
 "方": [("夕方","ゆうがた","evening")],
 "屋": [("本屋","ほんや","bookshop"),("八百屋","やおや","greengrocer")],
 # --- N4 kanji the lesson words use once or never ---
 "以": [("以上","いじょう","or more; that's all"),("以下","いか","or less"),("以外","いがい","except")],
 "京": [("東京","とうきょう","Tokyo"),("京都","きょうと","Kyoto")],
 "荷": [("手荷物","てにもつ","hand luggage")],
 "走": [("走る","はしる","to run")],
 "鳥": [("小鳥","ことり","small bird"),("焼き鳥","やきとり","grilled chicken skewers")],
 "元": [("地元","じもと","home town; local area")],
 "申": [("申し込み","もうしこみ","application")],
 "失": [("失礼","しつれい","rude; excuse me")],
 "同": [("同時","どうじ","at the same time")],
 "質": [("品質","ひんしつ","quality")],
 "組": [("組み立てる","くみたてる","to assemble")],
 "飯": [("ご飯","ごはん","cooked rice; meal"),("朝ご飯","あさごはん","breakfast")],
 "仕": [("仕方","しかた","way of doing")],
 "代": [("時代","じだい","era; period"),("電気代","でんきだい","electricity bill")],
 "命": [("命","いのち","life")],
 "工": [("工事","こうじ","construction work")],
 "死": [("必死","ひっし","desperate; frantic")],
 "町": [("下町","したまち","old downtown")],
 "英": [("英会話","えいかいわ","English conversation")],
 "考": [("考え","かんがえ","idea; thought")],
 "起": [("起こす","おこす","to wake (someone)")],
 "漢": [("漢和辞典","かんわじてん","kanji dictionary")],
 "借": [("借金","しゃっきん","debt")],
 "勉": [("勉強会","べんきょうかい","study group")],
 "貸": [("貸し出し","かしだし","lending (e.g. library)")],
 "犬": [("子犬","こいぬ","puppy")],
 "冬": [("冬休み","ふゆやすみ","winter holidays")],
 "有": [("有料","ゆうりょう","paid; with a fee")],
 "族": [("民族","みんぞく","ethnic group")],
 "写": [("写す","うつす","to copy; to take (a photo)")],
 "田": [("田んぼ","たんぼ","rice paddy")],
 "去": [("過去","かこ","the past")],
 "夏": [("夏休み","なつやすみ","summer holidays")],
 "春": [("春休み","はるやすみ","spring holidays")],
 "礼": [("失礼","しつれい","rude; excuse me")],
 "早": [("早い","はやい","early")],
 "私": [("私立","しりつ","private (school)")],
 "秋": [("秋祭り","あきまつり","autumn festival")],

}
FW = str.maketrans("０１２３４５６７８９", "0123456789")
KN = "〇一二三四五六七八九"

def num_kanji(m):
    n = int(m.group(0))
    if n >= 100:
        return m.group(0)  # 110番 etc.: leave the digits
    if n < 10:
        return KN[n]
    t, o = divmod(n, 10)
    return (KN[t] if t > 1 else "") + "十" + (KN[o] if o else "")

kanji = json.load(open(repo / f"data/{LEVEL}/kanji.json", encoding="utf-8"))
missing = []
for k in kanji:
    c = k["char"]
    cands = [(l, w) for l, w in words if c in clean(w["kanji"]) and len(clean(w["kanji"])) <= 5]
    cands.sort(key=lambda t: (len(clean(t[1]["kanji"])) > 4, t[0] > k["lesson"], len(clean(t[1]["kanji"])) > 3, t[0]))
    seen, ex = set(), []
    for l, w in cands:
        word = clean(w["kanji"])
        if word in seen or len(word) < 2 and word == c and len(cands) > 3:
            continue
        seen.add(word)
        ex.append({"word": word, "kana": clean(w["kana"]), "meaning": w["meaning"].split(";")[0].strip(), "lesson": l, "vocabId": w["id"]})
        if len(ex) == 3:
            break
    for word, kana, meaning in MANUAL.get(c, []):
        if len(ex) < 3 and word not in seen:
            seen.add(word)
            ex.append({"word": word, "kana": kana, "meaning": meaning, "lesson": None, "vocabId": None})
    k["examples"] = ex
    if len(ex) < 2:
        missing.append(c + str(len(ex)))
json.dump(kanji, open(repo / f"data/{LEVEL}/kanji.json", "w", encoding="utf-8"), ensure_ascii=False, indent=2)
print("fewer than 2 examples:", " ".join(missing))

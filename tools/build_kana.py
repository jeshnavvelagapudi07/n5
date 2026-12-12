"""Build data/n5/kana.json — kana versions of every Japanese string that contains kanji.

  { "strings": { original: kana, ... },            grammar patterns, explanations, notes, lesson list
    "tests":   { question id: { q, choices?, pieces?, why } } }

The site shows these when "kana only" is on (the default), so learners meet kanji
only in the kanji steps. Readings come from hand-checked rules and OVERRIDES, then
the course vocabulary, then pykakasi. Run with --review to list every reading used.
Usage: python3 -I tools/build_kana.py [--review]
"""
import json, glob, re, sys
import pykakasi

K = re.compile(r"[一-鿿々]")
ROOT = "data/n5"
NUM = re.compile(r"[0-9０-９]")

# Whole tokens, checked by hand (longest match wins).
OVERRIDES = {
    "高か": "たかか", "四つ": "よっつ", "四人": "よにん", "四台": "よんだい", "四枚": "よんまい", "二人": "ふたり",
    "乗っ": "のっ", "取い": "とい", "取ん": "とん", "待い": "まい", "待ん": "まん", "書ん": "かん", "書っ": "かっ",
    "働ん": "はたらん", "働っ": "はたらっ", "行い": "いい", "行ん": "いん", "入り": "はいり", "入る": "はいる",
    "お金": "おかね", "見に": "みに", "今年": "ことし", "止ま": "とま", "開き": "あき", "動物園": "どうぶつえん",
    "昼ご飯": "ひるごはん", "朝ご飯": "あさごはん", "晩ご飯": "ばんごはん", "ご飯": "ごはん", "使い方": "つかいかた", "来（": "こ（", "見（": "み（", "何歳": "なんさい", "日本人": "にほんじん",
    "今日": "きょう", "降り": "ふり", "降っ": "ふっ", "一人": "ひとり", "一日": "いちにち", "大人": "おとな", "上手": "じょうず", "下手": "へた",
}
# Counter readings after a number, ～ or 何.  (number-dependent ones handled in counter())
COUNTERS = {"時間": "じかん", "週間": "しゅうかん", "か月": "かげつ", "億円": "おくえん", "時": "じ", "分": "ふん", "日": "にち",
            "月": "がつ", "年": "ねん", "人": "にん", "回": "かい", "台": "だい", "枚": "まい", "歳": "さい", "円": "えん",
            "階": "かい", "本": "ほん", "語": "ご", "番": "ばん", "度": "ど", "冊": "さつ"}
DAYS = {1: "ついたち", 2: "ふつか", 3: "みっか", 4: "よっか", 5: "いつか", 6: "むいか", 7: "なのか", 8: "ようか",
        9: "ここのか", 10: "とおか", 14: "じゅうよっか", 20: "はつか", 24: "にじゅうよっか"}

def counter(c, n):
    """Reading of counter c after number n (int), '～' or '何'."""
    r = COUNTERS[c]
    last = n % 10 if isinstance(n, int) else None
    if c == "分" and (n == "何" or (isinstance(n, int) and (last in (1, 3, 4, 6, 8) or n % 10 == 0 and n))): r = "ぷん"
    if c == "本":
        if n == "何" or last == 3: r = "ぼん"
        elif isinstance(n, int) and (last in (1, 6, 8) or n % 10 == 0 and n): r = "ぽん"
    if c == "階" and (n == "何" or last == 3): r = "がい"
    if c == "人" and n in (1, 2): r = {1: "ひとり", 2: "ふたり"}[n]
    if c == "日" and isinstance(n, int) and n in DAYS: r = DAYS[n]
    if c == "歳" and n == 20: r = "はたち"
    return r

def vocab_dict():
    d = {}
    for f in glob.glob(f"{ROOT}/vocab/*.json"):
        for w in json.load(open(f, encoding="utf-8"))["words"]:
            k, r = w["kanji"], re.sub(r"（.*?）", "", w["kana"]).strip()
            if not k or not K.search(k) or re.search(r"[（～－\[［]", k): continue
            d.setdefault(k, r)
            i = 0
            while i < min(len(k), len(r)) and k[-1 - i] == r[-1 - i]: i += 1
            if i and K.search(k[:-i]):
                d.setdefault(k[: len(k) - i + 1], r[: len(r) - i + 1])
    for k in [k for k in d if len(k) == 1]:
        del d[k]  # single kanji are too ambiguous to take from the word list
    return d

kk = pykakasi.kakasi()
VD = vocab_dict()
SINGLE = {"人": "ひと", "上": "うえ", "下": "した", "中": "なか", "前": "まえ", "後ろ": "うしろ", "外": "そと", "右": "みぎ", "左": "ひだり",
          "国": "くに", "本": "ほん", "日": "ひ", "月": "つき", "山": "やま", "川": "かわ", "店": "みせ", "車": "くるま", "雨": "あめ",
          "花": "はな", "手": "て", "母": "はは", "父": "ちち", "兄": "あに", "姉": "あね", "弟": "おとうと", "妹": "いもうと", "家": "いえ",
          "朝": "あさ", "晩": "ばん", "夜": "よる", "昼": "ひる", "今": "いま", "駅": "えき", "道": "みち", "町": "まち", "物": "もの",
          "体": "からだ", "傘": "かさ", "机": "つくえ", "窓": "まど", "箱": "はこ", "橋": "はし", "歌": "うた", "薬": "くすり", "靴": "くつ",
          "卵": "たまご", "塩": "しお", "暇": "ひま", "背": "せ", "髪": "かみ", "馬": "うま", "隣": "となり", "間": "あいだ", "寺": "てら",
          "半": "はん", "後": "あと", "時": "じ", "分": "ふん", "曲": "きょく", "酒": "さけ", "肉": "にく", "魚": "さかな", "水": "みず", "犬": "いぬ", "猫": "ねこ", "字": "じ", "絵": "え", "紙": "かみ"}
TABLE = {**{k: v for k, v in VD.items()}, **OVERRIDES}
LONG = sorted(TABLE, key=len, reverse=True)
OV_LONG = sorted(OVERRIDES, key=len, reverse=True)
seen = {}

def note(k, r, src):
    seen.setdefault((k, r), src)

def convert(s, counter_ctx=False):
    out, i = [], 0
    while i < len(s):
        ch = s[i]
        ov = next((w for w in OV_LONG if s.startswith(w, i)), None)
        if ov:
            out.append(OVERRIDES[ov]); note(ov, OVERRIDES[ov], "override"); i += len(ov); continue
        # number / ～ / 何 + counter
        if (NUM.match(ch) or ch in "～〜") and i + 1 < len(s):
            j = i
            while j < len(s) and (NUM.match(s[j]) or s[j] in ",，"): j += 1
            num = s[i:j].replace(",", "").replace("，", "")
            n = int(num.translate(str.maketrans("０１２３４５６７８９", "0123456789"))) if num and num not in "～〜" else "～"
            if ch in "～〜": j = i + 1
            c = next((c for c in sorted(COUNTERS, key=len, reverse=True) if s.startswith(c, j)), None)
            if c:
                r = counter(c, n)
                keep = "" if (c in ("日", "人") and r in set(DAYS.values()) | {"ひとり", "ふたり"}) or r == "はたち" else s[i:j]
                out.append(keep + r); note(s[i:j] + c, keep + r, "counter"); i = j + len(c); continue
        if not K.search(ch):
            out.append(ch); i += 1; continue
        if ch == "何":
            nxt = s[i + 1: i + 3]
            c = next((c for c in sorted(COUNTERS, key=len, reverse=True) if s.startswith(c, i + 1)), None)
            if c and c not in ("語",):
                r = "なん" + counter(c, "何"); out.append(r); note("何" + c, r, "counter"); i += 1 + len(c); continue
            if any(s.startswith(w, i) for w in ("何か", "何で", "何も")) and s.startswith("何で", i) is False:
                pass
            r = "なん" if (nxt[:1] in ("の", "と") or nxt.startswith("です") or nxt.startswith("で") and not nxt.startswith("でも")) else "なに"
            out.append(r); note("何" + nxt[:1], r, "rule"); i += 1; continue
        # reading given in brackets right after the kanji: 人（じん） → じん
        m = re.match(r"([一-鿿々]+)（([ぁ-ゖ]+)）", s[i:])
        if m:
            out.append(m.group(2)); note(m.group(1), m.group(2), "bracket"); i += len(m.group(0)); continue
        if ch == "人" and s[max(0, i - 2): i].endswith("+ "):
            out.append("じん"); note("+ 人", "じん", "rule"); i += 1; continue
        if counter_ctx and ch in COUNTERS and (i + 1 == len(s)):
            out.append(COUNTERS[ch]); note(ch, COUNTERS[ch], "counter-choice"); i += 1; continue
        hit = next((w for w in LONG if s.startswith(w, i)), None)
        if hit:
            out.append(TABLE[hit]); note(hit, TABLE[hit], "override" if hit in OVERRIDES else "vocab"); i += len(hit); continue
        j = i
        while j < len(s) and K.search(s[j]): j += 1
        if j - i == 1 and ch in SINGLE and not ("ぁ" <= (s[j:j + 1] or "a") <= "ゖ" and s[j] not in "はがをにでとへもの、。やか"):
            out.append(SINGLE[ch]); note(ch, SINGLE[ch], "single"); i = j; continue
        while j < len(s) and "ぁ" <= s[j] <= "ゖ" and j - i < 6 and s[j] not in "はがをにでとへもの": j += 1
        seg = s[i:j]
        r = "".join(t["hira"] for t in kk.convert(seg))
        out.append(r); note(seg, r, "pykakasi"); i = j
    return "".join(out)

def main():
    strings, tests = {}, {}
    def add(s):
        if K.search(s) and s not in strings: strings[s] = convert(s)
    for f in sorted(glob.glob(f"{ROOT}/grammar/*.json")):
        for p in json.load(open(f, encoding="utf-8"))["points"]:
            for s in [p["pattern"], p["title"], p["formation"], p["explanation"], *p.get("notes", [])]: add(s)
    for f in sorted(glob.glob(f"{ROOT}/vocab/*.json")):
        for w in json.load(open(f, encoding="utf-8"))["words"]: add(w["meaning"])
    for l in json.load(open(f"{ROOT}/lessons.json", encoding="utf-8")):
        for g in l["grammar"]: add(g["pattern"]); add(g["function"])
    for f in sorted(glob.glob(f"{ROOT}/tests/*.json")):
        for q in json.load(open(f, encoding="utf-8"))["questions"]:
            ctx = bool(re.search(r"[0-9０-９～][\u4e00-\u9fff]?（　）", q["q"]))
            e = {"q": convert(q["q"]), "why": convert(q["why"])}
            after = re.search(r"（　）(.)", q["q"])
            nan = bool(after and after.group(1) in "のでと")
            if "choices" in q: e["choices"] = [("なん" if nan else "なに") if c == "何" else convert(c, ctx) for c in q["choices"]]
            if "pieces" in q: e["pieces"] = [convert(c) for c in q["pieces"]]
            if any(K.search(x) for x in [q["q"], q["why"], *q.get("choices", []), *q.get("pieces", [])]):
                tests[q["id"]] = e
    for f in sorted(glob.glob(f"{ROOT}/reading/*.json")):
        for p in json.load(open(f, encoding="utf-8"))["passages"]:
            add(p["title"])
            for q in p["questions"]:
                e = {"q": convert(q["q"]), "choices": [convert(c) for c in q["choices"]], "why": convert(q["why"])}
                if any(K.search(x) for x in [q["q"], q["why"], *q["choices"]]): tests[q["id"]] = e
    for f in sorted(glob.glob(f"{ROOT}/listening/*.json")):
        for it in json.load(open(f, encoding="utf-8"))["items"]:
            e = {"choices": [convert(c) for c in it["choices"]], "why": convert(it["why"])}
            if any(K.search(x) for x in [it["why"], *it["choices"]]): tests[it["id"]] = e
    left = [s for s in list(strings.values()) + [x for e in tests.values() for v in e.values() for x in (v if isinstance(v, list) else [v])] if K.search(s)]
    assert not left, f"kanji left: {left[:5]}"
    json.dump({"strings": strings, "tests": tests}, open(f"{ROOT}/kana.json", "w", encoding="utf-8"), ensure_ascii=False, indent=0, sort_keys=True)
    print(f"{len(strings)} strings, {len(tests)} test questions")
    if "--review" in sys.argv:
        for (k, r), src in sorted(seen.items(), key=lambda x: (x[1], x[0])):
            print(f"{src:9} {k} → {r}")

if __name__ == "__main__":
    main()

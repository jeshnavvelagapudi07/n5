"""Builds data/n5/*.json and docs/n5-syllabus.md for the n5 repo.

Usage: python3 -I tools/build_n5.py <unused> <kanji-data dir> <repo dir>
Run tools/build_vocab.py first: word counts come from data/n5/vocab/.
Kanji readings/meanings come from kanji-data (MIT) / KANJIDIC (CC BY-SA 4.0).
"""
import json, math, sys, yaml, pathlib

mds, kdir, repo = map(pathlib.Path, sys.argv[1:4])
kd = json.load(open(kdir / "kanji.json", encoding="utf-8"))

# (theme, can-do goal, [(pattern, function)], kanji, bonus kanji)
L = {
 1: ("Introductions", "Introduce yourself: name, country, job, age.",
     [("N1 は N2 です", "N1 is N2 (topic + polite statement)"),
      ("N1 は N2 じゃ（では）ありません", "N1 is not N2"),
      ("…か", "turning a sentence into a yes/no question"),
      ("N も", "also / too"),
      ("N1 の N2", "N2 belonging to / of N1 (affiliation)"),
      ("～さん／～ちゃん／～じん", "name suffixes; nationality"),
      ("なんさい／おいくつ", "asking age")],
     "日本人学生", ""),
 2: ("Things around you", "Ask what something is and whose it is.",
     [("これ／それ／あれ", "this / that / that over there (pronouns)"),
      ("この／その／あの N", "this / that N (before a noun)"),
      ("そうです／そうじゃありません", "short yes/no answers"),
      ("S1 か、S2 か", "choice question: A or B?"),
      ("N1 の N2 (about / owner)", "a book ABOUT…, the bag OF…"),
      ("N の (pronoun)", "the one belonging to N"),
      ("そうですか", "I see (acknowledging new info)")],
     "先何名前", ""),
 3: ("Places & prices", "Ask where places are and how much things cost.",
     [("ここ／そこ／あそこ／こちら…", "place words, polite direction words"),
      ("N は 場所 です", "N is at (place)"),
      ("どこ／どちら", "where / which way (polite)"),
      ("N1 の N2 (origin / maker)", "a Japanese car, a watch made by…"),
      ("いくら", "how much (price)"),
      ("お～", "polite prefix")],
     "円百千万", ""),
 4: ("Time & daily routine", "Tell the time and describe your daily schedule.",
     [("いま ～じ ～ふん です", "telling the time"),
      ("V ます／ません／ました／ませんでした", "polite verb: present, negative, past, past negative"),
      ("N(time) に V", "at (a specific time)"),
      ("N1 から N2 まで", "from N1 until N2"),
      ("N1 と N2", "N1 and N2 (listing nouns)"),
      ("～ね", "sentence ending seeking agreement")],
     "時半今毎", ""),
 5: ("Going places", "Say where, when, how and with whom you go.",
     [("N(place) へ 行きます／来ます／帰ります", "go / come / return to"),
      ("どこ[へ]も 行きません", "not going anywhere (question word + も + negative)"),
      ("N(vehicle) で 行きます", "by (means of transport)"),
      ("N(person) と V", "together with someone"),
      ("いつ", "when"),
      ("～よ", "sentence ending: telling new info")],
     "一二三四五", ""),
 6: ("Actions & invitations", "Talk about what you do and invite someone.",
     [("N を V", "object marker"),
      ("N を します", "do (sport, homework, …)"),
      ("なに を しますか", "what do you do?"),
      ("N(place) で V", "where an action happens"),
      ("V ませんか", "won't you…? (invitation)"),
      ("V ましょう", "let's…")],
     "六七八九十", ""),
 7: ("Giving, receiving & tools", "Talk about gifts and how you do things.",
     [("N(tool/means) で V", "with / by means of"),
      ("「word」は ～語 で なんですか", "how do you say … in (language)?"),
      ("N(person) に あげます／かします／おしえます", "give / lend / teach TO someone"),
      ("N(person) に／から もらいます／かります／ならいます", "receive / borrow / learn FROM someone"),
      ("もう V ました", "already did")],
     "月火水木金土", ""),
 8: ("Describing things", "Describe people, places and things with adjectives.",
     [("N は な-adj [な] です", "na-adjective predicate"),
      ("N は い-adj です", "i-adjective predicate"),
      ("じゃありません／～くないです", "adjective negatives"),
      ("な-adj な N／い-adj N", "adjective before a noun"),
      ("とても／あまり (+neg.)", "very / not very"),
      ("N は どうですか／どんな N", "how is…? / what kind of N?"),
      ("S1 が、S2", "but (contrast)"),
      ("どれ", "which one (of three or more)")],
     "大小高白山", ""),
 9: ("Likes, skills & reasons", "Say what you like, what you can do, and why.",
     [("N が あります／わかります", "have / understand"),
      ("N が すき／きらい／じょうず／へた です", "like / dislike / good at / bad at"),
      ("よく／だいたい／たくさん／すこし／あまり／ぜんぜん", "degree & quantity adverbs"),
      ("S1 から、S2", "because S1, S2"),
      ("どうして", "why")],
     "語話聞読書", ""),
10: ("Where things are", "Say where people and things are located.",
     [("N が あります／います", "there is (thing / living being)"),
      ("場所 に N が あります／います", "at (place) there is N"),
      ("N は 場所 に あります／います", "N is at (place)"),
      ("N1 の 上／下／前／うしろ／中／となり…", "position words"),
      ("N1 や N2 [など]", "N1, N2 and so on (non-exhaustive list)")],
     "上下中外右左", ""),
11: ("Counting & duration", "Count things and people, say how long something takes.",
     [("～つ／～人／～だい／～まい／～かい", "counters"),
      ("quantity + V", "position of quantities in a sentence"),
      ("期間 に ～回 V", "frequency: …times per period"),
      ("quantity だけ／N だけ", "only"),
      ("～かかります", "it takes (time / money)")],
     "男女子年", ""),
12: ("Past & comparison", "Talk about the past and compare things.",
     [("N／な-adj でした・じゃありませんでした", "past of nouns / na-adjectives"),
      ("い-adj かったです・くなかったです", "past of i-adjectives"),
      ("N1 は N2 より adj です", "N1 is more … than N2"),
      ("N1 と N2 と どちらが adj ですか／N1 の ほうが", "which is more…? / N1 is"),
      ("N[の 中] で なに／どこ／だれ／いつ が いちばん adj ですか", "superlative: the most…")],
     "天気雨川", ""),
13: ("Wants & purpose", "Say what you want and the purpose of going somewhere.",
     [("N が ほしいです", "I want (a thing)"),
      ("V(ます-stem) たいです", "I want to do"),
      ("場所 へ V(stem)／N に 行きます", "go somewhere in order to…"),
      ("どこか／なにか", "somewhere / something"),
      ("ご～", "polite prefix")],
     "行来食見", ""),
14: ("Te-form & requests", "Make requests, offer help, describe ongoing actions.",
     [("Verb groups I / II / III", "how verbs are classified"),
      ("V て-form", "how to build the て-form"),
      ("V て ください", "please do…"),
      ("V て います (progressive)", "is doing…"),
      ("V ましょうか", "shall I…? (offer)"),
      ("N が V (natural phenomena)", "describing what you see/hear")],
     "入出休", ""),
15: ("Permission & states", "Ask permission, state rules, talk about your situation.",
     [("V て も いいですか", "may I…?"),
      ("V て は いけません", "you must not…"),
      ("V て います (state / habit / job)", "result state, habitual, occupation"),
      ("しって います／すんで います", "know / live (state verbs)")],
     "国東西", ""),
16: ("Linking actions & descriptions", "Describe a sequence of actions and describe people.",
     [("V1 て、V2 て、～", "sequence of actions"),
      ("い-adj (～くて)、～", "linking i-adjectives"),
      ("N／な-adj で、～", "linking nouns / na-adjectives"),
      ("V1 て から、V2", "after doing V1"),
      ("N1 は N2 が adj", "N1 has an adj N2 (e.g. tall, long hair)"),
      ("どうやって／どの N", "how (method) / which N")],
     "南北電車", ""),
17: ("Nai-form & obligation", "Say what you must and don't have to do.",
     [("V ない-form", "how to build the plain negative"),
      ("V ないで ください", "please don't…"),
      ("V なければ なりません", "must…"),
      ("V なくても いいです", "don't have to…"),
      ("N(object) は (topic)", "making the object the topic"),
      ("N(time) までに V", "by (deadline)")],
     "父母友", ""),
18: ("Dictionary form & ability", "Talk about abilities and hobbies; say what you do before something.",
     [("V dictionary form", "how to build the plain present"),
      ("N／V る こと が できます", "can do"),
      ("しゅみ は V る こと です", "my hobby is …ing"),
      ("V1 る／N の／quantity まえに、V2", "before…"),
      ("なかなか (+neg.)", "not easily"),
      ("ぜひ", "by all means")],
     "長間", ""),
19: ("Ta-form & experiences", "Talk about past experiences and list activities.",
     [("V た-form", "how to build the plain past"),
      ("V た こと が あります", "have done before (experience)"),
      ("V たり、V たり します", "do things like A and B"),
      ("い-adj (～く)／な-adj に／N に なります", "become"),
      ("そうですね", "yes, let me see (agreeing / thinking)")],
     "午後校", ""),
20: ("Plain (casual) style", "Speak casually with friends and family.",
     [("普通体 (plain style)", "polite vs plain forms for all word types"),
      ("Plain-style conversation", "dropping particles, question intonation, うん／ううん"),
      ("～けど", "but (casual)")],
     "", "会社手"),
21: ("Opinions & quoting", "Give opinions and report what someone said.",
     [("plain と おもいます", "I think that…"),
      ("「…」／plain と いいます", "say that… (quoting)"),
      ("plain でしょう？", "…right? (seeking confirmation)"),
      ("N1(place) で N2 が あります", "(event) takes place at"),
      ("N(occasion) で", "at / during (an occasion)"),
      ("N でも V", "or something (suggestion)"),
      ("V ないと…", "I have to… (casual)")],
     "", "曜週朝"),
22: ("Noun-modifying clauses", "Describe people and things with whole clauses.",
     [("Clause (plain form) + N", "relative clauses: the person who…"),
      ("V る 時間／約束／用事 が あります", "have time / plans to…"),
      ("Clause が の (subject in clause)", "subject marker inside a modifying clause")],
     "", "飲物茶"),
23: ("When & natural results", "Say when something happens and what happens if…",
     [("V る／V ない／adj／N の とき、～", "when…"),
      ("V る とき vs V た とき", "timing nuance of とき"),
      ("V る と、～", "whenever / if (natural consequence)"),
      ("N が adj／V", "describing states"),
      ("N(place) を V (movement)", "cross / walk along a place")],
     "", "店新少"),
24: ("Giving & receiving favors", "Talk about favors done for you and for others.",
     [("くれます", "someone gives (to me)"),
      ("V て あげます／もらいます／くれます", "do a favor / receive a favor"),
      ("N(person) が V", "who did it (subject focus)")],
     "", "教方自"),
25: ("Conditionals & concession", "Talk about conditions and \"even if\".",
     [("plain past ら、～ (たら)", "if… (conditional)"),
      ("V たら、～", "when / after… (completed)"),
      ("V て も／い-adj くても／な-adj・N でも", "even if…"),
      ("もし／いくら", "if (emphasis) / no matter how")],
     "", "家帰歩"),
}

# 120 kanji, grouped by lesson topic. Sources of the set:
#  core  = current N5 list (79, J. Waller / tanos.co.uk)
#  old   = also on the pre-2010 Level 4 list (+24 = 103)
#  extra = very common in lessons 1-25 vocabulary (+17 = 120)
KANJI = {
  1: "日本人学生先何名",  2: "一二三四五六七",   3: "八九十百千万円",
  4: "時分半今朝昼",      5: "午前後行来帰",     6: "食飲見聞読書",
  7: "月火水木金土曜",    8: "大小高安新古",     9: "語話字歌",
 10: "上下中外右左",     11: "男女子年週",       12: "天気雨空多少",
 13: "買物店肉魚",       14: "入出立休",         15: "国東西南北",
 16: "手足目口耳",       17: "父母友家",         18: "電車駅道",
 19: "山川長間",         20: "会社白",           21: "言方",
 22: "花茶",             23: "歩毎校",           24: "教館屋",
 25: "自事",
}

PART = 12  # target words per vocab part

def tier(ch):
    v = kd[ch]
    if v.get("jlpt_new") == 5: return "core"
    if v.get("jlpt_old") == 4: return "old"
    return "extra"

def kanji_entry(ch, lesson):
    v = kd[ch]
    return {
        "char": ch, "lesson": lesson, "list": tier(ch),
        "strokes": v["strokes"],
        "meanings": [m for m in v["meanings"] if "radical" not in m.lower()][:4],
        "on": v["readings_on"], "kun": v["readings_kun"],
    }

def grammar_for(i, outline):
    """Prefer the detailed grammar file's pattern/title when it exists."""
    f = repo / "data" / "n5" / "grammar" / f"lesson-{i:02d}.json"
    if f.exists():
        pts = json.load(open(f, encoding="utf-8"))["points"]
        assert len(pts) == len(outline), f"lesson {i}: outline and grammar file differ"
        return [{"id": p["id"], "pattern": p["pattern"], "function": p["title"], "file": f"grammar/lesson-{i:02d}.json"} for p in pts]
    return [{"id": f"n5-l{i}-g{j+1}", "pattern": p, "function": f} for j, (p, f) in enumerate(outline)]

lessons, kanji = [], []
for i, (theme, goal, grammar, _kc, _bonus) in L.items():
    vf = json.load(open(repo / "data" / "n5" / "vocab" / f"lesson-{i:02d}.json", encoding="utf-8"))
    n, parts = len(vf["words"]), vf["parts"]
    lessons.append({
        "id": i, "level": "N5", "theme": theme, "canDo": goal,
        "vocab": {"count": n, "parts": parts, "file": f"vocab/lesson-{i:02d}.json"},
        "grammar": grammar_for(i, grammar),
        "kanji": list(KANJI[i]),
        "checkpointAfter": i % 5 == 0,
    })
    kanji += [kanji_entry(c, i) for c in KANJI[i]]

chars = [k["char"] for k in kanji]
assert len(chars) == len(set(chars)) == 120, (len(chars), len(set(chars)))
n5new = {c for c, v in kd.items() if v.get("jlpt_new") == 5}
n5old = {c for c, v in kd.items() if v.get("jlpt_old") == 4}
assert (n5new | n5old) <= set(chars), (n5new | n5old) - set(chars)
count = {t: sum(k["list"] == t for k in kanji) for t in ("core", "old", "extra")}

out = repo / "data" / "n5"; out.mkdir(parents=True, exist_ok=True)
json.dump(lessons, open(out / "lessons.json", "w", encoding="utf-8"), ensure_ascii=False, indent=2)
json.dump(kanji, open(out / "kanji.json", "w", encoding="utf-8"), ensure_ascii=False, indent=2)

# Human-readable syllabus
md = ["# N5 syllabus — lesson by lesson", "",
      "Lessons follow the order of *Minna no Nihongo Shokyu I* (lessons 1–25). "
      "Grammar wording, goals and kanji placement are our own. "
      "Generated from `data/n5/lessons.json` by `tools/build_n5.py` — edit the script, not this file.", "",
      "## Kanji: why 120?", "",
      "There has been no official JLPT kanji list since 2010, so lists differ. We teach **120**:", "",
      f"- **{count['core']}** from the current N5 list (Jonathan Waller / tanos.co.uk), used by most sites",
      f"- **+{count['old']}** from the old Level 4 list (103 kanji in total)",
      f"- **+{count['extra']}** that appear very often in the vocabulary of lessons 1–25 (曜, 朝, 物, 茶, …)", "",
      "Each kanji in `data/n5/kanji.json` has a `list` field (`core` / `old` / `extra`), so the site can label them.", "",
      "| Lesson | Theme | Words (parts) | Grammar points | Kanji |", "|---|---|---|---|---|"]
for l in lessons:
    md.append(f"| {l['id']} | {l['theme']} | {l['vocab']['count']} ({l['vocab']['parts']}) | {len(l['grammar'])} | {''.join(l['kanji'])} |")
    if l["checkpointAfter"]:
        md.append(f"| ✅ | **Checkpoint test: lessons {l['id']-4}–{l['id']}** | | | |")
md += ["", f"Totals: {sum(l['vocab']['count'] for l in lessons)} words, "
       f"{sum(len(l['grammar']) for l in lessons)} grammar points, {len(kanji)} kanji.", ""]
for l in lessons:
    md += [f"## Lesson {l['id']} — {l['theme']}", "", f"**Can-do:** {l['canDo']}", "",
           f"**Vocabulary:** {l['vocab']['count']} words in {l['vocab']['parts']} parts", "", "**Grammar:**", ""]
    md += [f"{j+1}. `{g['pattern']}` — {g['function']}" for j, g in enumerate(l["grammar"])]
    md += ["", "**Kanji:** " + "、".join(
        f"{k['char']} ({', '.join(k['meanings'][:2]).lower()})" for k in kanji if k["lesson"] == l["id"]), ""]
open(repo / "docs" / "n5-syllabus.md", "w", encoding="utf-8").write("\n".join(md))
print(len(lessons), "lessons;", len(kanji), "kanji", count)

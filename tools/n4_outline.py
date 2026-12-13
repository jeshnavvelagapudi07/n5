"""N4 outline: lessons 26–50 in Minna no Nihongo order (themes, goals, grammar points), our own wording.

Usage: python3 -I tools/n4_outline.py <minna-no-ds.yaml> <repo dir>
Writes data/n4/outline.json and docs/n4-syllabus.md. Word counts come from MinnaNoDS
(only counted, never copied). The full lesson data (vocab, grammar files, kanji) is built later,
the same way as N5.
"""
import json, math, sys, pathlib, yaml

mds, repo = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2])
ds = yaml.safe_load(open(mds, encoding="utf-8"))

# lesson: (theme, can-do goal, [(pattern, function)])
L = {
 26: ("Explaining & asking for reasons", "Explain a situation and politely ask for help or advice.",
      [("～んです", "explaining, or asking for an explanation"),
       ("～んですが、～ていただけませんか", "politely asking a favour after explaining"),
       ("～たら いいですか", "asking what you should do")]),
 27: ("What you can do", "Say what you can and can't do, see and hear.",
      [("V-potential (書けます, 食べられます)", "can do"),
       ("見えます／聞こえます", "can be seen / heard (on its own)"),
       ("できます (completed)", "something gets built or made"),
       ("N しか ～ない", "only (with a negative verb)"),
       ("N は (contrast)", "contrasting two things")]),
 28: ("Doing two things at once", "Describe habits and give several reasons.",
      [("V-ます stem + ながら", "while doing (two actions at once)"),
       ("～ています (habit)", "doing something regularly"),
       ("～し、～し", "listing reasons: and also…"),
       ("それで", "and so / that's why")]),
 29: ("States & mistakes", "Describe how things are and say something went wrong.",
      [("～ています (result)", "a state after a change: the door is open"),
       ("～て しまいました", "completely did / did by mistake (regret)"),
       ("～て しまいます", "will get it done"),
       ("N(place) に 忘れました", "left something somewhere")]),
 30: ("Getting ready", "Talk about preparations and how things have been set.",
      [("～て あります", "has been done (on purpose) and stays so"),
       ("～て おきます", "do in advance / leave as it is"),
       ("まだ ～ています", "still (doing / in a state)"),
       ("それは ～ですね", "reacting to what someone said")]),
 31: ("Plans & intentions", "Talk about your plans and intentions.",
      [("Volitional form (行こう, 食べよう)", "let's… (casual)"),
       ("～(よ)う と 思っています", "I'm thinking of doing"),
       ("V-dict／V-ない つもりです", "I intend to / not to"),
       ("N の／V-dict 予定です", "it's planned / scheduled"),
       ("まだ ～ていません", "haven't done yet")]),
 32: ("Advice & guesses", "Give advice and say how likely something is.",
      [("V-た／V-ない ほうが いいです", "you'd better (not)"),
       ("～でしょう", "probably / I expect"),
       ("～かもしれません", "might / maybe"),
       ("きっと／たぶん／もしかしたら", "how sure you are")]),
 33: ("Signs & messages", "Read signs and pass on a message.",
      [("Imperative and prohibitive forms (行け, 行くな)", "orders and 'don't' (signs, sports, emergencies)"),
       ("～と 読みます／～と 書いて あります", "it reads / it says"),
       ("X は Y という 意味です", "X means Y"),
       ("～と 伝えて いただけませんか", "could you pass on that…")]),
 34: ("Following instructions", "Follow and give step-by-step instructions.",
      [("V-た／N の とおりに", "exactly as (shown, said)"),
       ("V-た／N の あとで", "after"),
       ("V-て／V-ないで (manner)", "doing it with / without…"),
       ("V-ないで (instead)", "instead of doing")]),
 35: ("If…", "Talk about conditions and give tips.",
      [("Conditional ～ば", "if (condition)"),
       ("N なら", "if it's about N / as for N"),
       ("question word + ～ば いいですか", "what / where should I…?"),
       ("～ば ～ほど", "the more…, the more…")]),
 36: ("Habits & changes", "Talk about efforts to build a habit and about changes.",
      [("V-dict／V-ない ように", "so that / in order to (a state)"),
       ("V-dict ように なります", "come to be able to / start to"),
       ("V-dict／V-ない ように して います", "make a point of (not) doing"),
       ("～ように して ください", "please try to")]),
 37: ("Passive", "Say what was done to someone or something.",
      [("Passive verbs (言われます, 褒められます)", "be done (by someone)"),
       ("N1 に N2 を passive", "have something of yours done to you"),
       ("N は passive (facts)", "is held / is made (general facts)"),
       ("N に よって", "by (a creator or inventor)")]),
 38: ("Turning verbs into nouns", "Talk about hobbies and things you forgot or know.",
      [("V-dict の は ～です", "doing… is (adjective)"),
       ("V-dict の が 好きです／上手です", "like / good at doing"),
       ("V-dict の を 忘れました", "forgot to do"),
       ("V(plain) の を 知って いますか", "do you know that…"),
       ("V(plain) の は N です", "the one who / when / where… is N")]),
 39: ("Reasons & feelings", "Explain the cause of feelings and give polite reasons.",
      [("～て／～くて／～で (cause)", "because (feelings, results)"),
       ("N で (cause)", "because of (accidents, illness, weather)"),
       ("～ので", "because (polite, soft)"),
       ("途中で", "on the way")]),
 40: ("Questions inside sentences", "Ask about things you're not sure of and try things.",
      [("question word ～か、～", "embedded question: I don't know where…"),
       ("～か どうか、～", "whether or not"),
       ("～て みます", "try doing"),
       ("い-adj → ～さ", "nouns of degree: length, height")]),
 41: ("Giving & receiving politely", "Thank people for favours with the right level of respect.",
      [("いただきます／くださいます／やります", "receive / give (polite and plain)"),
       ("～て いただきます", "have someone (higher) do for me"),
       ("～て くださいます", "someone (higher) kindly does for me"),
       ("～て やります", "do for someone (lower, or animals)"),
       ("N に V", "for (a purpose: 結婚のお祝いに)")]),
 42: ("Purpose & use", "Say what something is for and how much it takes.",
      [("V-dict／N の ために", "in order to / for the sake of"),
       ("V-dict の に (use)", "useful / needed for"),
       ("number + は／も", "at least / as many as")]),
 43: ("Looks like…", "Describe how things look and step out for a moment.",
      [("～そうです (looks)", "looks like / seems about to"),
       ("～て 来ます", "go and come back"),
       ("～て くれませんか", "would you (casual request)")]),
 44: ("Too much, easy & hard", "Say something is too much, easy or hard, and decide.",
      [("～すぎます", "too (much)"),
       ("V-ます stem + やすい／にくい", "easy / hard to do"),
       ("～く／～に します", "make it (adjective)"),
       ("N に します", "decide on N")]),
 45: ("In case of…", "Talk about what to do in an emergency and surprises.",
      [("～場合は", "in case of / if it happens"),
       ("～のに", "even though (surprise, complaint)")]),
 46: ("Timing", "Say when something happened or is about to happen.",
      [("V-dict ところです", "about to do"),
       ("V-て いる ところです", "in the middle of doing"),
       ("V-た ところです", "have just done"),
       ("V-た ばかりです", "only just did (feels recent)"),
       ("～はずです", "should be / it's expected")]),
 47: ("Hearsay & impressions", "Pass on news and say how things seem.",
      [("plain form + そうです (hearsay)", "I heard that"),
       ("～ようです", "it seems (from what I see)"),
       ("声／音／におい／味 が します", "I can hear / smell / taste")]),
 48: ("Making & letting", "Talk about making or letting someone do things.",
      [("Causative verbs (行かせます)", "make / let someone do"),
       ("～させて いただけませんか", "please let me (very polite)")]),
 49: ("Respectful language", "Use respectful language about customers and teachers.",
      [("Respectful verbs (いらっしゃいます, 召し上がります)", "special respectful verbs"),
       ("お V-ます stem に なります", "respectful form of most verbs"),
       ("～(ら)れます (respect)", "respectful passive-looking form"),
       ("お／ご ～ください", "polite request")]),
 50: ("Humble language", "Talk about yourself humbly at work and in formal letters.",
      [("Humble verbs (参ります, いただきます, 申します)", "special humble verbs"),
       ("お V-ます stem します", "humble form of most verbs"),
       ("ご N します", "humble form of する nouns"),
       ("～で ございます", "very polite です")]),
}

def word_count(n):
    return len(ds[f"lesson-{n:02d}"])

lessons = []
for n, (theme, can, gram) in L.items():
    c = word_count(n)
    lessons.append({"id": n, "level": "N4", "theme": theme, "canDo": can,
                    "vocab": {"approx": c, "parts": math.ceil(c / 12)},
                    "grammar": [{"id": f"n4-l{n}-g{k + 1}", "pattern": p, "function": f} for k, (p, f) in enumerate(gram)]})

out = repo / "data" / "n4"
out.mkdir(parents=True, exist_ok=True)
json.dump({"level": "N4", "lessons": lessons, "checkpoints": [[26, 30], [31, 35], [36, 40], [41, 45], [46, 50]]},
          open(out / "outline.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)

md = ["# N4 syllabus — lesson by lesson (outline)", "",
      "Lessons follow the order of *Minna no Nihongo Shokyu II* (lessons 26–50). Themes, goals and grammar wording are our own.",
      "Generated from `tools/n4_outline.py` — edit the script, not this file. Word counts are approximate until the vocabulary is built.", "",
      "| Lesson | Theme | Goal | Words | Grammar |", "|---|---|---|---|---|"]
for l in lessons:
    md.append(f"| {l['id']} | {l['theme']} | {l['canDo']} | ~{l['vocab']['approx']} ({l['vocab']['parts']}) | {len(l['grammar'])} |")
    if l["id"] % 5 == 0:
        md.append(f"| ✅ | **Checkpoint test: lessons {l['id'] - 4}–{l['id']}** | | | |")
md += ["", "## Grammar points", ""]
for l in lessons:
    md.append(f"### Lesson {l['id']} · {l['theme']}")
    md += [f"- **{g['pattern']}** — {g['function']}" for g in l["grammar"]]
    md.append("")
total_w = sum(l["vocab"]["approx"] for l in lessons)
total_g = sum(len(l["grammar"]) for l in lessons)
md += [f"**Totals:** about {total_w} words, {total_g} grammar points, 25 lessons, 5 checkpoints, N4 mock exams.", ""]
open(repo / "docs" / "n4-syllabus.md", "w", encoding="utf-8").write("\n".join(md))
print(f"{len(lessons)} lessons, ~{total_w} words, {total_g} grammar points")

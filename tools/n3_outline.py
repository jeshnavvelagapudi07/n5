"""Build the N3 outline and the unit table in docs/n3-syllabus.md.
Run python3 -I tools/n3_outline.py from the repository root.
"""
import json
from pathlib import Path

# Each row gives a theme, an observable goal, then six grammar functions.
UNITS = """Everyday routines|Explain a new habit and when it fits into your day.|decide for yourself|a decision made for you|while there is still time|each time|while you are at it|tend to
Making a home|Describe the state of a room and what you still need to finish.|leave a state unchanged|leave something unattended|covered in|partly done|begin an action|finish an action
In the kitchen|Give cooking instructions and suggest a substitute ingredient.|do completely|freshly made|discover by trying|in place of|an approximate degree|without doing
Shopping and services|Compare two offers and explain whether a service met your expectations.|compared with|considering|less than|even|in contrast to|as well as
Health and habits|Describe a symptom, explain a risk and offer advice.|show slight signs|try to act|a risk of|practical advice|what someone should do|cannot help doing
On the move|Explain a delay and put the events of a journey in order.|the instant after|at the same time|just as|in the middle of|thanks to|because of an unwelcome cause
Planning a trip|Choose a route and explain which travellers it suits.|designed for|suitable for|varies according to|over a span|throughout or by means of|sometimes happens
Weather and emergencies|Follow a weather warning and explain how conditions are changing.|as something changes|in step with|keeps changing in one direction|almost happened|from one area or time to another|centred on
Events and free time|Recommend an activity and negotiate a change of plans.|to such an extent|no alternative|exactly this|do little else|casual examples|rather than
In the neighbourhood|Discuss a local project from different residents’ points of view.|in the role of|concerning|about a topic|from someone's perspective|starting with|prompted by
Learning to learn|Describe a study routine and a breakthrough in your learning.|start suddenly|keep doing|do over|do deeply|realise only after|an established rule
Finding work|Discuss job requirements and ask for a chance to try a task.|be made to do|ask to be allowed|in a setting|because of a circumstance|more than just|except for
Meetings and projects|Agree on what must happen before a team can move ahead.|unless a condition is met|after a preliminary step|now that you have committed|as long as|as soon as|a personal rule
Getting your point across|Clarify a misunderstood expression and rephrase an opinion.|casual quotation or topic|on hearing a name|speaking of|define a term|qualify a statement|put it another way
Manners and respect|Welcome a guest, make a polite request and explain your role.|a considerate request|act with permission|offer a service humbly|request a favour formally|respectful identification|humble ongoing action
Friendships|Explain a friend’s behaviour and decline an invitation tactfully.|that explains it|impossible|qualify a conclusion|cannot in the circumstances|no need to|seems like
Family and life changes|Recall a family tradition and describe how someone has changed.|surprising for|typical of|having a tendency|used to|change up to now|a general truth
Feelings and reactions|Share a strong reaction and interpret how another person feels.|overwhelming feeling|cannot help feeling|outward signs of a feeling|an emotional introduction|surprise or disbelief|a wish
Choices and challenges|Compare difficult options and express determination.|even if|even assuming|rather than face|possible with reservations|without doing|resolve to succeed
Arts and culture|Describe a performance and explain what inspired it.|as if|pretend to|by means of|based on|called by the name|strong inference
Everyday technology|Explain how a device works and a problem it helps you avoid.|not necessarily|manage without|designed to|per unit|at each interval|all you need to do
News and media|Summarise a report and distinguish a source from an inference.|according to|pass on a message|report or interpret|generally considered|believed by observers|judging from
The environment|Discuss an environmental trend and balance benefits against costs.|one measure is not enough|in the process of|the other side|according to needs|together with|on the other hand
Society and the economy|Explain a change in prices or jobs using a simple statistic.|if only|beyond a single group|in place of|all the more because|from the fact that|account for a share
Looking ahead|Reflect on an earlier plan and describe an alternative future.|change from now on|an earlier intention|consider doing|regret a missed opportunity|hope for an outcome|suppose that""".splitlines()

PATTERNS = """
～ことにする ～ことになる ～うちに ～たびに ～ついでに ～がち
～まま ～っぱなし ～だらけ ～かけ ～始める ～終わる
～切る ～たて ～てみると ～代わりに ～くらい ～ずに
～に比べて ～わりに ～ほど…ない ～さえ ～に対して ～だけでなく
～気味 ～ようとする ～おそれがある ～ことだ ～べきだ ～ずにはいられない
～たとたんに ～と同時に ～ところに ～最中に ～おかげで ～せいで
～向け ～向き ～によって違う ～にわたって ～を通して ～こともある
～につれて ～にしたがって ～一方だ ～そうになる ～から…にかけて ～を中心に
～ほど ～しかない ～こそ ～てばかりいる ～なんか ～というより
～として ～に関して ～について ～にとって ～をはじめ ～をきっかけに
～出す ～続ける ～直す ～込む ～て初めて ～ことになっている
～させられる ～させてほしい ～において ～ため ～ばかりか ～以外
～ないことには ～上で ～からには ～限り ～次第 ～ことにしている
～って ～というと ～といえば ～というのは ～といっても ～というか
～ていただけないでしょうか ～させていただく お～いたす お～願えますか ～でいらっしゃる ～ております
～わけだ ～わけがない ～わけではない ～わけにはいかない ～ことはない ～みたいだ
～にしては ～らしい ～っぽい ～たものだ ～てきた ～ものだ
～てたまらない ～てしょうがない ～がる ～ことに ～なんて ～といい
たとえ～ても ～としても ～くらいなら ～ないことはない ～ことなく ～てみせる
まるで～ようだ ～ふりをする ～によって（手段） ～をもとに ～という名の ～に違いない
～とは限らない ～ないで済む ～ようになっている ～につき ～ごとに ～ばいいだけだ
～によると ～とのことだ ～ということだ ～とされている ～とみられる ～から見ると
～ばいいというものではない ～つつある ～反面 ～に応じて ～とともに ～一方で
～さえ…ば ～に限らず ～に代わって ～だけに ～ことから ～を占める
～ていく ～つもりだった ～ようかと思う ～ばよかった ～ように願う ～としたら
""".strip().splitlines()


def build():
    lessons = []
    table = ["## Lesson sequence", "", "Each lesson has four vocabulary parts, six grammar points and a target of about 15 kanji.", "",
             "| Lesson | Theme | Goal | Grammar |", "| --- | --- | --- | --- |"]
    for n, (row, patterns) in enumerate(zip(UNITS, PATTERNS, strict=True), 51):
        theme, goal, *functions = row.split("|")
        grammar = [{"id": f"n3-l{n}-g{i}", "pattern": pat, "function": fn}
                   for i, (pat, fn) in enumerate(zip(patterns.split(), functions, strict=True), 1)]
        assert len(grammar) == 6
        lessons.append(dict(id=n, level="N3", theme=theme, canDo=goal, vocab={"approx": 68, "parts": 4}, grammar=grammar))
        table.append(f"| {n} | {theme} | {goal} | {' · '.join(patterns.split())} |")
    assert len(lessons) == 25
    outline = dict(level="N3", lessons=lessons, checkpoints=[[i, i+4] for i in range(51, 76, 5)])
    directory = Path("data/n3")
    directory.mkdir(parents=True, exist_ok=True)
    (directory / "outline.json").write_text(json.dumps(outline, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    syllabus = Path("docs/n3-syllabus.md")
    intro = syllabus.read_text(encoding="utf-8").split("## Lesson sequence")[0].rstrip()
    syllabus.write_text(intro + "\n\n" + "\n".join(table) + "\n", encoding="utf-8")


if __name__ == "__main__":
    build()

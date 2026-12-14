"""Helpers for the N4 checkpoint and mock sets (original content).
Each set file lists reading passages and listening items with the right answer first;
tools/check_sets.py --shuffle mixes the choices once."""
import json, pathlib

ROOT = pathlib.Path(__file__).resolve().parents[3]


class Set:
    def __init__(self, name, prefix, upto):
        self.name, self.prefix, self.upto = name, prefix, upto
        self.passages, self.items = [], []

    # Reading: lines are (kanji text, kana text, English); questions are (q, choices, why), answer first.
    def P(self, kind, title, lines, questions):
        self.passages.append({"type": kind, "title": title, "text": [l[0] for l in lines], "kana": [l[1] for l in lines],
                              "en": [l[2] for l in lines], "questions": [{"q": q, "choices": c, "answer": 0, "why": w} for q, c, w in questions]})

    # Listening: lines are (speaker, kanji, kana).
    def task(self, kind, intro, script, question, choices, en, why):
        self.items.append({"type": kind, "intro": T(*intro), "script": [L(*x) for x in script], "question": T(*question),
                           "choices": choices, "answer": 0, "en": en, "why": why})

    def expression(self, sit, en, choices, why):
        self.items.append({"type": "expression", "situation": {"ja": sit[0], "kana": sit[1], "en": en}, "script": [], "choices": choices, "answer": 0, "why": why})

    def response(self, sp, ja, kana, choices, why):
        self.items.append({"type": "response", "script": [L(sp, ja, kana)], "choices": choices, "answer": 0, "why": why})

    def save(self):
        old = {}
        practice = []
        for kind in ("reading", "listening"):
            f = ROOT / f"data/n4/{kind}/{self.name}.json"
            if f.exists():  # keep the shuffled order of questions that did not change
                d = json.loads(f.read_text(encoding="utf-8"))
                practice.extend(p for p in d.get("passages", []) if p.get("practice"))
                for q in [q for p in d.get("passages", []) for q in p["questions"]] + d.get("items", []):
                    old[q["id"]] = q
        def keep(q):
            o = old.get(q["id"])
            if o and sorted(o["choices"]) == sorted(q["choices"]) and o["choices"][o["answer"]] == q["choices"][q["answer"]]:
                q["choices"], q["answer"], q["shuffled"] = o["choices"], o["answer"], True
            return q
        passages = []
        for i, p in enumerate(self.passages, 1):
            pid = f"{self.prefix}-r{i}"
            p["questions"] = [keep({"id": f"{pid}-q{j}", **q}) for j, q in enumerate(p["questions"], 1)]
            passages.append({"id": pid, **p})
        passages.extend(practice)
        items = [keep({"id": f"{self.prefix}-l{i}", **it}) for i, it in enumerate(self.items, 1)]
        for kind, body in (("reading", {"passages": passages}), ("listening", {"items": items})):
            f = ROOT / f"data/n4/{kind}/{self.name}.json"
            f.parent.mkdir(parents=True, exist_ok=True)
            f.write_text(json.dumps({"set": self.name, "uptoLesson": self.upto, **body}, ensure_ascii=False, indent=1), encoding="utf-8")
        print(self.name, len(passages), "passages,", len(items), "listening items")


def L(sp, ja, kana): return {"speaker": sp, "ja": ja, "kana": kana}
def T(ja, kana): return {"ja": ja, "kana": kana}

Q = [
    G(1, "今朝のニュース（　）、電車はもう動いているそうだ。", ["によると", "に向かって", "に代わって", "を通ると"], "によると → 今朝のニュースによると、電車はもう動いているそうだ。 Name the source of a report before telling someone what it said."),
    G(2, "担当者から電話があり、放送は九時に始まる（　）。", ["とのことです", "とのためです", "とのわけに", "とのものです"], "とのことです → 担当者から電話があり、放送は九時に始まるとのことです。 Pass on a message or announcement. It often sounds polite or formal, especially in a workplace."),
    G(3, "記者は一人も来なかった。つまり、取材する人がいなかった（　）。", ["ということだ", "としてのことだ", "についてことだ", "といったのだろうか"], "ということだ → 記者は一人も来なかった。つまり、取材する人がいなかったということだ。 Restate the consequence or meaning of a fact in your own words. つまり often introduces this explanation."),
    G(4, "この資料は当時の生活を知る上で重要だ（　）。", ["とされている", "をされている", "としたがっている", "のされている"], "とされている → この資料は当時の生活を知る上で重要だとされている。 Report an accepted view, classification or convention without naming a particular speaker."),
    G(5, "最新の予測では、台風は明日の朝、海岸に近づく（　）。", ["とみられる", "でみられる", "をみられる", "のみられる"], "とみられる → 最新の予測では、台風は明日の朝、海岸に近づくとみられる。 Present an informed estimate or inference in a neutral reporting style. News reports often use it for a likely cause or prediction."),
    G(6, "この表（　）、売り上げは順調に伸びているようだ。", ["から見ると", "に見ると", "まで見れば", "とは見れば"], "から見ると → この表から見ると、売り上げは順調に伸びているようだ。 Identify whose point of view you are taking or which evidence supports your judgement."),
    O(1, "市の", ["調査に", "よると", "人口が", "増えた"], 2, "そうだ。", "市の調査によると人口が増えたそうだ。 N + によると / によれば + reported information."),
    O(2, "取材の", ["時間が", "変わった", "との", "ことです"], 2, "。", "取材の時間が変わったとのことです。 Plain clause + とのことだ."),
    O(4, "この新聞は", ["国内で", "最も", "古いと", "されている"], 1, "。", "この新聞は国内で最も古いとされている。 Plain clause + とされている."),
    O(6, "読者の", ["立場から", "見ると", "説明が", "足りない"], 2, "。", "読者の立場から見ると説明が足りない。 N + から見ると / から見れば."),
]

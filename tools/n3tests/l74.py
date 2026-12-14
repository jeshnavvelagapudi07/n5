Q = [
    G(1, "水と食料さえ（　）、ほかには何もいらない。", ["あれば", "あっても", "あるのに", "あったから"], "あれば → 水と食料さえあれば、ほかには何もいらない。 Emphasize a single condition as sufficient for a result. Other conditions are treated as less important."),
    G(2, "この制度は若者（　）、高齢者も利用できる。", ["に限らず", "だけに限り", "に対する", "を通じて"], "に限らず → この制度は若者に限らず、高齢者も利用できる。 Introduce one familiar example, then broaden the statement to cover more cases."),
    G(3, "病気で欠席した市長（　）、副市長が挨拶した。", ["に代わって", "のついでに", "を中心に", "と一緒に"], "に代わって → 病気で欠席した市長に代わって、副市長が挨拶した。 Say who acts for another person or what takes over a previous role."),
    G(4, "多くの人が利用する駅（　）、安全には特に気を配っている。", ["だけに", "だけを", "だけへ", "だけまで"], "だけに → 多くの人が利用する駅だけに、安全には特に気を配っている。 Highlight a circumstance that makes the following feeling or result especially understandable."),
    G(5, "道が（　）ことから、通学路が変更された。", ["危険な", "危険に", "危険を", "危険の"], "危険な → 道が危険なことから、通学路が変更された。 Give the evidence behind a conclusion, the reason for a decision or the origin of a name."),
    G(6, "今年は女性が新入社員の六割（　）。", ["を占めた", "に占めた", "と占めた", "で占めた"], "を占めた → 今年は女性が新入社員の六割を占めた。 State how much of a total belongs to one category. This expression is common in reports on statistics."),
    O(1, "時間さえ", ["あれば", "もう少し", "詳しく", "説明できる"], 2, "。", "時間さえあればもう少し詳しく説明できる。 N + さえ + V-ば, V-ます stem + さえすれば."),
    O(2, "この問題は", ["大都市に", "限らず", "地方にも", "ある"], 2, "。", "この問題は大都市に限らず地方にもある。 N + に限らず."),
    O(3, "古い", ["制度に", "代わって", "新しい", "制度が"], 2, "始まる。", "古い制度に代わって新しい制度が始まる。 N + に代わって."),
    O(6, "若者が", ["参加者", "全体の", "半分を", "占めている"], 2, "。", "若者が参加者全体の半分を占めている。 Part + が + whole + の + proportion + を占める."),
]

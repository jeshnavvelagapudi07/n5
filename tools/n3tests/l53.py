Q = [
    G(1, "一人ではこの大きなパンを（　）。", ["食べ切れない", "食べ切りたいだ", "食べる切れない", "食べて切らない"], "食べ切れない → 一人ではこの大きなパンを食べ切れない。 Emphasise reaching the very end or using up the entire amount."),
    G(2, "（　）たての天ぷらをどうぞ。", ["揚げ", "揚げる", "揚げた", "揚げて"], "揚げ → 揚げたての天ぷらをどうぞ。 Describe something immediately after it was made, while it still feels fresh."),
    G(3, "（　）みると、予想より甘かった。", ["飲んで", "飲んだ", "飲む", "飲み"], "飲んで → 飲んでみると、予想より甘かった。 Trying something leads to a discovery, often a surprise."),
    G(4, "牛乳（　）代わりに水を入れる。", ["の", "が", "に", "を"], "の → 牛乳の代わりに水を入れる。 Replace one ingredient, person or action with another."),
    G(5, "歯でかめない（　）硬い。", ["くらい", "たびに", "ついでに", "ところで"], "くらい → 歯でかめないくらい硬い。 Use a concrete situation to show the degree of something."),
    G(6, "朝ご飯を（　）出かけた。", ["食べずに", "食べるずに", "食べないずに", "食べたずに"], "食べずに → 朝ご飯を食べずに出かけた。 Connect a skipped action to what happens instead. This is a little more formal than ないで."),
    O(1, "今日中に", ["冷蔵庫の", "肉を", "使い", "切ろう"], 1, "。", "今日中に冷蔵庫の肉を使い切ろう。 V-stem + 切る."),
    O(2, "この店では", ["作り", "たての", "豆腐が", "買える"], 1, "。", "この店では作りたての豆腐が買える。 V-stem + たて."),
    O(4, "今日は", ["肉の", "代わりに", "魚を", "焼く"], 2, "。", "今日は肉の代わりに魚を焼く。 N + の / V-dict + 代わりに."),
    O(6, "弟は", ["手を", "洗わ", "ずに", "食べ始めた"], 1, "。", "弟は手を洗わずに食べ始めた。 V-ない without ない + ずに."),
]

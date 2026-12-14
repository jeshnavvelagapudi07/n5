Q = [
    G(1, "台風が（　）につれて波が高くなった。", ["近づく", "近づき", "近づいた", "近づいて"], "近づく → 台風が近づくにつれて波が高くなった。 Two gradual changes develop together. The second tends to happen naturally."),
    G(2, "避難所の案内（　）並んでください。", ["にしたがって", "をきっかけで", "のせいに", "から見ての"], "にしたがって → 避難所の案内にしたがって並んでください。 Use a rule, instruction or signal as a guide for what you do."),
    G(3, "空は暗く（　）一方だ。", ["なる", "なって", "なった", "なり"], "なる → 空は暗くなる一方だ。 Describe a continuing trend with no sign of reversal. Speakers often express concern."),
    G(4, "大雨で家に水が（　）そうになったが、何とか防いだ。", ["入り", "入った", "入る", "入って"], "入り → 大雨で家に水が入りそうになったが、何とか防いだ。 An event comes close to happening but is avoided."),
    G(5, "今夜から明日の朝（　）大雪の予報だ。", ["にかけて", "をもとに", "がちに", "のわりに"], "にかけて → 今夜から明日の朝にかけて大雪の予報だ。 Give an approximate range in time or space, especially in forecasts."),
    G(6, "山沿い（　）大雨が降るでしょう。", ["を中心に", "で中心に", "が中心に", "と中心を"], "を中心に → 山沿いを中心に大雨が降るでしょう。 Identify the main area or focus of an event that also reaches elsewhere."),
    O(1, "日が", ["暮れるに", "つれて", "気温が", "下がった"], 2, "。", "日が暮れるにつれて気温が下がった。 V-dict / N + につれて."),
    O(3, "山火事の", ["被害は", "広がる", "一方", "だった"], 1, "。", "山火事の被害は広がる一方だった。 V-dict + 一方だ."),
    O(4, "風で", ["帽子が", "飛び", "そうに", "なった"], 1, "。", "風で帽子が飛びそうになった。 V-stem + そうになる."),
    O(5, "夕方から", ["夜に", "かけて", "風が", "強まる"], 1, "。", "夕方から夜にかけて風が強まる。 N + から + N + にかけて."),
]

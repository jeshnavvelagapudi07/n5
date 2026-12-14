Q = [
    G(1, "このアプリは人気があるが、誰にでも便利だ（　）。", ["とは限らない", "に限りなく", "を限らない", "とは限った"], "とは限らない → このアプリは人気があるが、誰にでも便利だとは限らない。 Challenge a general rule by pointing out that there may be exceptions."),
    G(2, "写真のコピーがあったので、もう一度（　）済んだ。", ["撮らないで", "撮らなく", "撮らずを", "撮らなかったで"], "撮らないで → 写真のコピーがあったので、もう一度撮らないで済んだ。 Say you avoided an expense, action or difficulty you had expected to face."),
    G(3, "充電が終わると、ランプが消える（　）。", ["ようになっている", "ようをしている", "ようだとしている", "ようでなっている"], "ようになっている → 充電が終わると、ランプが消えるようになっている。 Explain how a device or system is designed to work, especially what happens automatically."),
    G(4, "利用料は一時間（　）三百円です。", ["につき", "に比べて", "に向けて", "にわたって"], "につき → 利用料は一時間につき三百円です。 Explain how much is allowed or charged for each unit, person or use."),
    G(5, "一日に何度も更新される。新しい数字は三十分（　）表示される。", ["ごとに", "ぶりに", "ほどでさえ", "以来に"], "ごとに → 一日に何度も更新される。新しい数字は三十分ごとに表示される。 Describe a regular interval or an action that happens each time an event occurs."),
    G(6, "設定を戻すには、この項目を（　）いいだけです。", ["選べば", "選ぶとき", "選ぼう", "選ぶのに"], "選べば → 設定を戻すには、この項目を選べばいいだけです。 Present one simple action as enough to solve a problem or get a result."),
    O(1, "安い", ["商品が", "必ずしも", "悪いとは", "限らない"], 1, "。", "安い商品が必ずしも悪いとは限らない。 Plain clause + とは限らない."),
    O(2, "このサービスなら", ["店まで", "行かない", "で", "済む"], 1, "。", "このサービスなら店まで行かないで済む。 V-ない + で済む."),
    O(3, "この機械は", ["異常が", "あると", "止まる", "ように"], 1, "なっている。", "この機械は異常があると止まるようになっている。 V-dict / V-ない + ようになっている."),
    O(5, "このソフトは", ["三分", "ごとに", "作業の内容を", "保存する"], 2, "。", "このソフトは三分ごとに作業の内容を保存する。 N or quantity / V-dict + ごとに."),
]

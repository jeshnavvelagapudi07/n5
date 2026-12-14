Q = [
    G(1, "ホームに（　）とたん、電車のドアが閉まった。", ["着いた", "着く", "着いて", "着き"], "着いた → ホームに着いたとたん、電車のドアが閉まった。 A sudden, unexpected event follows immediately after the first action."),
    G(2, "ベルが（　）と同時に列車が出発した。", ["鳴る", "鳴り", "鳴って", "鳴ったら"], "鳴る → ベルが鳴ると同時に列車が出発した。 Two events coincide. Neither has to cause the other."),
    G(3, "駅で困っている（　）、先生が通りかかった。", ["ところに", "かわりに", "あとの", "つもりで"], "ところに → 駅で困っているところに、先生が通りかかった。 Describe an action in progress or at a boundary when someone arrives or something intervenes."),
    G(4, "荷物を（　）最中に大きな音がした。", ["積んでいる", "積み", "積んだら", "積んで"], "積んでいる → 荷物を積んでいる最中に大きな音がした。 An interruption happens while the first activity is in full swing."),
    G(5, "君が送ってくれた（　）、無事に電車に乗れたよ。ありがとう！", ["おかげで", "つもりで", "かわりの", "ところを"], "おかげで → 君が送ってくれたおかげで、無事に電車に乗れたよ。ありがとう！ Credit a person or circumstance for a good outcome."),
    G(6, "今朝は事故（　）バスが一時間も遅れた。", ["のせいで", "にとって", "のついでに", "に向かって"], "のせいで → 今朝は事故のせいでバスが一時間も遅れた。 Blame a person or situation for an unwanted result."),
    O(1, "バスが", ["動き", "出した", "とたんに", "転んだ"], 2, "。", "バスが動き出したとたんに転んだ。 V-た + とたんに."),
    O(3, "地図を", ["広げた", "ところに", "友達が", "来た"], 1, "。", "地図を広げたところに友達が来た。 V-dict / V-ている / V-た + ところに."),
    O(4, "橋を", ["渡っている", "最中に", "風が", "強くなった"], 1, "。", "橋を渡っている最中に風が強くなった。 V-ている / N + の + 最中に."),
    O(6, "私は", ["乗り場を", "間違えた", "せいで", "遅刻した"], 2, "。", "私は乗り場を間違えたせいで遅刻した。 V-plain / i-adj / na-adj + な / N + の + せいで."),
]

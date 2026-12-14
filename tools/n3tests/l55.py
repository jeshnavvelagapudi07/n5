Q = [
    G(1, "仕事が続いて、少し（　）気味です。", ["疲れ", "疲れる", "疲れた", "疲れて"], "疲れ → 仕事が続いて、少し疲れ気味です。 Express a mild, usually unwelcome condition or tendency."),
    G(2, "ベッドから（　）としたら、頭が痛くなった。", ["起きよう", "起きる", "起きて", "起きた"], "起きよう → ベッドから起きようとしたら、頭が痛くなった。 Show an attempt or the moment just before an action begins."),
    G(3, "この薬を飲むと眠くなる（　）あります。", ["おそれが", "おそれを", "おそれに", "おそれと"], "おそれが → この薬を飲むと眠くなるおそれがあります。 Warn that an undesirable event could happen. This is common in formal notices."),
    G(4, "体力をつけたいなら、毎日少しずつ（　）ことだ。", ["歩く", "歩いて", "歩きます", "歩き"], "歩く → 体力をつけたいなら、毎日少しずつ歩くことだ。 Recommend a specific step to someone who wants a result."),
    G(5, "気になる症状は医者に（　）べきだ。", ["相談する", "相談し", "相談した", "相談して"], "相談する → 気になる症状は医者に相談するべきだ。 Express a duty or a strong judgement about the right action."),
    G(6, "子どもの熱が高くて、心配（　）いられない。", ["せずには", "しずには", "するずには", "せないずには"], "せずには → 子どもの熱が高くて、心配せずにはいられない。 An urge or emotion is so strong that you cannot suppress the action."),
    O(1, "今日は", ["少し", "寝不足", "気味", "です"], 1, "。", "今日は少し寝不足気味です。 V-stem / N + 気味."),
    O(2, "母が", ["病院に", "電話を", "かけようと", "している"], 1, "。", "母が病院に電話をかけようとしている。 V-volitional + とする."),
    O(4, "よく眠りたいなら", ["夜は", "コーヒーを", "飲まない", "ことだ"], 2, "。", "よく眠りたいなら夜はコーヒーを飲まないことだ。 V-dict / V-ない + ことだ."),
    O(6, "かゆくて", ["腕を", "かかず", "には", "いられない"], 1, "。", "かゆくて腕をかかずにはいられない。 V-ない without ない + ずにはいられない."),
]

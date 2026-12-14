Q = [
    G(1, "急いでいたのに、私は店長に一時間も（　）。", ["残業させられた", "残業させた", "残業してあげた", "残業したがった"], "残業させられた → 急いでいたのに、私は店長に一時間も残業させられた。 The subject is made to act, usually against their wishes. Mark the person imposing the action with に."),
    G(2, "私も参加したい。会議に（　）ほしい。", ["出させて", "出て", "出られて", "出したら"], "出させて → 私も参加したい。会議に出させてほしい。 State that you want someone to let you do something."),
    G(3, "来月、市役所（　）説明会を開きます。", ["において", "における", "に向かう", "の間を"], "において → 来月、市役所において説明会を開きます。 Identify the setting, time or field of an event in formal language."),
    G(4, "担当者が出張中（　）、連絡は月曜日になります。", ["のため", "にため", "をため", "でため"], "のため → 担当者が出張中のため、連絡は月曜日になります。 State a cause in a formal explanation, often for an unexpected problem or change."),
    G(5, "この会社は給料が高い（　）、休みも多い。", ["ばかりか", "くせで", "に代わる", "ことからの"], "ばかりか → この会社は給料が高いばかりか、休みも多い。 Add a second fact that goes beyond what the first one suggests."),
    G(6, "制服（　）用意する物はありますか。", ["以外に", "以上の", "以内の", "以下で"], "以外に → 制服以外に用意する物はありますか。 Exclude one item from a larger group, or introduce an extra item beyond it."),
    O(1, "私は", ["課長に", "何度も", "説明", "させられた"], 2, "。", "私は課長に何度も説明させられた。 Group I あ-row + せられる / Group II stem + させられる."),
    O(2, "一度でいいから", ["私にも", "その仕事を", "やらせて", "ほしい"], 2, "。", "一度でいいから私にもその仕事をやらせてほしい。 V-causative て-form + ほしい."),
    O(4, "悪天候の", ["ため", "本日の", "面接は", "延期になった"], 1, "。", "悪天候のため本日の面接は延期になった。 V-plain / i-adj / na-adj + な / N + の + ため."),
    O(6, "うちの会社は", ["土日", "以外は", "毎日", "営業している"], 2, "。", "うちの会社は土日以外は毎日営業している。 N + 以外."),
]

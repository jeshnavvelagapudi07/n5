Q = [
    G(1, "他の店（　）品数が少ない。", ["に比べて", "を比べて", "が比べて", "で比べて"], "に比べて → 他の店に比べて品数が少ない。 Introduce a reference point before describing a difference."),
    G(2, "この靴は安い（　）長持ちする。", ["わりに", "わりの", "わりを", "わりが"], "わりに → この靴は安いわりに長持ちする。 The result differs from what you would expect given the price, effort or other standard."),
    G(3, "この袋は前の袋（　）丈夫ではない。", ["ほど", "よりもは", "さえもが", "では"], "ほど → この袋は前の袋ほど丈夫ではない。 Use B as the higher standard and say A falls short of it."),
    G(4, "名前（　）書ければ、すぐ会員になれます。", ["さえ", "限り", "ごと", "向き"], "さえ → 名前さえ書ければ、すぐ会員になれます。 Give an extreme example that makes the point especially clear."),
    G(5, "お客様（　）失礼なことを言った。", ["に対して", "を対して", "の対して", "で対して"], "に対して → お客様に対して失礼なことを言った。 Mark the person or group who receives an attitude or action."),
    G(6, "店頭（　）ネットでも買える。", ["だけでなく", "だけしか", "だけからの", "だけにしては"], "だけでなく → 店頭だけでなくネットでも買える。 Include a second item in addition to the first one."),
    O(1, "ここは", ["町の", "中心に", "比べて", "空いている"], 2, "。", "ここは町の中心に比べて空いている。 N + に比べて."),
    O(2, "この店は", ["人気の", "わりに", "客が", "少ない"], 2, "。", "この店は人気のわりに客が少ない。 V-plain / i-adj / na-adj + な / N + の + わりに."),
    O(4, "新しい店は", ["日曜日で", "さえ", "客が", "来ない"], 1, "。", "新しい店は日曜日でさえ客が来ない。 N (+ particle) + さえ."),
    O(6, "ここでは", ["切手だけ", "でなく", "封筒も", "売っている"], 2, "。", "ここでは切手だけでなく封筒も売っている。 N / plain clause + だけでなく…も."),
]

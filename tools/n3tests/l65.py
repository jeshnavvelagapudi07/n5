Q = [
    G(1, "もう一度（　）いただけないでしょうか。", ["説明して", "説明する", "説明しよう", "説明した"], "説明して → もう一度説明していただけないでしょうか。 Give the listener room to decline by asking indirectly whether a favour is possible."),
    G(2, "許可をいただいたので、私が発表（　）いただきます。", ["させて", "なさって", "くださって", "させる"], "させて → 許可をいただいたので、私が発表させていただきます。 Acknowledge that someone is allowing you to do something that benefits you."),
    G(3, "受付係「私がお部屋までご案内（　）」", ["いたします", "なさいます", "くださいます", "いらっしゃいます"], "いたします → 受付係「私がお部屋までご案内いたします」 Lower the speaker's own action when doing something for a guest or customer."),
    G(4, "もう少しゆっくりお（　）願えますか。", ["話し", "話す", "話した", "話して"], "話し → もう少しゆっくりお話し願えますか。 Ask politely for help or cooperation, especially in a formal setting."),
    G(5, "受付で客に「ご予約の木村様で（　）か」", ["いらっしゃいます", "おります", "参ります", "いたします"], "いらっしゃいます → 受付で客に「ご予約の木村様でいらっしゃいますか」 Show respect for the person being described by using the honorific equivalent of です."),
    G(6, "会社の者がそちらに向かって（　）。", ["おります", "いらっしゃいます", "なさいます", "くださいます"], "おります → 会社の者がそちらに向かっております。 Use the humble equivalent of ています for the continuing actions or states of your own side."),
    O(1, "資料を", ["見せて", "いただけ", "ない", "でしょうか"], 1, "。", "資料を見せていただけないでしょうか。 V-て + いただけないでしょうか."),
    O(2, "お借りした", ["写真を", "使わせて", "いただき", "ます"], 1, "。", "お借りした写真を使わせていただきます。 V-causative て-form + いただく."),
    O(4, "こちらの", ["内容を", "ご確認", "願え", "ますか"], 2, "。", "こちらの内容をご確認願えますか。 お + V-stem / ご + action N + 願えますか."),
    O(6, "私どもは", ["毎週", "水曜日に", "営業して", "おります"], 1, "。", "私どもは毎週水曜日に営業しております。 V-て + おります."),
]

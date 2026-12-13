// Pictures for the listening questions. Illustrations: Fluent Emoji (Microsoft, MIT licence) in app/pics/;
// clocks, tags, calendars and rooms are drawn here. Nothing is copied from JLPT or other test materials.
// もんだい1–2: a 2×2 panel, one picture per choice, numbered 1–4 like the test paper.
// もんだい3: a scene with an arrow at the person who speaks.

const NS = "http://www.w3.org/2000/svg";
const BASE = "app/pics/";
function s(tag, attrs = {}, ...kids) {
  const el = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) if (v != null) el.setAttribute(k, v);
  for (const k of kids.flat()) if (k != null) el.append(typeof k === "string" ? document.createTextNode(k) : k);
  return el;
}
const W = 120, H = 90;
const svg = (...kids) => s("svg", { viewBox: `0 0 ${W} ${H}`, class: "pic", "aria-hidden": "true" }, ...kids);
const text = (x, y, t, size = 12, extra = {}) => s("text", { x, y, "font-size": size, "text-anchor": "middle", class: "pic-t", ...extra }, t);
/** An illustration centred at cx,cy. */
const img = (name, cx, cy, size, extra = {}) => s("image", { href: BASE + name + ".svg", x: cx - size / 2, y: cy - size / 2, width: size, height: size, ...extra });
const badge = (cx, cy, t) => s("g", {}, s("rect", { x: cx - 15, y: cy - 9, width: 30, height: 18, rx: 9, class: "pic-badge" }), text(cx, cy + 4.5, t, 11, { "font-weight": 800, class: "pic-t inv" }));

/* ---------- drawn pieces ---------- */

function clock(h, m, cx = 60, cy = 45, r = 36) {
  const kids = [s("circle", { cx, cy, r: r + 3, class: "pic-rim" }), s("circle", { cx, cy, r, class: "pic-face" })];
  for (let i = 0; i < 12; i++) {
    const a = (i * 30 * Math.PI) / 180, long = i % 3 === 0;
    const r1 = r - (long ? 7 : 4);
    kids.push(s("line", { x1: cx + Math.sin(a) * r1, y1: cy - Math.cos(a) * r1, x2: cx + Math.sin(a) * (r - 1.5), y2: cy - Math.cos(a) * (r - 1.5), class: long ? "pic-tick long" : "pic-tick" }));
  }
  const ha = (((h % 12) + m / 60) * 30 * Math.PI) / 180, ma = (m * 6 * Math.PI) / 180;
  kids.push(s("line", { x1: cx, y1: cy, x2: cx + Math.sin(ha) * r * 0.52, y2: cy - Math.cos(ha) * r * 0.52, class: "pic-hand hour" }));
  kids.push(s("line", { x1: cx, y1: cy, x2: cx + Math.sin(ma) * r * 0.8, y2: cy - Math.cos(ma) * r * 0.8, class: "pic-hand min" }));
  kids.push(s("circle", { cx, cy, r: 2.5, class: "pic-pin" }));
  return kids;
}

function priceTag(label, thing) {
  const kids = [];
  if (thing) kids.push(img(thing, 26, 45, 40));
  const x = thing ? 46 : 12, w = thing ? 58 : 76;
  kids.push(s("path", { d: `M${x} 26 h${w} l14 19 l-14 19 h-${w} z`, class: "pic-tag" }), s("circle", { cx: x + w + 4, cy: 45, r: 3, class: "pic-hole" }),
    text(x + w / 2, 50, label, thing ? 13 : 16, { "font-weight": 800 }));
  return kids;
}

const DAYS = "日月火水木金土";
function week(marks, nextWeek) {
  const kids = [], x0 = 8, cw = 14.8, top = 8;
  const rows = nextWeek == null ? 1 : 2, rh = rows === 1 ? 40 : 28;
  kids.push(s("rect", { x: x0, y: top, width: cw * 7, height: 14, class: "pic-band" }));
  for (let d = 0; d < 7; d++) kids.push(text(x0 + cw * d + cw / 2, top + 10.5, DAYS[d], 9, { class: "pic-t inv", "font-weight": 700 }));
  for (let r = 0; r < rows; r++) {
    const y = top + 14 + r * rh;
    for (let d = 0; d < 7; d++) {
      kids.push(s("rect", { x: x0 + cw * d, y, width: cw, height: rh, class: `pic-cell ${d === 0 ? "sun" : d === 6 ? "sat" : ""}` }));
      if (rows === 2 && r === 0 && d === 3) kids.push(text(x0 + cw * d + cw / 2, y + rh / 2 + 3, "きょう", 6.5, { "font-weight": 800 }));
      if (marks.includes(d) && r === (nextWeek ? 1 : 0)) kids.push(s("circle", { cx: x0 + cw * d + cw / 2, cy: y + rh / 2, r: Math.min(cw, rh) / 2 - 1.5, class: "pic-mark" }));
    }
  }
  return kids;
}

function dateCard(mon, day) {
  return [s("rect", { x: 32, y: 6, width: 56, height: 78, rx: 7, class: "pic-face shadow" }), s("path", { d: "M32 26 v-13 a7 7 0 0 1 7 -7 h42 a7 7 0 0 1 7 7 v13 z", class: "pic-band" }),
    text(60, 21, `${mon}月`, 13, { "font-weight": 800, class: "pic-t inv" }), text(60, 68, String(day), 32, { "font-weight": 800 })];
}

function sign(n, withBus) {
  const kids = [];
  if (withBus) kids.push(img("bus", 34, 50, 50));
  const cx = withBus ? 88 : 60;
  kids.push(s("line", { x1: cx, y1: 50, x2: cx, y2: 86, class: "pic-pole" }), s("circle", { cx, cy: 32, r: 22, class: "pic-sign" }), text(cx, 41, String(n), 24, { "font-weight": 800, class: "pic-t inv" }));
  return kids;
}

function pages(all, chosen) {
  const kids = [], n = all.length, w = 28, gap = 8, x0 = (W - (n * w + (n - 1) * gap)) / 2;
  all.forEach((p, i) => {
    const x = x0 + i * (w + gap), on = chosen.includes(p);
    kids.push(s("path", { d: `M${x} 12 h${w - 7} l7 7 v${54} h-${w} z`, class: on ? "pic-page on" : "pic-page" }), text(x + w / 2, 46, String(p), 11, { "font-weight": 800 }));
    if (on) kids.push(s("path", { d: `M${x + 6} 78 l5 5 l10 -11`, class: "pic-check" }));
  });
  return kids;
}

// Things with no illustration of their own.
const DRAWN = {
  eraser: (cx, cy, z) => s("g", { transform: `rotate(-18 ${cx} ${cy})` },
    s("rect", { x: cx - z * 0.45, y: cy - z * 0.22, width: z * 0.9, height: z * 0.44, rx: 3, class: "pic-eraser" }),
    s("rect", { x: cx - z * 0.1, y: cy - z * 0.22, width: z * 0.55, height: z * 0.44, class: "pic-eraser-sleeve" })),
  bottle: (cx, cy, z) => s("g", {},
    s("path", { d: `M${cx - z * 0.08} ${cy - z * 0.48} h${z * 0.16} v${z * 0.1} q${z * 0.14} ${z * 0.08} ${z * 0.14} ${z * 0.22} v${z * 0.56} a3 3 0 0 1 -3 3 h-${z * 0.44 - 6} a3 3 0 0 1 -3 -3 v-${z * 0.56} q0 -${z * 0.14} ${z * 0.14} -${z * 0.22} z`, class: "pic-bottle" }),
    s("rect", { x: cx - z * 0.22, y: cy - z * 0.02, width: z * 0.44, height: z * 0.2, class: "pic-label" })),
  desk: (cx, cy, z) => s("g", { class: "pic-desk" }, s("rect", { x: cx - z / 2, y: cy - 4, width: z, height: 7, rx: 2 }), s("rect", { x: cx - z / 2 + 3, y: cy + 3, width: 5, height: z * 0.42 }), s("rect", { x: cx + z / 2 - 8, y: cy + 3, width: 5, height: z * 0.42 })),
};
const pic = (name, cx, cy, z) => (DRAWN[name] ? DRAWN[name](cx, cy, z) : img(name, cx, cy, z));

/** One or two things, with ×N under a thing when there are several. */
function things(parts) {
  const kids = [], n = parts.length, size = n === 1 ? 54 : 42, slot = W / n;
  parts.forEach((p, i) => {
    const cx = slot * i + slot / 2;
    if (p.count > 1 && p.count <= 3) {
      const z = size * (n === 1 ? 0.72 : 0.56);
      { const gap = z * (n === 1 ? 0.95 : 0.66); for (let k = 0; k < p.count; k++) kids.push(pic(p.icon, cx - ((p.count - 1) * gap) / 2 + k * gap, 45, z)); }
    } else {
      kids.push(pic(p.icon, cx, p.count > 1 ? 38 : 45, size));
      if (p.count > 1) kids.push(badge(cx, 76, `×${p.count}`));
    }
  });
  return kids;
}

function counted(n, icon) {
  const kids = [], per = n > 4 ? Math.ceil(n / 2) : n, rows = Math.ceil(n / per), z = 22;
  for (let i = 0; i < n; i++) {
    const r = Math.floor(i / per), c = i % per, inRow = Math.min(per, n - r * per);
    kids.push(img(icon, W / 2 - ((inRow - 1) * (z + 2)) / 2 + c * (z + 2), H / 2 - ((rows - 1) * (z + 4)) / 2 + r * (z + 4), z));
  }
  return kids;
}

// A plain shirt in one colour.
function shirt(color) {
  return [s("path", { d: "M44 18 L52 14 Q60 22 68 14 L76 18 L92 30 L84 42 L76 36 L76 78 L44 78 L44 36 L36 42 L28 30 Z", class: `pic-shirt ${color}` })];
}

// A six-floor building with one floor marked, for "which floor" questions.
function building(floor, floors = 6) {
  const kids = [], h = 11, x = 42, w = 40, base = 84;
  for (let f = 1; f <= floors; f++) {
    const y = base - f * h;
    kids.push(s("rect", { x, y, width: w, height: h, class: f === floor ? "pic-cell sun" : "pic-cell" }));
    for (const wx of [x + 7, x + 18, x + 29]) kids.push(s("rect", { x: wx, y: y + 3, width: 5, height: 5, class: "pic-win" }));
    kids.push(text(x - 9, y + 8.5, String(f), 8, { class: "pic-t dim" }));
  }
  kids.push(s("rect", { x: x - 2, y: base - floors * h - 3, width: w + 4, height: 3, class: "pic-band" }));
  const y = base - floor * h + h / 2;
  kids.push(img("woman-standing-light", x + w + 16, y, 20), s("path", { d: `M${x + w + 4} ${y} l-5 -4 v8 z`, class: "pic-pin" }));
  return kids;
}

// A corner of a room for "where" questions.
const REF = {
  窓: (x) => img("window", x, 34, 40),
  ドア: (x) => img("door", x, 50, 58),
  机: (x) => DRAWN.desk(x, 56, 50),
  いす: (x) => img("chair", x, 58, 40),
  かばん: (x) => img("handbag", x, 60, 36),
};
function where(ref, rel, target) {
  const cx = 60, kids = [s("rect", { x: 0, y: 0, width: W, height: 76, class: "pic-wall" }), s("rect", { x: 0, y: 76, width: W, height: 14, class: "pic-floorband" })];
  kids.push(REF[ref](cx));
  const dx = { 隣: 38, 右: 38, 左: -38 }[rel] ?? 0;
  let tx = cx + dx, ty = { 上: ref === "机" ? 42 : ref === "いす" ? 38 : 16, 下: 74, 中: 62, 前: 68 }[rel] ?? 62;
  if (target === "いす") ty = Math.max(ty, 58);
  const z = target === "いす" ? 38 : 20;
  kids.push(target ? img(target === "いす" ? "chair" : "key", tx, ty, z, { class: "pic-target" }) : s("circle", { cx: tx, cy: ty, r: 6, class: "pic-dot" }));
  return kids;
}

function umbrella(color, long, handle) {
  const len = long ? 46 : 26, top = 14;
  return [
    s("path", { d: `M22 ${top + 24} Q60 ${top - 24} 98 ${top + 24} Q86 ${top + 17} 73 ${top + 24} Q60 ${top + 17} 47 ${top + 24} Q34 ${top + 17} 22 ${top + 24} z`, class: `pic-cloth ${color}` }),
    s("line", { x1: 60, y1: top + 22, x2: 60, y2: top + 22 + len, class: "pic-shaft" }),
    s("path", { d: `M60 ${top + 22 + len} q0 10 -9 10 q-7 0 -7 -7`, class: `pic-handle ${handle}` }),
  ];
}

/* ---------- reading a choice ---------- */

const NOUN = { ジュース: "cup-with-straw", ワイン: "wine-glass", ビール: "beer-mug", 鉛筆: "pencil", ボールペン: "pen", 消しゴム: "eraser", 辞書: "blue-book", お弁当: "bento-box",
  水: "bottle", 帽子: "billed-cap", 傘: "closed-umbrella", 花: "bouquet", ケーキ: "shortcake", 本: "open-book", 牛乳: "glass-of-milk", 卵: "egg", サンドイッチ: "sandwich",
  レインコート: "coat", 水筒: "bottle", パン: "bread", そば: "steaming-bowl", カレー: "curry-rice", りんご: "red-apple", かばん: "handbag", かぎ: "key", 財布: "purse", 携帯電話: "mobile-phone" };
const PLACE = { 入り口: "door", 駅の前: "station" };
// Activities and weather: the words → one or two illustrations.
const SCENE_CHOICE = {
  晩ご飯を食べます: ["fork-and-knife-with-plate"], 犬と散歩に行きます: ["person-walking-light", "dog"], お風呂に入ります: ["bathtub"], 晩ご飯を作ります: ["man-cook-light", "cooking"],
  書類を部長に渡します: ["page-facing-up", "man-office-worker"], 書類をコピーします: ["printer"], 会議に出ます: ["busts-in-silhouette", "office-building"], 書類を書きます: ["writing-hand-light", "page-facing-up"],
  海へ行きます: ["beach-with-umbrella"], うちで寝ます: ["bed"], 映画館へ行きます: ["cinema"], うちで映画を見ます: ["house", "television"],
  公園でテニスをします: ["tennis", "deciduous-tree"], 大学へ行きます: ["school"], 友達と料理を食べに行きます: ["busts-in-silhouette", "fork-and-knife-with-plate"], うちで本を読んだり料理を作ったりします: ["books", "cooking"],
  寒かったです: ["cold-face", "snowflake"], 暑かったです: ["hot-face", "sun"], 雨でした: ["cloud-with-rain", "umbrella"], とてもよかったです: ["sun", "smiling-face-with-smiling-eyes"],
};
// Reasons, rooms and "how many times": [icon, overlay?] pairs and an optional short word under them.
// overlays: no = ✕ (not / none), ok = ✓ (done).
const IDEA = {
  お金がありませんから: [["purse", "no"]], もう食べましたから: [["fork-and-knife-with-plate", "ok"]], 会議がありますから: [["busts-in-silhouette"], ["office-building"]],
  お客さんが来ますから: [["handshake"], ["door"]],
  海は遠いですから: [["beach-with-umbrella"], ["footprints"]], 海は人が多いですから: [["beach-with-umbrella"], ["busts-in-silhouette"]], 泳ぎたいですから: [["person-swimming-light"]],
  山は人が多いですから: [["mountain"], ["busts-in-silhouette"]],
  映画が好きじゃありませんから: [["cinema"], ["broken-heart"]], あさってテストがありますから: [["memo"], ["pencil"], "あさって"], あしたテストがありますから: [["memo"], ["pencil"], "あした"],
  アルバイトがありますから: [["convenience-store"], ["yen-banknote"]],
  料理が高かったから: [["fork-and-knife-with-plate"], ["money-with-wings"]], 店の人が少なかったから: [["man-cook-light"], ["sweat-droplets"]], 店に客が多かったから: [["fork-and-knife-with-plate"], ["busts-in-silhouette"]],
  料理がおいしかったから: [["fork-and-knife-with-plate"], ["face-savoring-food"]],
  電車が止まりましたから: [["train"], ["stop-sign"]], 道がわかりませんでしたから: [["world-map"], ["red-question-mark"]], 朝遅く起きましたから: [["person-in-bed-light"], ["alarm-clock"]],
  "財布を忘れて、うちへ帰りましたから": [["purse"], ["house"]],
  静かな部屋: [["couch-and-lamp"], ["shushing-face"]], 広い部屋: [["couch-and-lamp"], ["left-right-arrow"]], 新しい部屋: [["couch-and-lamp"], ["sparkles"]], 駅から近い部屋: [["house"], ["station"]],
  行ったことがありません: [["airplane", "no"]],
  郵便局へ行きます: [["japanese-post-office"], ["envelope"]], コーヒーを買います: [["hot-beverage"], ["yen-banknote"]], 手紙を書きます: [["writing-hand-light"], ["envelope"]],
  雪が降りましたから: [["cloud-with-snow"], ["snowflake"]], 風邪をひきましたから: [["face-with-thermometer"]], 国から母が来ましたから: [["airplane"], ["woman-standing-medium-light"]],
  頭が痛かったですから: [["face-with-head-bandage"]],
  駅の前のレストラン: [["station"], ["fork-and-knife-with-plate"]], 会社の食堂: [["office-building"], ["fork-and-knife-with-plate"]], 公園: [["national-park"]], うち: [["house"]],
  電話をかけます: [["mobile-phone"]],
  日本の会社で働きたいですから: [["office-building"], ["man-office-worker"]], 日本人の友達がいますから: [["busts-in-silhouette"], ["red-heart"]],
  日本のアニメが好きですから: [["television"], ["red-heart"]], 日本へ旅行に行きますから: [["airplane"], ["luggage"]],
  図書館: [["books"]], 病院: [["hospital"]], 郵便局: [["japanese-post-office"]],
  傘を電車に忘れましたから: [["closed-umbrella"], ["train"]], 古い傘が壊れましたから: [["closed-umbrella", "no"]], 安かったですから: [["yen-banknote"], ["down-arrow"]],
  きれいでしたから: [["closed-umbrella"], ["sparkles"]],
  温泉に入りました: [["hot-springs"]], 山に登りました: [["mountain"], ["person-walking-light"]], 海で泳ぎました: [["person-swimming-light"]], 買い物をしました: [["shopping-bags"]],
  部屋を掃除します: [["broom"]], 買い物に行きます: [["shopping-bags"]],
  約束を忘れましたから: [["spiral-calendar"], ["red-question-mark"]], 熱がありましたから: [["face-with-thermometer"]], 仕事が忙しかったですから: [["man-office-worker"], ["sweat-droplets"]],
  晴れ: [["sun"]], 雨: [["cloud-with-rain"]], 雪: [["cloud-with-snow"]], くもり: [["cloud"]],
  写真を撮ること: [["camera"]], テニスをすること: [["tennis"]], 音楽を聞くこと: [["headphone"]], 料理を作ること: [["cooking"]],
  自転車で: [["bicycle"]], バスで: [["bus"]], 歩いて: [["person-walking-light"]], 電車で: [["train"]],
  // N4 もんだい1
  会議室を予約する: [["office-building"], ["spiral-calendar"]], 資料を会議室に運ぶ: [["package"], ["office-building"]], 部長に資料を渡す: [["page-facing-up"], ["man-office-worker"]], 資料をコピーする: [["printer"]],
  本屋: [["open-book"], ["yen-banknote"]], 駅の前: [["station"]], 喫茶店: [["hot-beverage"]], 改札: [["ticket"], ["station"]],
  木曜日までにメールで送る: [["envelope"], "木曜日まで"], 金曜日までにメールで送る: [["envelope"], "金曜日まで"],
  木曜日までに研究室に持って行く: [["page-facing-up"], ["school"], "木曜日まで"], 金曜日までに研究室に持って行く: [["page-facing-up"], ["school"], "金曜日まで"],
  レストランの予約: [["fork-and-knife-with-plate"], ["mobile-phone"]], プレゼント: [["wrapped-gift"]], 歓迎会の案内: [["envelope"], ["busts-in-silhouette"]],
  待合室で待つ: [["chair"], ["hourglass-done"]], 紙に名前と住所を書く: [["writing-hand-light"], ["page-facing-up"]], 熱を測る: [["face-with-thermometer"]], 保険証を取りに帰る: [["identification-card"], ["house"]],
  飲み物を買う: [["cup-with-straw"], ["yen-banknote"]], テーブルを拭く: [["sponge"]], 料理を作る: [["cooking"]], お皿を並べる: [["fork-and-knife-with-plate"]],
  出張に行く: [["briefcase"], ["high-speed-train"]], ホテルを予約する: [["hotel"], ["mobile-phone"]], お祭りに行く: [["fireworks"]],
  プロジェクター: [["film-projector"]], 会議の時間: [["mantelpiece-clock"], ["busts-in-silhouette"]], 会議室の予約: [["office-building"], ["spiral-calendar"]], 会議室とプロジェクター: [["office-building"], ["film-projector"]],
  朝と昼と夜: [["sunrise"], ["sun"], ["crescent-moon"]], 朝ご飯のあとと寝る前: [["sunrise"], ["bed"]], 朝ご飯のあとと晩ご飯のあと: [["sunrise"], ["crescent-moon"]], 寝る前だけ: [["bed"]],
  お客様に資料を渡す: [["page-facing-up"], ["handshake"]], お客様にお茶を出す: [["teacup-without-handle"]], お客様を迎えに行く: [["person-walking-light"], ["station"]],
};
function idea(spec) {
  const icons = spec.filter((x) => Array.isArray(x)), word = spec.find((x) => typeof x === "string");
  const n = icons.length, size = n === 1 ? 60 : 46, slot = W / n, cy = word ? 38 : 45, kids = [];
  icons.forEach(([name, over], i) => {
    const cx = slot * i + slot / 2;
    kids.push(img(name, cx, cy, size));
    if (over) kids.push(img(over === "no" ? "cross-mark" : "check-mark-button", cx + size * 0.32, cy + size * 0.3, size * 0.42));
  });
  if (word) kids.push(s("rect", { x: W / 2 - word.length * 6 - 8, y: 64, width: word.length * 12 + 16, height: 20, rx: 10, class: "pic-name" }), text(W / 2, 78.5, word, 12, { "font-weight": 700 }));
  return kids;
}

const PRICED = { 傘: "closed-umbrella", 本: "open-book", かばん: "handbag", ケーキ: "shortcake" };
const num = (x) => Number(String(x).replace(/,/g, ""));

/** One picture for a choice, or null if this choice can't be drawn. ctx: { question, all } */
export function picture(choice, ctx = {}) {
  const c = String(choice).replace(/\s+/g, "").replace(/。$/, "");
  const q = String(ctx.question || "").replace(/\s+/g, "");
  let m;
  if (IDEA[c]) return svg(...idea(IDEA[c]));
  if ((m = c.match(/^(\d+)枚$/)) && /切符/.test(q)) return svg(...counted(num(m[1]), "ticket"));
  if ((m = c.match(/^(白|黒|青|赤)いシャツ$/))) return svg(...shirt({ 白: "white", 黒: "black", 青: "blue", 赤: "red" }[m[1]]));
  if ((m = c.match(/^(\d+)時間$/)) && /何時間/.test(q)) return svg(...counted(num(m[1]), "hourglass-done"));
  if ((m = c.match(/^(\d+)人$/)) && /何人/.test(q)) return svg(...counted(num(m[1]), "man-standing-light"));
  if ((m = c.match(/^(\d+)階$/)) && num(m[1]) <= 6) return svg(...building(num(m[1])));
  if ((m = c.match(/^(\d+)回$/)) && /行った/.test(q)) return svg(...things([{ icon: "airplane", count: num(m[1]) }]));
  if (SCENE_CHOICE[c]) {
    const [a, b] = SCENE_CHOICE[c];
    return b ? svg(img(a, 36, 47, 50), img(b, 86, 47, 46)) : svg(img(a, 60, 45, 66));
  }
  if ((m = c.match(/^(\d+)時(?:(半)|(\d+)分)?(?:に(.+)で)?$/))) {
    const h = num(m[1]), mm = m[2] ? 30 : m[3] ? num(m[3]) : 0;
    if (!m[4]) return svg(...clock(h, mm));
    if (!PLACE[m[4]]) return null;
    return svg(...clock(h, mm, 36, 45, 28), img(PLACE[m[4]], 88, 46, 46));
  }
  if ((m = c.match(/^([\d,]+)円$/))) {
    const thing = Object.keys(PRICED).find((k) => q.includes(`${k}は`) || q.includes(`の${k}`));
    return svg(...priceTag(`${m[1]}円`, thing ? PRICED[thing] : null));
  }
  if ((m = c.match(/^(今週の|来週の)?((?:[日月火水木金土]曜日と?)+)$/))) {
    const marks = [...m[2].matchAll(/([日月火水木金土])曜日/g)].map((x) => DAYS.indexOf(x[1]));
    const weeks = (ctx.all || []).some((x) => /来週|今週/.test(x));
    return svg(...week(marks, weeks ? m[1] === "来週の" : null));
  }
  if ((m = c.match(/^(\d+)月(\d+)日$/))) return svg(...dateCard(num(m[1]), num(m[2])));
  if ((m = c.match(/^(\d+)番線?$/))) return svg(...sign(num(m[1]), /バス/.test(q)));
  if ((m = c.match(/^(白|黒)の(S|M|L)$/))) return svg(...shirt(m[1] === "白" ? "white" : "black"), text(60, 62, m[2], 18, { "font-weight": 800, class: `pic-t${m[1] === "黒" ? " inv" : ""}` }));
  if ((m = c.match(/^(\d+)ページ(?:(だけ)|と(\d+)ページ)$/))) {
    const all = [...new Set((ctx.all || [choice]).flatMap((x) => [...String(x).matchAll(/(\d+)ページ/g)].map((y) => num(y[1]))))].sort((a, b) => a - b);
    return svg(...pages(all, [num(m[1]), m[3] ? num(m[3]) : null].filter((x) => x != null)));
  }
  if ((m = c.match(/^(\d+)つ$/))) {
    const thing = Object.keys(NOUN).find((k) => q.includes(`${k}を`));
    return thing ? svg(...counted(num(m[1]), NOUN[thing])) : null;
  }
  if ((m = c.match(/^(窓|ドア|いす|かばん|机)の(隣|前|左|右|上|下|中)$/))) {
    const target = /いすを/.test(q) ? "いす" : /かぎ/.test(q) ? "かぎ" : null;
    return svg(...where(m[1], m[2], target));
  }
  if (/傘$/.test(c) && /(赤|黒)/.test(c)) {
    const color = c.startsWith("赤") ? "red" : "black";
    const handle = /持つところが赤/.test(c) ? "red" : /持つところも黒/.test(c) ? "black" : "plain";
    return svg(...umbrella(color, !/短い/.test(c), handle));
  }
  const parts = c.split("と").map((p) => p.match(/^(.+?)(?:(\d+)(?:本|個|つ|枚))?$/)).map((x) => (x && NOUN[x[1]] ? { icon: NOUN[x[1]], count: x[2] ? num(x[2]) : 1 } : null));
  if (parts.length <= 3 && parts.every(Boolean)) return svg(...things(parts));
  return null;
}

/** A 2×2 panel of numbered pictures, or null if any choice can't be drawn (then the words are printed). */
export function choicePanel(choices, question = "") {
  const pics = choices.map((c) => picture(c, { question, all: choices }));
  if (pics.some((p) => !p)) return null;
  const box = document.createElement("div");
  box.className = "pic-panel";
  pics.forEach((p, i) => {
    const cell = document.createElement("div");
    cell.className = "pic-cell-box";
    const no = document.createElement("span");
    no.className = "pic-no";
    no.textContent = String(i + 1);
    cell.append(no, p);
    box.append(cell);
  });
  return box;
}

/* ---------- もんだい3: a scene ---------- */

// [pattern, { place, me, other, prop, at }]: me is the speaker (with the arrow), other is who they talk to.
const M = "man-standing-light", F = "woman-standing-light", F2 = "woman-standing-medium-light";
// me speaks (the arrow); other is who they speak to, with a short label; prop is the thing; mark is a small sign over me.
const SCENES = [
  [/プレゼントを もらい/, { place: "house", me: F, other: M, label: "友達", prop: "wrapped-gift", at: "hand-b" }],
  [/寝る 前/, { place: "house", me: F, other: M, label: "家族", prop: "bed", at: "shelf" }],
  [/遅れて/, { place: "school", me: M, other: F, label: "先生", prop: "alarm-clock", at: "sky" }],
  [/初めて 会った/, { place: "office-building", me: M, other: F, prop: "handshake", at: "between" }],
  [/人の 前を 通/, { place: "train", me: F, other: M, prop: "chair", at: "between" }],
  [/会社の 人より 先に/, { place: "office-building", me: M, other: F, label: "会社の人", prop: "briefcase", at: "hand" }],
  [/家を 出/, { place: "house", me: M, other: F2, label: "母", prop: "backpack", at: "hand" }],
  [/本を 借り/, { place: "school", me: F, other: M, label: "友達", prop: "books", at: "between" }],
  [/朝、学校で 先生/, { place: "school", me: F, other: M, label: "先生", prop: "sun", at: "sky" }],
  [/友達の 家で 晩ご飯/, { place: "house", me: M, other: F2, label: "友達", prop: "fork-and-knife-with-plate", at: "between" }],
  [/電話を かけ/, { place: "house", me: F, other: null, prop: "mobile-phone", at: "hand" }],
  [/道で 駅/, { place: "station", me: M, other: F2, prop: "world-map", at: "hand", mark: "red-question-mark" }],
  [/朝、会社/, { place: "office-building", me: M, other: F, label: "会社の人", prop: "sun", at: "sky" }],
  [/お土産|プレゼント/, { place: "house", me: F, other: M, label: "友達", prop: "wrapped-gift", at: "hand" }],
  [/昼ご飯/, { place: "school", me: F, other: M, label: "友達", prop: "bento-box", at: "hand" }],
  [/電車で、?隣の 席/, { place: "train", me: F, other: M, prop: "chair", at: "between" }],
  [/足を 踏み/, { place: "train", me: M, other: F2, prop: "collision", at: "feet" }],
  [/店で/, { place: "department-store", me: F, other: M, label: "店の人", prop: "handbag", at: "shelf" }],
  [/写真/, { place: "house", me: M, other: F2, label: "友達", prop: "camera", at: "hand" }],
  [/先生の 話/, { place: "school", me: M, other: M, label: "先生", prop: "books", at: "between", mark: "red-question-mark" }],
  [/先生の 部屋/, { place: "door", me: F, other: M, label: "先生", prop: null }],
  [/荷物/, { place: "station", me: F, other: M, label: "友達", prop: "luggage", at: "hand-b" }],
  [/機械/, { place: "office-building", me: F, other: M, label: "会社の人", prop: "printer", at: "between", mark: "red-question-mark" }],
  [/学校から うちへ/, { place: "house", me: M, other: F2, label: "母", prop: "school", at: "sky" }],
  [/晩ご飯/, { place: "house", me: M, other: F2, label: "家族", prop: "fork-and-knife-with-plate", at: "between" }],
  [/友達の うちに 入/, { place: "house", me: F, other: M, label: "友達", prop: "door", at: "shelf" }],
  [/レストランで 店の 人を 呼/, { place: "fork-and-knife-with-plate", me: M, other: F2, label: "店の人", prop: null, mark: "person-raising-hand-light" }],
  [/友達が 先に 帰/, { place: "school", me: F, other: M, label: "友達", prop: "backpack", at: "hand-b" }],
  [/先生に 質問/, { place: "school", me: F, other: M, label: "先生", prop: "open-book", at: "hand", mark: "red-question-mark" }],
  [/誕生日/, { place: "house", me: M, other: F2, label: "友達", prop: "birthday-cake", at: "between" }],
  [/病気/, { place: "house", me: F, other: "person-in-bed-light", label: "友達", prop: "face-with-thermometer", at: "sky-b" }],
];

/** The situation as a picture: the place, the two people, a thing, and an arrow at the speaker. */
export function scene(situation = "") {
  const sp = (SCENES.find(([re]) => re.test(situation)) || [null, { place: null, me: F, other: M, prop: null }])[1];
  const bed = !!sp.other?.includes("bed");
  const AT = { hand: [104, 104], "hand-b": [182, 112], between: [109, 108], sky: [120, 28], "sky-b": [150, 36], shelf: [190, 102], feet: [108, 126] };
  const g = s("svg", { viewBox: "0 0 240 150", class: "pic scene", "aria-hidden": "true" },
    s("rect", { x: 0, y: 0, width: 240, height: 120, class: "pic-wall" }), s("rect", { x: 0, y: 120, width: 240, height: 30, class: "pic-floorband" }),
    sp.place ? img(sp.place, 200, 54, 70, { opacity: 0.55 }) : null,
    img(sp.me, 70, 88, 92), !sp.other ? null : bed ? img(sp.other, 150, 100, 70) : img(sp.other, 150, 88, 92),
    sp.prop ? img(sp.prop, ...(AT[sp.at] || AT.between), sp.at === "feet" ? 26 : 34) : null,
    sp.mark ? img(sp.mark, 92, 40, 22) : null,
    sp.label ? s("g", {}, s("rect", { x: 150 - sp.label.length * 6 - 6, y: bed ? 60 : 28, width: sp.label.length * 12 + 12, height: 18, rx: 9, class: "pic-name" }),
      text(150, (bed ? 60 : 28) + 13.5, sp.label, 11, { "font-weight": 700 })) : null,
    s("path", { d: "M40 4 L58 32", class: "pic-arrow" }), s("path", { d: "M50 31 L61 38 L63 26 z", class: "pic-arrow-head" }));
  return g;
}

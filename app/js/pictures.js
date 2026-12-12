// Pictures for the listening questions, drawn here as SVG (no images are copied from anywhere).
// もんだい1–2: a 2×2 panel, one picture per choice, numbered 1–4 like the test paper.
// もんだい3: a scene with an arrow at the person who speaks.
import { PIC } from "./picicons.js";

const NS = "http://www.w3.org/2000/svg";
function s(tag, attrs = {}, ...kids) {
  const el = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) if (v != null) el.setAttribute(k, v);
  for (const k of kids.flat()) if (k != null) el.append(typeof k === "string" ? document.createTextNode(k) : k);
  return el;
}
const W = 120, H = 90;
const svg = (...kids) => s("svg", { viewBox: `0 0 ${W} ${H}`, class: "pic", "aria-hidden": "true" }, ...kids);
const text = (x, y, t, size = 12, extra = {}) => s("text", { x, y, "font-size": size, "text-anchor": "middle", class: "pic-t", ...extra }, t);

/** A Lucide drawing (24×24) placed at x,y with the given size. */
function item(name, x, y, size = 34, cls = "") {
  const g = s("g", { transform: `translate(${x} ${y}) scale(${size / 24})`, class: `pic-i ${cls}`.trim() });
  for (const [tag, attrs] of PIC[name] || []) g.append(s(tag, attrs));
  return g;
}

/* ---------- the pieces ---------- */

function clock(h, m, cx = 60, cy = 45, r = 36) {
  const kids = [s("circle", { cx, cy, r, class: "pic-face" })];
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

function priceTag(label) {
  return [s("path", { d: "M10 22 h78 l18 23 l-18 23 h-78 z", class: "pic-tag" }), s("circle", { cx: 93, cy: 45, r: 3.5, class: "pic-hole" }), text(49, 51, label, 16, { "font-weight": 700 })];
}

const DAYS = "日月火水木金土";
function week(marks, nextWeek) {
  const kids = [], x0 = 8, cw = 14.8, top = 12;
  const rows = nextWeek == null ? 1 : 2;
  const rh = rows === 1 ? 34 : 24;
  for (let d = 0; d < 7; d++) kids.push(text(x0 + cw * d + cw / 2, top + 8, DAYS[d], 9, { class: `pic-t ${d === 0 ? "sun" : d === 6 ? "sat" : ""}` }));
  for (let r = 0; r < rows; r++) {
    const y = top + 14 + r * rh;
    for (let d = 0; d < 7; d++) {
      kids.push(s("rect", { x: x0 + cw * d, y, width: cw, height: rh, class: "pic-cell" }));
      if (rows === 2 && r === 0 && d === 3) kids.push(text(x0 + cw * d + cw / 2, y + rh / 2 + 3, "きょう", 6.5, { "font-weight": 700 }));
      if (marks.includes(d) && r === (nextWeek ? 1 : 0)) kids.push(s("circle", { cx: x0 + cw * d + cw / 2, cy: y + rh / 2, r: Math.min(cw, rh) / 2 - 1.5, class: "pic-mark" }));
    }
  }
  return kids;
}

function dateCard(mon, day) {
  return [s("rect", { x: 30, y: 8, width: 60, height: 74, rx: 6, class: "pic-face" }), s("rect", { x: 30, y: 8, width: 60, height: 20, rx: 6, class: "pic-band" }),
    text(60, 23, `${mon}月`, 13, { "font-weight": 700, class: "pic-t inv" }), text(60, 66, String(day), 32, { "font-weight": 700 })];
}

function sign(n, withBus) {
  const kids = [];
  if (withBus) kids.push(item("bus", 6, 26, 40));
  const cx = withBus ? 82 : 60;
  kids.push(s("line", { x1: cx, y1: 60, x2: cx, y2: 86, class: "pic-line" }), s("circle", { cx, cy: 36, r: 26, class: "pic-face" }), text(cx, 46, String(n), 26, { "font-weight": 700 }));
  return kids;
}

function pages(all, chosen) {
  const kids = [], n = all.length, w = 26, gap = 8, x0 = (W - (n * w + (n - 1) * gap)) / 2;
  all.forEach((p, i) => {
    const x = x0 + i * (w + gap), on = chosen.includes(p);
    kids.push(s("path", { d: `M${x} 16 h${w - 7} l7 7 v${52} h-${w} z`, class: on ? "pic-page on" : "pic-page" }), text(x + w / 2, 48, String(p), 11, { "font-weight": 700 }));
    if (on) kids.push(s("path", { d: `M${x + 6} 80 l5 5 l10 -11`, class: "pic-check" }));
  });
  return kids;
}

function things(parts) {
  const kids = [], n = parts.length, size = n === 1 ? 46 : 36, slot = W / n;
  parts.forEach((p, i) => {
    const cx = slot * i + slot / 2;
    const cy = p.count > 1 ? 36 : 45;
    kids.push(CUSTOM[p.icon] ? CUSTOM[p.icon](cx, cy, size) : item(p.icon, cx - size / 2, cy - size / 2, size));
    if (p.count > 1) kids.push(text(cx, 82, `×${p.count}`, 14, { "font-weight": 700 }));
  });
  return kids;
}

// Things Lucide has no drawing for.
const CUSTOM = {
  bento: (x, y, z) => s("g", { class: "pic-bento" },
    s("rect", { x: x - z / 2, y: y - z * 0.32, width: z, height: z * 0.64, rx: 3 }),
    s("path", { d: `M${x - z * 0.08} ${y - z * 0.32} v${z * 0.64} M${x - z * 0.08} ${y} h${z * 0.58}` }),
    s("circle", { cx: x - z * 0.29, cy: y, r: z * 0.1, class: "ume" })),
  curry: (x, y, z) => s("g", { class: "pic-curry" },
    s("ellipse", { cx: x, cy: y + z * 0.08, rx: z / 2, ry: z * 0.26 }),
    s("path", { d: `M${x - z * 0.4} ${y + z * 0.08} q${z * 0.2} -${z * 0.36} ${z * 0.42} 0 z`, class: "rice" }),
    s("path", { d: `M${x + 0.02 * z} ${y + z * 0.08} q${z * 0.19} -${z * 0.3} ${z * 0.38} 0 z`, class: "roux" })),
};

function counted(n, icon) {
  const kids = [], per = n > 4 ? Math.ceil(n / 2) : n, rows = Math.ceil(n / per), size = 20;
  for (let i = 0; i < n; i++) {
    const r = Math.floor(i / per), c = i % per, inRow = Math.min(per, n - r * per);
    const x = W / 2 - (inRow * (size + 4)) / 2 + c * (size + 4), y = H / 2 - (rows * (size + 6)) / 2 + r * (size + 6);
    kids.push(item(icon, x, y, size));
  }
  return kids;
}

// Furniture and places for "where" questions.
const REF = {
  窓: (x, y) => [s("rect", { x: x - 20, y: y - 16, width: 40, height: 32, class: "pic-face" }), s("path", { d: `M${x} ${y - 16} v32 M${x - 20} ${y} h40`, class: "pic-line" })],
  ドア: (x, y) => [s("rect", { x: x - 13, y: y - 26, width: 26, height: 52, class: "pic-face" }), s("circle", { cx: x + 7, cy: y + 2, r: 2.2, class: "pic-pin" })],
  机: (x, y) => [s("path", { d: `M${x - 26} ${y - 6} h52 M${x - 22} ${y - 6} v26 M${x + 22} ${y - 6} v26`, class: "pic-line thick" })],
  いす: (x, y, cls = "") => [s("path", { d: `M${x - 9} ${y - 20} v22 h18 M${x - 9} ${y + 2} v14 M${x + 9} ${y + 2} v14`, class: `pic-line thick ${cls}` })],
  かばん: (x, y) => [item("briefcase", x - 17, y - 17, 34)],
};
const SPOT = { 上: [0, -1], 下: [0, 1], 中: [0, 0], 隣: [1, 0], 右: [1, 0], 左: [-1, 0], 前: [0, 0.75] };
function where(ref, rel, target) {
  const cx = 60, cy = 48, kids = [s("line", { x1: 6, y1: 82, x2: 114, y2: 82, class: "pic-floor" })];
  kids.push(...REF[ref](cx, cy));
  const [dx, dy] = SPOT[rel];
  const tx = cx + dx * 36, ty = rel === "中" ? cy + 2 : rel === "上" && ref === "机" ? cy - 18 : cy + dy * 30;
  if (target === "いす") kids.push(...REF.いす(tx, Math.min(ty, 64), "acc"));
  else if (target === "かぎ") kids.push(item("key", tx - 9, ty - 9, 18, "acc"));
  else kids.push(s("circle", { cx: tx, cy: ty, r: 6, class: "pic-dot" }));
  return kids;
}

function umbrella(color, long, handle) {
  const len = long ? 48 : 30, top = 16;
  return [
    s("path", { d: `M24 ${top + 22} Q60 ${top - 22} 96 ${top + 22} Q84 ${top + 16} 72 ${top + 22} Q60 ${top + 16} 48 ${top + 22} Q36 ${top + 16} 24 ${top + 22} z`, class: `pic-cloth ${color}` }),
    s("line", { x1: 60, y1: top + 20, x2: 60, y2: top + 20 + len, class: "pic-line" }),
    s("path", { d: `M60 ${top + 20 + len} q0 9 -8 9 q-6 0 -6 -6`, class: `pic-handle ${handle}` }),
  ];
}

/* ---------- reading a choice ---------- */

const NOUN = { ジュース: "cup-soda", ワイン: "wine", ビール: "beer", 鉛筆: "pencil", ボールペン: "pen", 消しゴム: "eraser", 辞書: "book-a", お弁当: "bento", 水: "glass-water", 帽子: "cap", 傘: "umbrella",
  花: "flower-2", ケーキ: "cake-slice", 本: "book", 牛乳: "milk", 卵: "egg", サンドイッチ: "sandwich", そば: "bowl-chopsticks", カレー: "curry", りんご: "apple" };
const PLACE = { 入り口: "door-open", 駅の前: "train-front" };
const n = (x) => Number(String(x).replace(/,/g, ""));

/** One picture for a choice, or null if this choice can't be drawn. ctx: { question, all } */
export function picture(choice, ctx = {}) {
  const c = String(choice).replace(/\s+/g, "").replace(/。$/, "");
  const q = ctx.question || "";
  let m;
  if ((m = c.match(/^(\d+)時(?:(半)|(\d+)分)?(?:に(.+)で)?$/))) {
    const h = n(m[1]), mm = m[2] ? 30 : m[3] ? n(m[3]) : 0;
    if (!m[4]) return svg(...clock(h, mm));
    if (!PLACE[m[4]]) return null;
    return svg(...clock(h, mm, 36, 45, 30), item(PLACE[m[4]], 74, 24, 40));
  }
  if ((m = c.match(/^([\d,]+)円$/))) return svg(...priceTag(`${m[1]}円`));
  if ((m = c.match(/^(今週の|来週の)?((?:[日月火水木金土]曜日と?)+)$/))) {
    const marks = [...m[2].matchAll(/([日月火水木金土])曜日/g)].map((x) => DAYS.indexOf(x[1]));
    const weeks = (ctx.all || []).some((x) => /来週|今週/.test(x));
    return svg(...week(marks, weeks ? m[1] === "来週の" : null));
  }
  if ((m = c.match(/^(\d+)月(\d+)日$/))) return svg(...dateCard(n(m[1]), n(m[2])));
  if ((m = c.match(/^(\d+)番$/))) return svg(...sign(n(m[1]), /バス/.test(q)));
  if ((m = c.match(/^(\d+)ページ(?:(だけ)|と(\d+)ページ)$/))) {
    const all = [...new Set((ctx.all || [choice]).flatMap((x) => [...String(x).matchAll(/(\d+)ページ/g)].map((y) => n(y[1]))))].sort((a, b) => a - b);
    return svg(...pages(all, [n(m[1]), m[3] ? n(m[3]) : null].filter((x) => x != null)));
  }
  if ((m = c.match(/^(\d+)つ$/))) {
    const thing = Object.keys(NOUN).find((k) => q.includes(`${k}を`));
    return thing ? svg(...counted(n(m[1]), NOUN[thing])) : null;
  }
  if ((m = c.match(/^(窓|ドア|いす|かばん|机)の(隣|前|左|右|上|下|中)$/))) {
    const target = /いすを/.test(q) ? "いす" : /かぎ/.test(q) ? "かぎ" : null;
    return svg(...where(m[1], m[2], target));
  }
  if (/傘$/.test(c) && /(赤|黒)/.test(c)) {
    const color = c.startsWith("赤") ? "red" : "black";
    const long = !/短い/.test(c);
    const handle = /持つところが赤/.test(c) ? "red" : /持つところも黒/.test(c) ? "black" : "plain";
    return svg(...umbrella(color, long, handle));
  }
  const parts = c.split("と").map((p) => p.match(/^(.+?)(?:(\d+)(?:本|個|つ|枚))?$/)).map((x) => x && NOUN[x[1]] ? { icon: NOUN[x[1]], count: x[2] ? n(x[2]) : 1 } : null);
  if (parts.length <= 2 && parts.every(Boolean)) return svg(...things(parts));
  return null;
}

/** A 2×2 panel of numbered pictures, or null if any choice can't be drawn (then the words are printed). */
export function choicePanel(choices, question = "") {
  const pics = choices.map((c) => picture(c, { question, all: choices }));
  if (pics.some((p) => !p)) return null;
  return h2x2(pics);
}
function h2x2(pics) {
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

const SCENE = [
  [/電車/, "train-front"], [/店/, "store"], [/会社|機械/, "building-2"], [/先生の 部屋|先生/, "school"], [/学校から うちへ|うちから 帰ります|帰りました/, "house"],
  [/写真/, "camera"], [/お土産|プレゼント/, "gift"], [/昼ご飯|晩ご飯/, "utensils"], [/荷物/, "box"], [/病気/, "bed-double"],
];
function person(x, y, cls = "") {
  return s("g", { class: `pic-person ${cls}`.trim() }, s("circle", { cx: x, cy: y, r: 7 }), s("path", { d: `M${x - 11} ${y + 30} q0 -20 11 -20 q11 0 11 20 z` }));
}
/** The situation as a picture: two people, the place or thing, and an arrow at the speaker. */
export function scene(situation = "") {
  const icon = (SCENE.find(([re]) => re.test(situation)) || [null, null])[1];
  const g = svg(
    s("line", { x1: 4, y1: 82, x2: 116, y2: 82, class: "pic-floor" }),
    icon ? item(icon, 82, 10, 30, "faint") : null,
    person(34, 46, "me"), person(76, 50),
    s("path", { d: "M18 10 L28 30", class: "pic-arrow" }), s("path", { d: "M22 29 L29 32 L30 24 z", class: "pic-arrow-head" }));
  g.setAttribute("class", "pic scene");
  return g;
}

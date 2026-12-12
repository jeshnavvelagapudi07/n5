// The beginner course: hiragana and katakana, in small units.
// Each unit: learn the new characters → practise → unit test (choose and type).
import { rng, shuffle, sample } from "./util.js";

// [kana, romaji, ...other accepted spellings]
const H_BASE = [
  ["あ", "a"], ["い", "i"], ["う", "u"], ["え", "e"], ["お", "o"],
  ["か", "ka"], ["き", "ki"], ["く", "ku"], ["け", "ke"], ["こ", "ko"],
  ["さ", "sa"], ["し", "shi", "si"], ["す", "su"], ["せ", "se"], ["そ", "so"],
  ["た", "ta"], ["ち", "chi", "ti"], ["つ", "tsu", "tu"], ["て", "te"], ["と", "to"],
  ["な", "na"], ["に", "ni"], ["ぬ", "nu"], ["ね", "ne"], ["の", "no"],
  ["は", "ha"], ["ひ", "hi"], ["ふ", "fu", "hu"], ["へ", "he"], ["ほ", "ho"],
  ["ま", "ma"], ["み", "mi"], ["む", "mu"], ["め", "me"], ["も", "mo"],
  ["や", "ya"], ["ゆ", "yu"], ["よ", "yo"],
  ["ら", "ra"], ["り", "ri"], ["る", "ru"], ["れ", "re"], ["ろ", "ro"],
  ["わ", "wa"], ["を", "o", "wo"], ["ん", "n", "nn"],
];
const H_DAKU = [
  ["が", "ga"], ["ぎ", "gi"], ["ぐ", "gu"], ["げ", "ge"], ["ご", "go"],
  ["ざ", "za"], ["じ", "ji", "zi"], ["ず", "zu"], ["ぜ", "ze"], ["ぞ", "zo"],
  ["だ", "da"], ["ぢ", "ji", "di"], ["づ", "zu", "du"], ["で", "de"], ["ど", "do"],
  ["ば", "ba"], ["び", "bi"], ["ぶ", "bu"], ["べ", "be"], ["ぼ", "bo"],
  ["ぱ", "pa"], ["ぴ", "pi"], ["ぷ", "pu"], ["ぺ", "pe"], ["ぽ", "po"],
];
const H_COMBO = [
  ["きゃ", "kya"], ["きゅ", "kyu"], ["きょ", "kyo"],
  ["しゃ", "sha", "sya"], ["しゅ", "shu", "syu"], ["しょ", "sho", "syo"],
  ["ちゃ", "cha", "tya", "cya"], ["ちゅ", "chu", "tyu", "cyu"], ["ちょ", "cho", "tyo", "cyo"],
  ["にゃ", "nya"], ["にゅ", "nyu"], ["にょ", "nyo"],
  ["ひゃ", "hya"], ["ひゅ", "hyu"], ["ひょ", "hyo"],
  ["みゃ", "mya"], ["みゅ", "myu"], ["みょ", "myo"],
  ["りゃ", "rya"], ["りゅ", "ryu"], ["りょ", "ryo"],
  ["ぎゃ", "gya"], ["ぎゅ", "gyu"], ["ぎょ", "gyo"],
  ["じゃ", "ja", "zya", "jya"], ["じゅ", "ju", "zyu", "jyu"], ["じょ", "jo", "zyo", "jyo"],
  ["びゃ", "bya"], ["びゅ", "byu"], ["びょ", "byo"],
  ["ぴゃ", "pya"], ["ぴゅ", "pyu"], ["ぴょ", "pyo"],
];
const K_EXTRA = [
  ["ティ", "ti", "thi"], ["ディ", "di", "dhi"], ["トゥ", "tu", "twu"], ["ドゥ", "du", "dwu"],
  ["ファ", "fa"], ["フィ", "fi"], ["フェ", "fe"], ["フォ", "fo"],
  ["ウィ", "wi"], ["ウェ", "we"], ["ウォ", "wo"],
  ["シェ", "she"], ["ジェ", "je"], ["チェ", "che"], ["ヴ", "vu"],
];

const toKata = (s) => s.replace(/[ぁ-ゖ]/g, (c) => String.fromCharCode(c.charCodeAt(0) + 0x60));
const kataRows = (rows) => rows.map(([k, ...r]) => [toKata(k), ...r]);

/** Every character: { k, r: main romaji, alt: [accepted], script }. */
const ALL = new Map();
for (const [rows, script] of [[[...H_BASE, ...H_DAKU, ...H_COMBO], "h"], [[...kataRows([...H_BASE, ...H_DAKU, ...H_COMBO]), ...K_EXTRA], "k"]]) {
  for (const [k, r, ...alt] of rows) ALL.set(k, { k, r, alt: [r, ...alt], script });
}
ALL.get("ヲ").alt = ["o", "wo"]; // rare in katakana, but keep the same answers
export const charInfo = (k) => ALL.get(k);

const take = (rows, from, to) => rows.slice(from, to).map((x) => x[0]);

// Short notes for each unit. Original wording.
const UNITS_H = [
  { id: 1, title: "Vowels", chars: take(H_BASE, 0, 5), note: "Every Japanese sound is built on these five vowels: a (as in “father”), i (“machine”), u (“food”, with relaxed lips), e (“bed”), o (“more”)." },
  { id: 2, title: "K row", chars: take(H_BASE, 5, 10), note: "Add k to each vowel. Notice き and さ (unit 3) look alike: き has two crossing lines." },
  { id: 3, title: "S row", chars: take(H_BASE, 10, 15), note: "し is “shi”, not “si”. Many learners mix up し and つ (unit 4): し hooks up from the bottom, つ curves across." },
  { id: 4, title: "T row", chars: take(H_BASE, 15, 20), note: "ち is “chi” and つ is “tsu”. Say “tsu” like the end of “cats”." },
  { id: 5, title: "N row", chars: take(H_BASE, 20, 25), note: "ぬ and め look alike: ぬ has a small loop at the end. ね and れ / わ also share a shape." },
  { id: 6, title: "H row", chars: take(H_BASE, 25, 30), note: "ふ is “fu”, said softly with the lips close together. As a particle, は is read “wa” and へ is read “e”." },
  { id: 7, title: "M row", chars: take(H_BASE, 30, 35), note: "ま and も both have two crossing lines: も opens like a fish hook." },
  { id: 8, title: "Y and R rows", chars: [...take(H_BASE, 35, 38), ...take(H_BASE, 38, 43)], note: "Only three Y sounds: や, ゆ, よ. The Japanese r is a light tap of the tongue, between r, l and d." },
  { id: 9, title: "W and ん", chars: take(H_BASE, 43, 46), note: "を is read “o” and is used only as a particle. ん is the only character that is a consonant alone." },
  { id: 10, title: "Voiced sounds ゛ ゜", chars: take(H_DAKU, 0, 25), note: "Two small marks (゛) change k→g, s→z, t→d, h→b. A small circle (゜) changes h→p. ぢ and づ are rare; じ and ず are the usual spellings." },
  { id: 11, title: "Combined sounds (ゃゅょ)", chars: H_COMBO.map((x) => x[0]), note: "An i-sound character + a small ゃ, ゅ or ょ makes one sound: き + ゃ = きゃ “kya”. Compare the big や in きや (ki-ya, two sounds)." },
  { id: 12, title: "Small っ and long vowels", chars: [], words: true, note: "A small っ doubles the next consonant: きって kitte (a short pause before t). A vowel written twice is held twice as long: おかあさん okaasan. In words, えい often sounds like “ee” and おう like a long “oo”: せんせい sensei, がっこう gakkou." },
];
const UNITS_K = [
  ...UNITS_H.slice(0, 11).map((u) => ({ ...u, chars: u.chars.map(toKata), note: kataNote(u.id) })),
  { id: 12, title: "Long vowels ー and small ッ", chars: [], words: true, note: "In katakana a long vowel is a dash: コーヒー koohii (coffee). It follows the direction of writing, so it is vertical in vertical text. A small ッ doubles the next consonant, as in hiragana: ベッド beddo (bed)." },
  { id: 13, title: "Sounds for foreign words", chars: K_EXTRA.map((x) => x[0]), note: "Katakana adds small vowels to write sounds Japanese doesn't have: ティ ti, ファ fa, ウィ wi, ヴ vu. You'll see them in loanwords and names: パーティー (party), ファイル (file)." },
];
function kataNote(id) {
  return {
    1: "Katakana writes the same sounds as hiragana. It's used for words from other languages, foreign names and emphasis. Its lines are straighter and sharper.",
    2: "カ looks like hiragana か without the dot. ケ and ク are easy to mix up: ケ has an extra line.",
    3: "シ (shi) and ツ (tsu) are the famous pair: シ's short strokes sit on the left and its long stroke goes up; ツ's strokes sit on top and the long stroke goes down. ソ (so) and ン (n) are a similar pair.",
    4: "チ is chi, ツ is tsu. テ looks like a T with a roof.",
    5: "ナ is a cross with a slant; メ is two crossing strokes. ヌ looks like メ with a hook.",
    6: "ヘ is the same in hiragana and katakana. フ is fu.",
    7: "マ and ム are easy to confuse: マ points down, ム points up and right.",
    8: "ユ looks like a U turned sideways. ル (ru) and レ (re) both have one sweeping stroke.",
    9: "ン (n) and ソ (so): ン's short stroke is flatter and its long stroke goes up from the bottom. ヲ is rare in katakana.",
    10: "The same marks as in hiragana: ガ ga, ザ za, ダ da, バ ba, パ pa.",
    11: "Combined sounds work the same way: キャ kya, シュ shu, チョ cho.",
  }[id];
}

export const SCRIPTS = {
  h: { name: "Hiragana", jp: "ひらがな", units: UNITS_H, about: "The basic Japanese alphabet. Every Japanese word can be written in hiragana, and it's what you'll read first." },
  k: { name: "Katakana", jp: "カタカナ", units: UNITS_K, about: "The second alphabet, used for words from other languages (コーヒー coffee, テレビ TV), foreign names and emphasis." },
};
export const unitKey = (s, id) => `kana-${s}${id}`;

// Practice words. Each is used once all its characters have been learned. [kana, meaning]
const WORDS_H = [
  ["あい", "love"], ["いえ", "house"], ["うえ", "above"], ["あお", "blue"], ["いいえ", "no"],
  ["かお", "face"], ["あき", "autumn"], ["いけ", "pond"], ["えき", "station"], ["ここ", "here"], ["きく", "to listen"],
  ["あさ", "morning"], ["すし", "sushi"], ["かさ", "umbrella"], ["せかい", "world"], ["うそ", "lie"], ["いす", "chair"],
  ["くち", "mouth"], ["そと", "outside"], ["て", "hand"], ["たかい", "expensive; tall"], ["ちかてつ", "subway"], ["つくえ", "desk"],
  ["なつ", "summer"], ["いぬ", "dog"], ["ねこ", "cat"], ["にく", "meat"], ["なに", "what"], ["おかね", "money"],
  ["はな", "flower; nose"], ["ひと", "person"], ["ふね", "ship"], ["へた", "bad at"], ["ほし", "star"], ["ひこうき", "airplane"],
  ["まち", "town"], ["みみ", "ear"], ["むし", "insect"], ["め", "eye"], ["もの", "thing"], ["さしみ", "sashimi"],
  ["やま", "mountain"], ["ゆき", "snow"], ["よる", "night"], ["さくら", "cherry blossom"], ["くるま", "car"], ["ふゆ", "winter"], ["ほんや", "bookshop"],
  ["わたし", "I"], ["ほん", "book"], ["にほん", "Japan"], ["せんせい", "teacher"], ["みかん", "mandarin orange"], ["でんわ", "telephone"],
  ["かぎ", "key"], ["ごはん", "rice; meal"], ["かぜ", "wind; a cold"], ["でんき", "light; electricity"], ["ともだち", "friend"], ["かばん", "bag"], ["えんぴつ", "pencil"], ["ぶどう", "grapes"],
  ["おちゃ", "tea"], ["きょう", "today"], ["しゃしん", "photo"], ["じしょ", "dictionary"], ["びょういん", "hospital"], ["りょこう", "trip"], ["ぎゅうにゅう", "milk"], ["でんしゃ", "train"],
  ["きって", "stamp"], ["がっこう", "school"], ["おかあさん", "mother"], ["おとうさん", "father"], ["ざっし", "magazine"], ["ちょっと", "a little"], ["おにいさん", "older brother"], ["いっしょに", "together"], ["とけい", "clock"], ["きっぷ", "ticket"],
];
const WORDS_K = [
  ["ココア", "cocoa"], ["アイス", "ice cream"], ["スイス", "Switzerland"], ["キス", "kiss"], ["テキスト", "textbook"], ["ツアー", "tour"],
  ["テニス", "tennis"], ["カヌー", "canoe"], ["ネクタイ", "necktie"], ["ハイキング", "hiking"], ["ヒント", "hint"], ["ソファ", "sofa"],
  ["メモ", "memo"], ["マスク", "mask"], ["ハム", "ham"], ["ミス", "mistake"], ["ホテル", "hotel"], ["カメラ", "camera"], ["トイレ", "toilet"], ["ミルク", "milk"],
  ["ワイン", "wine"], ["メロン", "melon"], ["レモン", "lemon"], ["インク", "ink"], ["シャツ", "shirt"], ["ジャム", "jam"], ["チャンス", "chance"], ["キャンセル", "cancel"],
  ["ケーキ", "cake"], ["タクシー", "taxi"], ["テスト", "test"], ["ノート", "notebook"],
  ["トマト", "tomato"], ["ナイフ", "knife"], ["ハンカチ", "handkerchief"], ["コーヒー", "coffee"],
  ["スキー", "skiing"], ["クラス", "class"], ["ラジオ", "radio"], ["テレビ", "TV"], ["バス", "bus"], ["ペン", "pen"],
  ["パン", "bread"], ["ビール", "beer"], ["ゲーム", "game"], ["デパート", "department store"], ["ドア", "door"], ["ギター", "guitar"],
  ["ジュース", "juice"], ["ニュース", "news"], ["チョコレート", "chocolate"], ["メニュー", "menu"], ["コンピューター", "computer"],
  ["ベッド", "bed"], ["カップ", "cup"], ["ポケット", "pocket"], ["スーパー", "supermarket"], ["セーター", "sweater"],
  ["パーティー", "party"], ["フォーク", "fork"], ["ウェブ", "web"], ["ファイル", "file"], ["カフェ", "café"], ["チェック", "check"], ["ディズニー", "Disney"],
  ["アメリカ", "America"], ["インド", "India"], ["ロンドン", "London"], ["エレベーター", "elevator"], ["レストラン", "restaurant"], ["ボールペン", "ballpoint pen"],
];
export const WORDS = { h: WORDS_H, k: WORDS_K };

/* ---------- romaji ---------- */

const SMALL_TSU = /[っッ]/;
const vowelOf = (r) => r.at(-1);

/** All accepted romaji spellings of a word (Hepburn plus common keyboard spellings). */
export function romajiOf(word) {
  // split into units: combos first
  const units = [];
  for (let i = 0; i < word.length; i++) {
    const two = word.slice(i, i + 2);
    if (ALL.has(two)) { units.push(two); i++; }
    else units.push(word[i]);
  }
  let outs = [""];
  for (let i = 0; i < units.length; i++) {
    const u = units[i];
    let opts;
    if (SMALL_TSU.test(u)) {
      const nx = ALL.get(units[i + 1]);
      opts = nx ? [...new Set(nx.alt.map((r) => (r.startsWith("ch") ? "t" : r[0])))].concat(nx.alt.some((r) => r.startsWith("ch")) ? ["c"] : []) : ["t"];
    } else if (u === "ー") {
      opts = null; // repeat the previous vowel
    } else if (u === "ん" || u === "ン") {
      const nx = ALL.get(units[i + 1]);
      opts = nx && /^[aiueoy]/.test(nx.r) ? ["n'", "nn"] : ["n", "nn"];
    } else {
      const c = ALL.get(u);
      if (!c) return [word];
      opts = (u === "を" || u === "ヲ") ? ["o", "wo"] : c.alt;
    }
    outs = opts === null ? outs.flatMap((o) => [o + vowelOf(o), o + "-"]) : outs.flatMap((o) => opts.map((x) => o + x));
    if (outs.length > 64) outs = outs.slice(0, 64);
  }
  return [...new Set(outs)];
}

/** Normalise a typed answer: lower case, no spaces, macrons → doubled vowels. */
export function normRomaji(s) {
  return String(s || "").trim().toLowerCase()
    .replace(/[āâ]/g, "aa").replace(/[īî]/g, "ii").replace(/[ūû]/g, "uu").replace(/[ēê]/g, "ee").replace(/[ōô]/g, "ou")
    .replace(/[\s.]/g, "").replace(/’/g, "'");
}

/** Does a typed answer match a word's romaji? Long o may be typed ou or oo; n' may be n. */
export function romajiMatches(word, typed) {
  const t = normRomaji(typed);
  if (!t) return false;
  const loose = (x) => x.replace(/'/g, "").replace(/-/g, "").replace(/ou/g, "oo").replace(/ei/g, "ee");
  return romajiOf(word).some((r) => r === t || loose(r) === loose(t));
}

/* ---------- questions ---------- */

/** Characters learned up to and including a unit. */
export function learnedUpTo(script, unitId) {
  const units = SCRIPTS[script].units.filter((u) => u.id <= unitId);
  return units.flatMap((u) => u.chars);
}
const LOOK = ["あお", "いり", "きさち", "しつ", "ぬめ", "ねれわ", "はほ", "るろ", "シツ", "ソン", "クケ", "マム", "ユコ", "ウワ", "ルレ", "チテ", "ナメ", "ヌス", "ノメ"];
function similar(k) {
  const set = LOOK.find((g) => g.includes(k));
  return set ? [...set].filter((c) => c !== k) : [];
}

const allowedChars = (script, unitId) => new Set([...learnedUpTo(script, unitId).join(""), "っ", "ッ", "ー"]);
/** Practice words whose characters have all been learned by this unit. */
export function wordsFor(script, unitId, onlyNew = false) {
  const ok = allowedChars(script, unitId);
  const prev = unitId > 1 ? allowedChars(script, unitId - 1) : new Set();
  const need12 = unitId >= 12; // っ/ー words only from unit 12
  return WORDS[script].filter(([w]) => [...w].every((c) => ok.has(c))
    && (need12 || !/[っッー]/.test(w))
    && (!onlyNew || ![...w].every((c) => prev.has(c)) || (unitId === 12 && /[っッー]|(.)\1|[えけせてねへめれ]い|[おこそとのほもよろ]う/.test(w))));
}

function choiceQ(base, answer, wrong, r) {
  const choices = shuffle([answer, ...wrong.slice(0, 3)], r);
  return { ...base, choices, answer: choices.indexOf(answer) };
}

function distractChars(k, pool, r) {
  const same = similar(k).filter((c) => pool.includes(c));
  const sameLen = pool.filter((c) => c !== k && c.length === k.length && !same.includes(c));
  return [...same, ...shuffle(sameLen, r)].filter((c, i, a) => a.indexOf(c) === i && ALL.get(c).r !== ALL.get(k).r).slice(0, 3);
}

const ref = (script, unit) => ({ kanaUnit: [script, unit] });

/** kana → pick romaji */
export function readQ(k, pool, r, script, unit) {
  const info = ALL.get(k);
  const wrong = distractChars(k, pool, r).map((c) => ALL.get(c).r);
  return choiceQ({ id: `kr-${k}`, type: "kana-read", section: "kana", label: "How do you read this?", prompt: k, speak: k, ref: ref(script, unit), srs: `n:${k}`, why: `${k} = ${info.alt.join(" / ")}` },
    info.r, [...new Set(wrong)], r);
}
/** romaji → pick kana */
export function writeQ(k, pool, r, script, unit) {
  const info = ALL.get(k);
  return choiceQ({ id: `kw-${k}`, type: "kana-write", section: "kana", label: "Which character is this?", prompt: info.r, promptLang: "en", ref: ref(script, unit), srs: `n:${k}`, why: `${info.r} = ${k}` },
    k, distractChars(k, pool, r), r);
}
/** hear → pick kana */
export function listenQ(k, pool, r, script, unit) {
  const q = writeQ(k, pool, r, script, unit);
  return { ...q, id: `kl-${k}`, type: "kana-listen", label: "Listen. Which character do you hear?", prompt: "", promptLang: null, listenOnly: k, why: `You heard ${ALL.get(k).r}: ${k}` };
}
/** kana → type romaji */
export function typeQ(k, script, unit) {
  const info = ALL.get(k);
  return { id: `kt-${k}`, type: "kana-type", section: "kana", label: "Type the romaji", prompt: k, speak: k, ref: ref(script, unit), srs: `n:${k}`,
    choices: [], input: { placeholder: "e.g. ka", show: info.r, check: (t) => info.alt.includes(normRomaji(t)) }, why: `${k} = ${info.alt.join(" / ")}` };
}
/** word → type romaji */
export function typeWordQ([w, en], script, unit) {
  const rs = romajiOf(w);
  return { id: `kwt-${w}`, type: "kana-word", section: "kana", label: "Read the word: type it in romaji", prompt: w, speak: w, sub: en, ref: ref(script, unit),
    choices: [], input: { placeholder: "romaji", show: rs[0].replace(/'/g, ""), check: (t) => romajiMatches(w, t) }, why: `${w} = ${rs[0].replace(/'/g, "")} (“${en}”)` };
}
/** kana word → pick the romaji (wrong choices: near-miss readings) */
export function wordReadQ([w, en], words, r, script, unit) {
  const right = romajiOf(w)[0].replace(/'/g, "");
  const near = new Set();
  for (let i = 0; i < w.length; i++) for (const s of similar(w[i])) near.add(romajiOf(w.slice(0, i) + s + w.slice(i + 1))[0]);
  if (/[っッ]/.test(w)) near.add(romajiOf(w.replace(/[っッ]/, ""))[0]);
  if (/ー/.test(w)) near.add(romajiOf(w.replace("ー", ""))[0]);
  const others = shuffle(words.filter(([x]) => x !== w && Math.abs(x.length - w.length) <= 1), r).map(([x]) => romajiOf(x)[0]);
  const wrong = [...shuffle([...near], r), ...others].map((x) => x.replace(/'/g, "")).filter((x, i, a) => x !== right && !x.includes("-") && a.indexOf(x) === i);
  if (wrong.length < 3) return null;
  return choiceQ({ id: `kwr-${w}`, type: "kana-wordread", section: "kana", label: "How do you read this word?", prompt: w, speak: w, ref: ref(script, unit), why: `${w} = ${right} (“${en}”)` }, right, wrong, r);
}

/** romaji word → pick the kana spelling */
export function spellWordQ([w, en], words, r, script, unit) {
  const others = shuffle(words.filter(([x]) => x !== w && x.length === w.length), r).map(([x]) => x);
  // near misses: swap one character for a look-alike, or drop っ / ー
  const near = new Set();
  for (let i = 0; i < w.length && near.size < 3; i++) for (const s of similar(w[i])) near.add(w.slice(0, i) + s + w.slice(i + 1));
  if (/[っッ]/.test(w)) near.add(w.replace(/[っッ]/, ""));
  if (/ー/.test(w)) near.add(w.replace("ー", ""));
  const wrong = [...shuffle([...near], r), ...others].filter((x, i, a) => x !== w && a.indexOf(x) === i);
  if (wrong.length < 3) return null;
  return choiceQ({ id: `kws-${w}`, type: "kana-spell", section: "kana", label: `Which is “${romajiOf(w)[0].replace(/'/g, "")}” (${en})?`, prompt: "", ref: ref(script, unit), why: `${romajiOf(w)[0].replace(/'/g, "")} = ${w}` }, w, wrong, r);
}

/**
 * Questions for a unit. kind: "practice" (new characters, several ways) or "test" (new + some review, more typing).
 */
export function unitQuestions(script, unitId, kind, seed = Date.now()) {
  const r = rng(seed);
  const u = SCRIPTS[script].units.find((x) => x.id === unitId);
  const pool = learnedUpTo(script, unitId);
  const qs = [];
  const fresh = u.chars;
  if (fresh.length) {
    const big = fresh.length > 12;
    const focus = big ? sample(fresh, kind === "test" ? 16 : 14, r) : fresh;
    for (const k of focus) {
      if (kind === "practice") qs.push(readQ(k, pool, r, script, unitId), writeQ(k, pool, r, script, unitId));
      else qs.push(r() < 0.5 ? typeQ(k, script, unitId) : r() < 0.5 ? writeQ(k, pool, r, script, unitId) : listenQ(k, pool, r, script, unitId));
    }
    if (kind === "practice") for (const k of sample(focus, Math.min(focus.length, 5), r)) qs.push(typeQ(k, script, unitId));
    if (kind === "test") {
      const old = pool.filter((k) => !fresh.includes(k));
      for (const k of sample(old, Math.min(old.length, 4), r)) qs.push(typeQ(k, script, unitId));
    }
  }
  const words = wordsFor(script, unitId, true);
  const allWords = wordsFor(script, unitId);
  const nWords = u.words ? (kind === "test" ? 14 : 12) : kind === "test" ? 3 : 2;
  for (const w of sample(words.length >= nWords ? words : allWords, nWords, r)) {
    const x = r();
    const q = x < 0.4 ? typeWordQ(w, script, unitId) : x < 0.7 ? wordReadQ(w, allWords, r, script, unitId) : spellWordQ(w, allWords, r, script, unitId);
    if (q) qs.push(q);
  }
  return kind === "practice" ? qs : shuffle(qs, r);
}

/**
 * A whole-alphabet test: 30 questions. 20 characters (type, read, pick) and 10 words
 * (type, read, spell). The same seed always gives the same test, so "Test 3" is always Test 3.
 */
export function scriptTest(script, seed = Date.now()) {
  const r = rng(seed);
  const units = SCRIPTS[script].units;
  const pool = learnedUpTo(script, units.at(-1).id);
  const words = WORDS[script];
  const qs = [];
  for (const k of sample(pool, 20, r)) { const x = r(); qs.push(x < 0.5 ? typeQ(k, script, 0) : x < 0.75 ? readQ(k, pool, r, script, 0) : writeQ(k, pool, r, script, 0)); }
  for (const w of sample(words, 14, r)) {
    if (qs.length >= 30) break;
    const x = r();
    const q = x < 0.4 ? typeWordQ(w, script, 0) : x < 0.7 ? wordReadQ(w, words, r, script, 0) : spellWordQ(w, words, r, script, 0);
    if (q) qs.push(q);
  }
  return shuffle(qs, r);
}
export const FIXED_TESTS = 10;
export const fixedTest = (script, n) => scriptTest(script, `kana-${script}-test-${n}`);

/** A review question for one character (SRS key n:<kana>). */
export function reviewQ(k, r) {
  const info = ALL.get(k);
  if (!info) return null;
  const script = info.script;
  const unit = SCRIPTS[script].units.find((u) => u.chars.includes(k))?.id || 1;
  const pool = learnedUpTo(script, SCRIPTS[script].units.at(-1).id);
  const x = r();
  return x < 0.4 ? typeQ(k, script, unit) : x < 0.7 ? readQ(k, pool, r, script, unit) : writeQ(k, pool, r, script, unit);
}

export const TOTAL_CHARS = { h: learnedUpTo("h", 99).length, k: learnedUpTo("k", 99).length };

/* ---------- reading practice ---------- */

/** Which unit of each alphabet a text needs: { h: 0–12, k: 0–13 } (0 = none). */
export function unitsNeeded(text) {
  const need = { h: 0, k: 0 };
  const unitOfChar = (s, c) => SCRIPTS[s].units.find((u) => u.chars.some((k) => k.includes(c)))?.id || 0;
  for (const c of text) {
    const s = /[ぁ-ゖ]/.test(c) ? "h" : /[ァ-ヺー]/.test(c) ? "k" : null;
    if (!s) continue;
    let u = /[っッ]/.test(c) || c === "ー" ? 12 : /[ゃゅょャュョ]/.test(c) ? 11 : /[ァィゥェォヴ]/.test(c) ? 13 : unitOfChar(s, c);
    need[s] = Math.max(need[s], u);
  }
  return need;
}
/** Number of kana in a text (what reading speed is measured in). */
export const kanaCount = (text) => (text.match(/[ぁ-ゖァ-ヺー]/g) || []).length;

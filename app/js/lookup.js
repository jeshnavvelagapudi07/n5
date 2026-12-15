// Keep each inflected surface tied to its course entry, including the permanent SRS id.
import * as D from "./data.js";

const endings = "うくぐすつぬぶむる";
const stems = "いきぎしちにびみり";
const te = ["って", "いて", "いで", "して", "って", "んで", "んで", "んで", "って"];
// Masu stems ending in an i sound that don't shift to the u row.
const ichidan = /[えけげせぜてでねへべめれじ]$|^(おき|でき|かり|たり|すぎ|み|に|い|き|あび|もちい)$/;
const godanSu = /^(回|出|下ろ|押|思い出|直|なく|返|消|話|貸|過ご|目指|外|冷や|落と|指|降ろ|申|いた|生か|さ|探|捜|戻|壊|汚|動か|暮ら|沸か|渡)します$/;

// Some early cards give only kana even when the same word occurs in kanji later.
const spellings = new Map(Object.entries({
  わたし: "私", わたしたち: "私たち", きのう: "昨日", きょう: "今日", あした: "明日",
  ことし: "今年", けさ: "今朝", だれ: "誰", ことば: "言葉", ほんとう: "本当",
  ほんとうに: "本当に", あとで: "後で", いっしょに: "一緒に", ごはん: "ご飯",
}));

function forms(w) {
  const clean = s => s.replace(/［[^］]*］/g, "").replace(/（([^）]+)）/g, "／$1").replace(/[。！]$/, "").replace(/^～|～$/g, "").trim();
  const reading = clean(w.kana).split(/[、／]/)[0];
  const kana = reading.replaceAll(" ", "");
  const head = clean(w.kanji || reading).split(/[、／]/)[0] || reading;
  const variants = new Map();
  function add(base, suffixes, entry) {
    for (const suffix of suffixes.split(" ")) variants.set(base + suffix, entry);
  }
  function verb(s) {
    const polite = kana.endsWith("ます");
    const stem = polite ? s.slice(0, -2) : s.slice(0, -1);
    const k = polite ? kana.slice(0, -2) : kana.slice(0, -1);
    if (/(いらっしゃ|くださ|なさ|おっしゃ)います$/.test(kana)) {
      const base = stem.slice(0, -1);
      return [base + "る", stem, base + "らない", base + "って"];
    }
    if (/(来ます|来る)$/.test(head)) {
      const base = stem.slice(0, -1);
      return s.includes("来") ? ["来る","来","来ない","来て"].map(v => base + v)
        : ["くる","き","こない","きて"].map(v => base + v);
    }
    if (/(します|する)$/.test(head) && !godanSu.test(head)) {
      const base = s.replace(/し(?:ます|た)?$|する$/, "");
      return ["する","し","しない","して"].map(v => base + v);
    }
    const index = polite ? stems.indexOf(k.at(-1)) : endings.indexOf(kana.at(-1));
    const one = polite ? (ichidan.test(k) && head !== "置きます") || /(?:見|着|起き|降り|過ぎ|浴び|借り|足り|居|煮|診)ます$/.test(head)
      : /[いきぎしじちにひびみりえけげせぜてでねへべめれ]る$/.test(kana) && !/(入る|切る|焦る|しゃべる)$/.test(head);
    if (one || index < 0) return [stem + "る", stem, stem + "ない", stem + "て"];
    const base = polite ? stem.slice(0, -1) : stem;
    const dict = base + endings[index];
    return [dict, base + stems[index], dict === "ある" ? "ない" : base + "わかがさたなばまら"[index] + "ない",
      base + (head.endsWith("行きます") ? "って" : te[index])];
  }
  const isVerb = w.type === "verb" && /(?:ます|[うくぐすつぬぶむる])$/.test(kana);
  const entry = { ...w, dictionary: isVerb ? verb(head)[0] : head, reading: isVerb ? verb(reading)[0] : reading };
  for (const raw of new Set([head, ...clean(w.kana).split(/[、／]/), ...clean(w.kanji || "").split(/[、／]/), spellings.get(reading) || ""])) {
    const s = raw.replaceAll(" ", "");
    if (!s) continue;
    variants.set(raw, entry);
    variants.set(s, entry);
    if (isVerb) {
      const [dict, stem, neg, link] = verb(s);
      variants.set(dict, entry);
      // Potential forms, including the negative polite ending (e.g. 買えません).
      const row = stems.indexOf(stem.at(-1));
      const potential = dict.endsWith("する") ? dict.slice(0, -2) + "でき"
        : dict.endsWith("来る") ? stem + "られ"
        : head.endsWith("来ます") ? stem.slice(0, -1) + "こられ"
        : dict === stem + "る" ? stem + "られ"
        : row < 0 ? null : stem.slice(0, -1) + "えけげせてねべめれ"[row];
      if (potential) add(potential, "る ない なかった ます ました ません ませんでした て た", entry);
      add(stem, "ます ました ません ませんでした ましょう たい たくない たかった たくなかった ながら", entry);
      add(neg.slice(0, -1), "い かった くて いで", entry);
      add(link, " いる いた います いました いません ください", entry);
      add(link.slice(0, -1) + (link.endsWith("で") ? "だ" : "た"), " ら り", entry);
    } else if (w.type.startsWith("i-adj") || w.type === "adj-ix") {
      if (s.endsWith("い")) add(s === "いい" ? "よ" : s.slice(0, -1), "く くて かった くない くなかった くありません ければ", entry);
    } else if (w.type.startsWith("na-adj")) {
      add(s, "な に で だった ではない じゃない じゃなかった", entry);
    }
  }
  return variants;
}

const index = new Map();
const loads = new Map();
let longest = 0;
function load(level) {
  if (!loads.has(level)) {
    const { first, last } = D.LEVELS[level];
    const pending = D.vocabRange(first, last).then(words => {
      for (const word of words) for (const [surface, entry] of forms(word)) {
        if (!/[ぁ-ヺ一-鿿]/.test(surface)) continue;
        longest = Math.max(longest, surface.length);
        const other = index.get(surface);
        if (!other || word.lesson < other.lesson) index.set(surface, entry);
      }
    });
    pending.catch(() => loads.delete(level));
    loads.set(level, pending);
  }
  return loads.get(level);
}

// Level can also be a lesson number for a narrower vocabulary boundary.
export async function wordsIn(text, level = "n3") {
  const last = typeof level === "number" ? level : D.LEVELS[level].last;
  await Promise.all(Object.keys(D.LEVELS).filter(l => D.LEVELS[l].first <= last).map(load));
  const parts = [];
  let start = 0;
  for (let i = 0; i < text.length;) {
    let match;
    if (/[ぁ-ヺ一-鿿]/.test(text[i])) {
      for (let end = Math.min(text.length, i + longest); end > i; end--) {
        const word = index.get(text.slice(i, end));
        if (word && word.lesson <= last) {
          // A lone particle following a word is not the homophonic noun (は → 歯).
          if (end === i + 1 && /[はがにもでをとへかのや]/.test(text[i]) &&
              word.type !== "particle" && /[ぁ-ヺ一-鿿]/.test(text[i - 1] || "")) break;
          match = { text: text.slice(i, end), word };
          break;
        }
      }
    }
    // Keep grammatical endings intact rather than matching short words inside them.
    const ending = /^(?:ではありませんでした|ではありません|じゃありません|でした|です|ませんでした|ました|ません|ます)/.exec(text.slice(i, i + 12));
    if (ending && (!match || match.text.length < ending[0].length)) {
      i += ending[0].length;
      continue;
    }
    if (!match) { i++; continue; }
    if (start < i) parts.push({ text: text.slice(start, i) });
    parts.push(match);
    i += match.text.length;
    start = i;
  }
  if (start < text.length) parts.push({ text: text.slice(start) });
  return parts;
}

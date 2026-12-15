// Longest syllable first. Keep unfinished consonants visible while the user types.
const syllables = {};
for (const [prefix,row] of Object.entries({
  "":"あいうえお", k:"かきくけこ", g:"がぎぐげご", s:"さしすせそ", z:"ざじずぜぞ",
  t:"たちつてと", d:"だぢづでど", n:"なにぬねの", h:"はひふへほ", b:"ばびぶべぼ",
  p:"ぱぴぷぺぽ", m:"まみむめも", r:"らりるれろ", y:"やいゆえよ", w:"わゐうゑを",
  x:"ぁぃぅぇぉ", l:"ぁぃぅぇぉ",
})) [...row].forEach((kana,i) => { if (kana !== "-") syllables[prefix+"aiueo"[i]] = kana; });
for (const [key,kana] of Object.entries({ ky:"き",gy:"ぎ",sh:"し",sy:"し",ch:"ち",ty:"ち",ny:"に",hy:"ひ",by:"び",py:"ぴ",my:"み",ry:"り",j:"じ",jy:"じ",zy:"じ" })) {
  for (const [v,end] of Object.entries({a:"ゃ",u:"ゅ",o:"ょ"})) syllables[key+v] = kana+end;
}
Object.assign(syllables,{shi:"し",chi:"ち",tsu:"つ",fu:"ふ",ji:"じ",fa:"ふぁ",fi:"ふぃ",fe:"ふぇ",fo:"ふぉ",xtsu:"っ",ltsu:"っ","-":"ー"});

export function convert(text, katakana = false) {
  let out = "";
  for (let i = 0; i < text.length;) {
    const rest = text.slice(i,i+4).toLowerCase();
    let value, length = 1;
    if (/^n['’]/.test(rest)) { value = "ん"; length = 2; }
    else if (/^nn/.test(rest)) { value = "ん"; length = /^nn[aiueoy]/.test(rest) ? 1 : 2; }
    else if (/^n[^aiueoy]/.test(rest)) value = "ん";
    else if (/^([bcdfghjkmprstz])\1|^tch/.test(rest)) value = "っ";
    else for (let n = rest.length; n; n--) {
      const match = syllables[rest.slice(0,n)];
      if (match) { value = match; length = n; break; }
    }
    out += value && katakana ? value.replace(/[ぁ-ゖ]/g,c=>String.fromCharCode(c.charCodeAt(0)+96)) : value || text[i];
    i += length;
  }
  return out;
}

export function attachTyping(input, enabled, katakana) {
  let raw = "", end = -1, shown = "";
  const reset = () => { raw = shown = ""; end = -1; };
  enabled.addEventListener("change",reset);
  katakana.addEventListener("change",reset);
  input.addEventListener("compositionstart",reset);
  input.addEventListener("input", e => {
    if (!enabled.checked || e.isComposing || e.inputType !== "insertText" || !/^[a-z'’-]+$/i.test(e.data || "")) return reset();
    const start = input.selectionStart - e.data.length;
    if (start !== end || input.value.slice(start-shown.length,start) !== shown) reset();
    raw += e.data;
    const from = start-shown.length;
    shown = convert(raw,katakana.checked);
    input.setRangeText(shown,from,input.selectionStart,"end");
    end = input.selectionStart;
  });
}

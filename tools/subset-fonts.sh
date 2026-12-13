#!/usr/bin/env bash
# Rebuilds app/fonts/*.woff2 from the OFL originals in github.com/google/fonts, subset to the characters the site uses.
# Needs: pip install fonttools brotli. Run from the repo root after adding new kanji to data/ or app/js/.
set -euo pipefail
tmp=$(mktemp -d); B=https://raw.githubusercontent.com/google/fonts/main/ofl
python3 - <<'PY'
import pathlib
chars=set()
for p in list(pathlib.Path('data').rglob('*.json'))+list(pathlib.Path('app/js').rglob('*.js'))+[pathlib.Path('index.html'),pathlib.Path('privacy.html')]:
    chars|=set(p.read_text(encoding='utf-8'))
rng=list(range(0x20,0x7f))+list(range(0xa0,0x180))+list(range(0x2000,0x2070))+list(range(0x2190,0x21ff))+list(range(0x3000,0x3100))+list(range(0xff00,0xffef))+[0x2026,0x2122,0x25cb,0x25cf,0x2713,0x2715,0x30fb]
chars|={chr(c) for c in rng}
open('tools/font-chars.txt','w',encoding='utf-8').write(''.join(sorted(c for c in chars if ord(c)>=0x20)))
PY
get() { curl -sfL -o "$tmp/$2" "$B/$1"; pyftsubset "$tmp/$2" --text-file=tools/font-chars.txt --flavor=woff2 --layout-features='*' --output-file="app/fonts/$3"; }
get "figtree/Figtree%5Bwght%5D.ttf" figtree.ttf figtree-var.woff2
for w in Regular Medium Bold; do get "zenkakugothicnew/ZenKakuGothicNew-$w.ttf" z.ttf "zen-kaku-gothic-new-$w.woff2"; done
for w in Medium Bold ExtraBold; do get "shipporiminchob1/ShipporiMinchoB1-$w.ttf" s.ttf "shippori-mincho-b1-$w.woff2"; done
rm -rf "$tmp"

# Attribution

- **Kanji data** (N5, N4 and N3): from the KANJIDIC dictionary file, © Electronic Dictionary Research and Development Group, used under [CC BY-SA 4.0](https://www.edrdg.org/edrdg/licence.html). Taken from [davidluzgouveia/kanji-data](https://github.com/davidluzgouveia/kanji-data) (MIT). JLPT levels come from Jonathan Waller's lists at tanos.co.uk.
- **Vocabulary meanings** (N5, N4 and N3): from the JMdict dictionary, © Electronic Dictionary Research and Development Group, used under [CC BY-SA 4.0](https://www.edrdg.org/edrdg/licence.html), via [scriptin/jmdict-simplified](https://github.com/scriptin/jmdict-simplified). Entries marked `"meaningSource": "own"` were written for this project. Because of the share-alike licence, the vocabulary data is also CC BY-SA 4.0.
- **Lesson order** follows *Minna no Nihongo Shokyu I* (© 3A Corporation). Which words belong to which lesson, and their order, come from [vitto4/MinnaNoDS](https://github.com/vitto4/MinnaNoDS), as do the romaji (machine-generated). The book's translations, example sentences and conversations are not included.
- *Minna no Nihongo* is a trademark of 3A Corporation. This project is not affiliated with 3A Corporation or with the JLPT organisers (Japan Foundation / JEES).
- **Icons**: [Lucide](https://lucide.dev) (ISC licence), copied as path data into `app/js/icons.js`.
- **Listening pictures**: illustrations from [Fluent Emoji](https://github.com/microsoft/fluentui-emoji) by Microsoft (MIT licence), via the Iconify `fluent-emoji-flat` set, in `app/pics/`. Clocks, price tags, calendars, rooms and scenes are composed in `app/js/pictures.js`. No pictures are taken from JLPT or other test materials.
- **Animation**: [Motion](https://motion.dev) 12.43.0 (MIT licence, © 2024 Motion B.V.), bundled as `app/vendor/motion.js`.
- **Fonts**: [Figtree](https://fonts.google.com/specimen/Figtree), [Zen Kaku Gothic New](https://fonts.google.com/specimen/Zen+Kaku+Gothic+New) and [Shippori Mincho B1](https://fonts.google.com/specimen/Shippori+Mincho+B1), all under the SIL Open Font License 1.1, served by Google Fonts.
- **Listening audio** (`audio/listening/*.mp3`): synthesised from this project's own scripts. They use [AivisSpeech Engine](https://github.com/Aivis-Project/AivisSpeech-Engine) (LGPL-3.0) with voice models from [AivisHub](https://hub.aivis-project.com/) under the ACML 1.0 licence, via `tools/make-audio-aivis.py`. Voices: **AivisSpeech: morioki** (narrator; voice もりおき, model yuki), **AivisSpeech: まお** (women; 卯畑まお ©Oz Chat/Trippy, CV ねゆたろ), **AivisSpeech: fumifumi** (men; voice サガワフミヤ, model 黒神). `tools/gemini-batch.py` and `tools/gemini-split.py` can make the clips with Google Gemini TTS instead. The older VOICEVOX (`tools/make-audio-vv.py`) and Open JTalk (`tools/make-audio.py`) generators are kept for reference.
- **Stroke order** (`data/strokes.json`): stroke paths from [KanjiVG](https://kanjivg.tagaini.net), © Ulrich Apel, used under [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/). Extracted by `tools/make-strokes.mjs` (paths and stroke-number positions only); the extracted file is under the same licence.
- **Components** (`data/kanji-parts.json`): component groupings adapted and simplified from KanjiVG by Ulrich Apel, CC BY-SA 3.0 as above. This file including its original English stories is shared under the same licence.

## Logo

The 道 in the Nihongo Michi logo (`app/icon.svg` and the PNG icons) is drawn from the outline of the glyph in **IPAGothic** (IPA Font License Agreement v1.0, https://moji.or.jp/ipafont/license/). The outline is stored as a path (`tools/michi-glyph.path`), so no font file is shipped. The icons are made by `tools/make_icons.py` and `tools/make-icon-png.mjs`.

## Fonts
Self-hosted in `app/fonts/`, subset to the characters the site uses (`tools/subset-fonts.sh`), from github.com/google/fonts:
- Figtree — Copyright 2022 The Figtree Project Authors, SIL Open Font License 1.1 (`app/fonts/OFL-Figtree.txt`)
- Zen Kaku Gothic New — Copyright 2022 The Zen Kaku Gothic Project Authors, SIL Open Font License 1.1 (`app/fonts/OFL-ZenKakuGothicNew.txt`)
- Shippori Mincho B1 — Copyright 2021 The Shippori Mincho Project Authors, SIL Open Font License 1.1 (`app/fonts/OFL-ShipporiMinchoB1.txt`)

## N3 audio

N3 listening scripts are original. The recordings use Open JTalk via
[pyopenjtalk-plus](https://github.com/tsukumijima/pyopenjtalk-plus) with the
[Tohoku University Japanese HTS voice](https://github.com/icn-lab/htsvoice-tohoku-f01),
Mei (MMDAgent, Nagoya Institute of Technology) and
[NIT Japanese male voice](https://open-jtalk.sourceforge.net/) by the Nagoya Institute of Technology.
See [recording instructions](tools/sets/n3/listening/README.md).
- **Component font** is a subset of Noto Sans CJK JP from the Debian fonts-noto-cjk package under the SIL Open Font License. See `app/fonts/OFL-NotoCJK.txt`.

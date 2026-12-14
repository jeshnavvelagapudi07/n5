# N3 listening

The UTF-8 sources use one item per line under a question type heading.
For task, point and summary, enter the introduction, question and script.
Separate speakers with / and prefix each turn with F or M. For expression,
use a situation and its English meaning. For response, use a single turn.
Follow these fields with the correct choice, alternatives and explanation.
Separate fields with a vertical bar. The builder shuffles by stable item ID.

From the repo root, run `python3 -I tools/sets/n3/build_listening.py` with
fugashi and unidic-lite installed. Generate MP3 files using ffmpeg and
`python3 -I tools/make-audio-aivis.py --n3` with the local AivisSpeech service.

Since 2026-12-14 all N3 audio is AivisSpeech (same voices as N5/N4). The offline route below is only a fallback. Install pyopenjtalk-plus
0.4.1.post10, numpy and ffmpeg. Set HTS_VOICES to a folder containing
tohoku-f01-neutral.htsvoice and nitech_jp_atr503_m001.htsvoice. The Mei
voice comes with pyopenjtalk-plus. Run
`python3 -I tools/make-audio-aivis.py --n3-openjtalk`.
Always rebuild the corresponding recording after changing words or choice order.

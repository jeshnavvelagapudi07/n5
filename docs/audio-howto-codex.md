# How the listening audio is made (AivisSpeech) and the Codex prompt

**Done 2026-12-14 (by Claude):** all 190 N3 clips were made again with AivisSpeech, and 22 wrong kana readings were fixed (FIXES in tools/sets/n3/build_listening.py). Earlier status: all N5 and N4 clips use AivisSpeech. `tools/sets/n3/listening/README.md` says the first
N3 clips (190 files, `audio/listening/n3-*.mp3`) used the offline Open JTalk fallback (`--n3-openjtalk`),
which sounds more robotic. They should be made again with AivisSpeech.

## The process Claude used

1. **Engine:** AivisSpeech Engine (free, open source, runs locally): github.com/Aivis-Project/AivisSpeech-Engine.
   Run `uv sync`, then `uv run python run.py --port 10101`. On first start it downloads its language model
   from huggingface.co.
2. **Voices** (AivisHub, ACML 1.0 licence, credit required; records are in `docs/legal/voices/`):
   - narrator: morioki, style ノーマル, model `baaae3c0-7b22-4605-8ba5-80c959b41a48`
   - women: まお, style おちつき, model `a59cb814-0083-4369-8542-f51a29e72af7`
   - men: fumifumi, style ノーマル, model `71e72188-2726-4739-9aa9-39567396fb2a`
   Install each one with `POST /aivm_models/install` and `url=https://hub.aivis-project.com/aivm-models/<uuid>`.
3. **Script:** `tools/make-audio-aivis.py` reads `data/n{3,4,5}/listening/*.json`:
   - It removes learner spaces, so phrases flow like natural speech.
   - It reads the kanji text, but if the engine's reading differs from the stored kana, it reads the kana instead and prints the line ("read from kana").
   - Speed: 0.92–0.95 for N5, the natural pace (1.0) for N4/N3.
   - Pauses: 0.7 s between turns, 1.0 s after the intro, 0.8 s between spoken choices.
   - It joins everything at 24 kHz mono, normalises loudness (ffmpeg loudnorm I=-17, TP=-1.5) and writes 64 kbps MP3s.
4. **Checks:** listen to a few clips, make sure no line is misread, and run `npm test`. Credits stay in the footer, ATTRIBUTION.md and README.md.

## Codex prompt (copy everything in the box)

```text
Repository: jeshnavvelagapudi07/n5. Read docs/PROJECT_GUIDE_0_TO_100.md and docs/audio-howto-codex.md first.

TASK: make every N3 listening recording again with AivisSpeech, exactly the way the N5 and N4 audio was made, so all levels have the same natural voices. Do NOT use the offline Open JTalk fallback (--n3-openjtalk), Gemini, or the browser voice.

HOW THE AUDIO IS MADE (follow exactly)
1. Install the AivisSpeech Engine OUTSIDE the repo (free, open source):
   git clone https://github.com/Aivis-Project/AivisSpeech-Engine && cd AivisSpeech-Engine && uv sync
   uv run python run.py --port 10101   (keep it running; on first start it downloads its language model from huggingface.co)
2. Install the three voices from AivisHub (all ACML 1.0, already credited on the site):
   for each uuid in baaae3c0-7b22-4605-8ba5-80c959b41a48 (morioki, narrator), a59cb814-0083-4369-8542-f51a29e72af7 (まお, women), 71e72188-2726-4739-9aa9-39567396fb2a (fumifumi, men):
   curl -X POST "http://127.0.0.1:10101/aivm_models/install" -F "url=https://hub.aivis-project.com/aivm-models/<uuid>"
   Then check that GET http://127.0.0.1:10101/speakers lists morioki (ノーマル), まお (おちつき) and fumifumi (ノーマル).
3. Make the audio with the existing script; do not write a new generator and do not change voices, speeds, pauses or loudness:
   python3 -I tools/make-audio-aivis.py --n3        (AIVIS=http://127.0.0.1:10101, needs ffmpeg with libmp3lame)
   This rewrites audio/listening/n3-*.mp3 (190 files, including the n3-mondai-* intros).
4. Read the "read from kana:" lines it prints at the end. For each one, check the kana in data/n3/listening is correct. If a reading is wrong, fix the source in tools/sets/n3/ (and the FIXES map in tools/sets/n3/build_listening.py), rebuild with python3 -I tools/sets/n3/build_listening.py, and make only that clip again: python3 -I tools/make-audio-aivis.py <id>.
5. Spot-check: decode every new file with ffmpeg (ffmpeg -v error -i f -f null -), compare durations with the old files (none should be under 2 s or wildly different), and list 5 clip ids for the owner to listen to.
6. Update tools/sets/n3/listening/README.md: the N3 audio is now AivisSpeech, and the Open JTalk route is only a fallback. Bump the sw.js VERSION. Add a docs/production/PROGRESS.md entry (newest first) and mark the status in docs/audio-howto-codex.md as done.

IF THE ENGINE CANNOT RUN (no network to github.com, hub.aivis-project.com, api.aivis-project.com or huggingface.co, or not enough disk/RAM): STOP. Do not fall back to Open JTalk and do not commit lower-quality audio. Report exactly which step failed and the error. (Codex in the cloud may be blocked; Codex CLI on the owner's own computer has internet and works.)

FOR ANY FUTURE LISTENING (new checkpoint or mock items, e.g. from docs/no-repeat-questions.md): always make the audio with steps 1–4 above.

CHECKS BEFORE PUSH (all must pass, do not weaken any test)
npm run lint && npm run check:data && npm test && python3 -I tools/audit_checklist.py --check
Commit and push to main (git pull --rebase origin main if rejected). No model names in commit messages.
Report: files made, misread lines fixed, test results, anything not done.
```

# Voice model licences (saved 13 December 2026)

The listening audio uses three AivisHub voice models. These files are a dated record of their licence terms.

| Voice | AivisHub model | Licence | Saved copies |
|---|---|---|---|
| AivisSpeech: morioki (narrator) | [baaae3c0-…](https://hub.aivis-project.com/aivm-models/baaae3c0-7b22-4605-8ba5-80c959b41a48), v1.0.0, voice もりおき, model yuki | ACML 1.0 | `morioki.json`, `morioki-page.pdf` |
| AivisSpeech: まお (women) | [a59cb814-…](https://hub.aivis-project.com/aivm-models/a59cb814-0083-4369-8542-f51a29e72af7), v1.2.0, 卯畑まお ©Oz Chat/Trippy, CV ねゆたろ | ACML 1.0 | `mao.json`, `mao-page.pdf` |
| AivisSpeech: fumifumi (men) | [71e72188-…](https://hub.aivis-project.com/aivm-models/71e72188-2726-4739-9aa9-39567396fb2a), v1.0.0, voice サガワフミヤ, model 黒神 | ACML 1.0 | `fumifumi.json`, `fumifumi-page.pdf` |

- `*.json`: the model's record from the AivisHub API (`api.aivis-project.com/v1/aivm-models/<uuid>`), trimmed to name, description, creators, version, `license_type` and checksum.
- `*-page.pdf`: the model's AivisHub page printed on the same day (images that didn't load are missing; the text is complete).
- `ACML-1.0.md`: the licence text, from github.com/Aivis-Project/ACML.

What ACML 1.0 allows, in short (the Japanese text is the only binding version):
- Any personal, non-profit or commercial use that isn't on the prohibited list; credit is optional.
- Prohibited: passing the audio off as the real speaker or an official source, harming the speaker's image, attacking or harassing people, fake news, misleading marketing, political or religious campaigning, and crime.
- Fixed learning audio made from this project's own scripts is none of those. The site doesn't let users type text for these voices.
- The models themselves aren't redistributed here (only the generated MP3s), so the "attach the licence when sharing the model" rule doesn't apply.
- The まお page asks for the credit "AivisSpeech: まお"; ATTRIBUTION.md uses it.

# Michi design system (道)

The look of Nihongo Michi: **washi paper and sumi ink**, **vermilion (朱 shu) for action**, and a
**Japanese railway route map** for the learning journey. The live version of everything here is at
`#/styleguide`.

## Ideas

| Idea | Where it shows |
|---|---|
| Route map | Each level is a line with its own colour (`--line-kana`, `--line-n5` …). Lessons are stations with numbered plates (`station()` → N5·06). Checkpoints are transfer stations, the mock exam is the terminal. |
| Paper and ink | Warm paper background with a faint fibre texture, ink-black text, cards as sheets of paper. |
| Seals (判子) | The brand mark 道, and the 合格 / 優 stamp on passing results and the mock-exam report. |
| Practice grid (田) | Kanji are drawn in a red practice square with centre guides. |
| Exam paper | The mock exam uses a Mincho typeface, boxed question numbers and oval mark-sheet bubbles. |

## Files (`app/css/ds/`)

| File | Contents |
|---|---|
| `tokens.css` | Colours (light and dark sets), route-line colours, chart ramps, type scale, spacing, radii, shadows, easings, durations, layout sizes |
| `base.css` | Element styles: body, headings, links, tables, forms, focus ring, switches |
| `components.css` | Buttons, cards, chips, badges, bars, rings, station plates, stat tiles, notices, breadcrumbs, segmented controls, toasts, seals, skeletons, empty states, chart tooltip |
| `shell.css` | App frame: sidebar rail (≥1024px), top bar and bottom tab bar (<1024px), signed-out and exam modes |
| `pages.css` | Dashboard, route map, lessons, quiz, results, kana, accounts, search, settings, progress charts, style guide |
| `exam.css` | JLPT mock exam (booklet with furigana, listening audio deck, score report) and print styles |
| `motion.css` | Page transitions, keyframes, reduced motion |

`app/css/src.css` imports them after Tailwind's reset; `npm run build:css` writes `app/css/app.css`.
No utility classes are generated, so class names mean only what these files say.

## Colour

All text pairs meet WCAG AA in both themes. Dark mode is its own palette, not an inversion.

| Token | Use | Light | Dark |
|---|---|---|---|
| `--shu` | Primary buttons, current place, progress | #C2401F (white text 5.2:1) | #C9472A (4.75:1) |
| `--ai` | Links, listening, information, focus ring | #2C4E91 (7.9:1 on paper) | lighter indigo |
| `--matcha` | Correct, passed | #3E6125 text (7.0:1) | lighter green |
| `--kin` | Mastered | #8A5A0B text (5.8:1) | lighter gold |
| `--danger` | Wrong answers, errors | #B42318 (6.5:1) | lighter red |
| `--muted` | Secondary text | #69635A (5.9:1) | #A6A097 (6.6:1) |
| `--faint` | Decoration only (3.5:1), never text | #8F887E | — |

Status is never shown by colour alone: chips carry an icon and a word, answers carry ✓/✗ icons.

## Type

- **Figtree** for Latin text and numbers, **Zen Kaku Gothic New** for Japanese (`[lang=ja]`),
  **Shippori Mincho B1** for display glyphs (greeting, kanji, seals, exam booklet).
- Scale (`--fs-*`): 11, 12, 14, 16, 18, 22, 24–30, 30–42, 38–60 px; the large sizes are fluid (`clamp`).
- Headings use tight tracking; stat numbers use the sans, never the serif.

## Components (`app/js/ui.js`)

`page()`, `crumbs()`, `btn()` / `btnLink()` (`primary`, `soft`, `ghost`, `danger`, `small`, `lg`, `wide`),
`iconBtn()`, `chip()`, `bar()`, `ring()`, `station()`, `stat()`, `seg()`, `switchEl()`, `notice()`,
`skeleton()`, `empty()` (with a drawn ensō), `toast()`, `vizTip()`, and `icon()` (Lucide icons, `app/js/icons.js`).

## Motion

- Page changes use the View Transitions API (old page fades up, new page rises in); the theme switch
  spreads from the button as a circle.
- Page blocks rise in one after another (`--i`); route-map stops follow (`--n`).
- Quiz feedback: right answers pop, chime softly and release a few petals; wrong answers shake and play a low tone; the answer bar slides up and docks.
- Springs come from `linear()` easings in CSS and from Motion (`app/vendor/motion.js`, 11 KB) in JS.
- **Reduced motion** (OS setting, or Settings → Animations → Reduced) turns all of it into instant changes.

## Charts (`#/progress`)

- One hue per chart, with steps checked for contrast and colour-blind separation in both themes:
  activity heatmap (vermilion ramp), review stages (indigo ramp), lesson status (green ramp).
- Every chart has a legend, a tooltip on hover **and** keyboard focus, and a "Show as a table" view.
- Reference lines (pass marks) are 1.5px dashed and labelled.

## Layout

- ≥1024px: 260px sidebar rail plus a 1100px content column.
- <1024px: sticky top bar (brand, search, settings) and a bottom tab bar with the five main places.
- Tested at 375, 768 and 1366px wide with no horizontal scrolling.

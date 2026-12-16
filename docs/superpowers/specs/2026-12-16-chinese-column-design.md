# Chinese column, tappable characters, underlined terms, margin anchors

Billy approved this on 2026-12-16 ("i like a and go for it ... knock it all out without me").

## Intent
Diamond reads like tao-of-power: the Chinese in vertical columns, every character tappable with its reading,
a play button and its meaning; the terms of the book underlined in the English; the margin note opened from a
phrase in the text. Shared code lives once, in the book-of-changes core.

## Approaches
- **Core column module (chosen).** Move tao's column builder into book-of-changes `app/js/core/column.js` and
  `app/css/column.css`, copy them byte for byte into Diamond. Tao adopts it later (TODO), because tao's Listen
  depends on its own cells.
- Copy tao's code into Diamond: two copies to keep in step. Rejected (DRY).
- Write a Diamond-only column: a third design to keep. Rejected.

## Design
- **Column.** `columnModel(text)` (pure): lines (split on line breaks) → clauses (ended by ，；。：！？) → cells.
  A cell is one character with the marks after it; an opening mark (「『《) joins the next character. So a column
  never starts with a mark, and in "Lines" each clause starts a new column. `zhColumn(text, opts)` renders it:
  vertical-rl, vertical punctuation forms, "Lines" / "As printed" layout (remembered), the box scrolls to its
  right edge where reading starts, and a fade with "← more" while text is to the left.
- **Characters.** Each character is a button. It opens a drawer on Diamond's own sheet: the big character, the
  reading here, a play button per reading (core `audio.js`, recorded syllables, the device voice as fallback),
  the meanings, the parts, the Shuowen line where the tao lexicon has one, links to the drawers that hold the
  character, and Wiktionary and the ctext dictionary. Characters of a word or character drawer show in the accent colour.
- **Lexicon.** `scripts/build-lexicon.mjs` writes `app/data/lexicon.json` for the 427 characters of the sutra:
  pinyin and definition from Unihan (tao's pinned `sources/`), senses, parts and Shuowen from tao's lexicon.
  Tao's prose fields (story, gap) stay out. `sources/readings.json` holds the Buddhist readings of words
  (般若 bōrě, 菩薩 púsà, 阿耨多羅三藐三菩提 …), so the drawer says and plays the reading the sutra uses.
- **Audio.** `app/audio/` holds the syllables the lexicon needs (CC BY-SA, LICENSE.txt), copied from tao.
  About credits them. The offline copy uses the device voice.
- **Underlined terms.** A drawer may carry `match`: English words that open it. At render time the first
  mention in each block (one section's English, one note, one chapter) becomes a drawer link. A `character` or
  `word` drawer matches only in the sections whose Chinese holds its characters. Hand markup, its six-link cap and
  the plain-text hash do not change.
- **Margin anchor.** Each section has `noteAt`, a phrase found once in its English. It renders as a dotted
  link that opens "In the margin" in the sheet. The "In the margin" details stay.
- The column is built when "Read the Chinese" opens (also when a visit restores it open), so `#/all` stays light.

## Non-goals
Listen (whole-section playback) and stroke order. Tao keeps its own column until the TODO.

## After review (2026-12-16)
The panel and the code and UI reviews led to: one Tab stop for the column with arrow keys, the whole text for
screen readers, the column's sideways place kept with the visit, readings first as the sutra reads them
(佛 fó, 地 dì, 還 huán …), a lexicon for every character a reader can tap, the margin phrase as a solid green
link named "margin note", and "like" no longer a drawer word.

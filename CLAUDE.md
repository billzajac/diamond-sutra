# CLAUDE.md

The Diamond Sutra · Where do I end? A reader for the Diamond Sutra: 32 sections
in a new English rendering beside Kumārajīva's Chinese, margin notes, a question
and a private journal for each section, six Touching the Earth meditations, and
twelve illustrated history chapters. A companion to `../tao-of-power`. Live at
https://diamond.windupworkshop.com (Cloudflare Worker: static assets, and an optional passkey sync of the
journal in D1 `diamond-sync`).
The main reader uses a phone, in the Brave browser. Test at phone width.

## Commands

```sh
npm test             # node --test tests/*.test.js tests/core/*.test.js (Node 22.22+; content, upgrade, reader in jsdom, core)
npm run serve        # local D1 schema, then wrangler dev on http://localhost:5183 (app/_headers: CSP, CORS);
                     # needs .dev.vars (git-ignored): RP_ID=localhost, ORIGIN=http://localhost:5183
npm run portable     # write "The Diamond Sutra.html", one self-contained offline copy (git-ignored)
node scripts/build-sanskrit.mjs   # rebuild app/data/sanskrit.json from sources/vajracchedika-gretil.txt
npm run library      # rebuild app/data/search/ for the Library (needs ../library with npm ci and npm run build)
npm run lexicon      # rebuild app/data/lexicon.json and readings.json, then copy new syllables into app/audio/
                     # (needs ../book-of-changes with its Unihan file, ../tao-of-power, and the network)
npm run deploy       # npm test, then wrangler deploy (needs a Cloudflare login)
npx wrangler d1 execute diamond-sync --remote --file worker/sync-schema.sql   # only when the core schema changes
```

Run `npm test` before you say a change is done. Run `npm run portable` after
any change to the reader. Run `npm run library` after any change to `sections.json`, `four-lines.json`,
`practice.json`, `history.json`, `glossary.json`, `timeline.json`, `routes.json` or `art.json` in `app/data/`, or `app/prose.js`; `tests/library.test.js` fails until you do.

## Layout

- `app/` is the whole site. No bundler, no framework, no service worker.
  - `index.html`, `book.css`, `reader.js` (hash router: `#/`, `#/contents`, `#/p/N`, `#/p/N/note`,
    `#/p/N/question`, `#/all`, `#/practice[/id]`, `#/history[/N]`, `#/journal`, `#/draw[/how]`, `#/about`,
    `#/four-lines[/part]`, `#/timeline[/century[/event]]`, `#/map[/route]`, `#/about[/part]`, and `#/drawer/ID` and
    `#/art/ID` (a drawer or a work of art as a page, for links from the Library; `[data-part]` marks each part);
    `#/p/N/line-ID` opens a section at a line the Four lines page lists, `#/p/N/sanskrit` at its note on the two texts, `#/p/N/voice` at "Who was …?").
  - `store.js`: one storage object for every core call (memory mode while storage cannot be read), the journal in
    memory (`state`), the syncer and the Sync UI, and `startJournal()` (the start order).
  - `identity.js`: the journal store (`makeJournal`, app `diamond`, units 1 to 32), shared with the Worker.
  - `upgrade.js`: moves the old keys (`diamond:reflection:N`, `diamond:draws`) into the journal, with no loss.
  - `journal-view.js`: the box under each question (draft, Save, Edit, Delete) and the Journal page.
  - `js/core/`: byte copies of the book-of-changes core (journal, sync, Sync UI, drafts). See `docs/CORE.md`;
    do not edit them here. `tests/core-copy.test.js` checks them.
  - `chars.js`: the character drawer (reading, play buttons, meanings, the drawers that hold the character) and
    `hereReadings()`, the reading the sutra uses at each place (`data/readings.json`, from `sources/readings.json`).
    `data/lexicon.json` holds every character of the sutra (`scripts/build-lexicon.mjs`: Unihan, plus the senses,
    parts and Shuowen lines of the tao-of-power and book-of-changes lexicons) and every Han character a reader can
    tap elsewhere (English, notes, drawers, chapters). A single character in `sources/readings.json` (佛 fó) puts
    the sutra's reading first. `app/audio/` holds the syllable
    recordings (CC BY-SA, `LICENSE.txt`), loaded on a tap. The offline copy uses the device voice.
  - The Chinese: core `js/core/column.js` and `css/column.css` (columns read top to bottom, right to left; "Lines"
    starts each clause in a new column, a mark stays with the character before it). The column is built when
    "Read the Chinese" opens, or before a visit's place is restored with it open. Every character is a button;
    the characters are one Tab stop (arrow keys: Up and Down by character, Left and Right by clause), and screen
    readers get the whole text as one hidden paragraph.
  - `terms.js`: the drawers' `match` words, underlined when the page renders (first mention per block: one
    section's English, one note, one chapter). A character or word drawer matches only in sections whose Chinese
    holds it; the other drawers match anywhere. A word is whole (a hyphen joins words), and a word inside a link
    already in the block stays plain. The words and the plain-text hash do not change.
  - `draw.js`: the salākā draw (1 to 32, chosen with `crypto` before the basket moves) and its basket.
  - `markup.js`: drawer links `[[shown text|id]]` in `en`, `note`, `question` and chapter bodies; `plainText()`
    gives the words a reader sees (previews and the Library export use it).
  - `sheet.js`: the drawer sheet. The whole sheet is one history entry (`sheet: true`); Back closes it.
    Inside it, "←" goes back one drawer, and a crumb goes back to any earlier one; a drawer already in the
    trail is not stacked again. Going back shows the earlier drawer at its scroll, and the link that led on
    from it blinks (core `trail.js`, as in the Tao reader); a step deeper blinks its crumb; Close blinks the
    word that opened the sheet. A link out of the sheet keeps the sheet's entry with its trail (`trail`: each
    drawer's `key`, the top drawer's scroll and open parts, the link left by), so Back returns to the page with
    the same drawers (`reopenTrail` in `reader.js` rebuilds them with `viewOf(key)`).
  - "Section 22" and "Sections 12, 15 and 32" in notes, drawers and chapters link to their sections
    (`sectionLinks`); the words do not change.
  - "Read the Sanskrit", under "Read the Chinese" (`sanskritBlock`, `fillSanskrit`): the section's Sanskrit from
    `data/sanskrit.json`, loaded when it first opens (or before a visit's place is restored with it open; its
    `<details>` is named `sanskrit-N`). The text is P. L. Vaidya's edition (1961) as GRETIL gives it, under
    CC BY-NC-SA 4.0: `sources/vajracchedika-gretil.txt`, split into the edition's 32 sections by
    `scripts/build-sanskrit.mjs` (page marks removed, a new line after each daṇḍa). Keep the credit and the license link.
  - `voices.js`: other voices in the margin (Alan Watts). A section's `voice` (`{ by, art, text }`) is a card
    under its note, with a line drawing (`VOICE_ART`) and "Who was …?" (`VOICES`: who they were, and sources).
    A voice is not a drawer. Its text counts as the note's for the hash test, links and the Library.
  - `map.js`: maps as SVG from `data/map.json` (built once by `scripts/build-map.py` from Natural Earth 1:50m:
    land, lakes, rivers, no borders). Place buttons sit over the drawing; close places share one button.
  - `time.js`: `yearText()`, centuries, lanes and `eventSlug()` (an event's address, from its first words) for the timeline.
  - `prose.js`: the words of About and "How the draw works", and the Sanskrit parallels in two margins (`PARALLELS`).
  - `landscape.js` (the cover) and `plates.js` (the line illustrations) draw on canvas.
  - `data/sections.json`, `practice.json`, `history.json`: the content. `data/glossary.json`: the drawers
    (`id → { title, kind, zh?, sa?, pi?, dates?, place?, body ≤ 90 words, more? ≤ 250, sources }`), loaded on
    first use, never with the cover. Also on first use: `timeline.json` (sorted by `from`, BCE negative, four lanes),
    `routes.json` (stages between place drawers, each with a certainty and a source), `map.json`, and `art.json`
    with `app/art/*.jpg`. `loadData(name)` loads each once; a route's page waits for its files (`needs()`), then
    renders and restores its place once. History chapters carry `era: [from, to]` and `art: [id]`.
  - "Four lines" (`fourLines`, `data/four-lines.json`, loaded on first use): the sutra's 即非 X，是名 X, rendered
    everywhere as "X is not X. That is called X." ("That is why it is called X" only where the Chinese has 故),
    every place it appears (each line word for word from its section, by its groups, closed at first), ways of
    reading it and the readers' dissent. `four-lines.js` (`FOUR_LINES`) picks the sections that link to it from their
    Chinese; `lineOf()` finds a listed line by its section and `id`. A tapped line opens its section at
    `#/p/N/line-ID` (`showLine`): each piece of its text gets a `span.here-line`, which blinks, then keeps a soft
    mark. In the page's text, `[[words|p/13/line-world]]` and `[[words|practice/before]]` link to places
    (`PLACE` in `markup.js`), not drawers. A part or reading can hold `tryIt` (the four lines with the reader's own
    word, kept nowhere), `scene` or `ship`. `scene`: `where.js`, "Where do I end?", a card: the four lines as
    buttons, their words, a 2D canvas (a figure in outline, filled by points that stream in and out; named `things`
    that fade in and out with how each comes in; at "Here." body, speech and mind going out), and a slider further
    out and further back (`back.stops`, now to the beginning, here at the centre: the Earth as a globe, the Solar
    System with the orbits squeezed by a square root, the web of galaxies drawn in to one point at the end); every name is also in a list as
    text, and without a canvas or the observers it stays text. `ship`: `ship.js`, an SVG ship of twelve planks to
    replace, Hobbes's second ship, and a plank's own makings. `docs/four-lines-conversation.md` keeps the models'
    conversation behind the page. `tests/four-lines.test.js` holds the lines, their ids, the links both ways, the
    English shape of 是名, the notes' quotes and the scene's shape.
  - `globe.js` (`LAND`): the Earth's coasts for that globe, written by `node scripts/build-globe.mjs <ne_110m_land.geojson>`
    from Natural Earth 1:110m land (public domain); `data/map.json` holds only two regions, so it cannot give a globe.
  - A section's `differs` (`{ body, zh, zhEn, sa, saEn, after? }`): where Kumārajīva's Chinese and Vaidya's
    Sanskrit differ, quoted from both (the test checks each quote), at the top of "Read the Sanskrit".
  - `data/search/`: the Library's search export, built by `scripts/build-library.mjs` from the entries of
    `scripts/library-entries.mjs`: the sections, notes, questions, the whole Sanskrit with its credit and `differs`, who the other voices were (`#/p/N/voice`), the parts of Four lines, the
    practices, the history chapters, the timeline's events, the map's journeys, the art, the drawers and About, each with its own address. Left out: the character drawers of `lexicon.json` (dictionary data) and the map journeys' certainty and source lines. New kinds of text go there too, or
    the Library cannot find them. Chapter search ranks the sections only; the rest answer word search. The Library
    (https://library.windupworkshop.com) fetches it cross-origin; `app/_headers` allows that origin.
- `sources/zh.json`: the Chinese witness. `tests/content.test.js` checks that the sections keep it exactly.
- `worker/pack.js`: the Wrangler entry (the core Worker with Diamond's values; 403 for any other origin).
  `worker/index.js`, `sync.js`, `body.js`, `analytics.js`, `sync-schema.sql` are core copies.
- `scripts/portable.mjs`: the offline copy. It links the modules from `reader.js`, each in its own scope, in
  import order. Only `import { a, b as c } from './x.js'` and `export function|const` are allowed; only
  `reader.js` may use top-level await. `tests/modules.test.js` checks that each of Diamond's own modules imports
  what it uses. `tests/reader.test.js` runs the offline copy in jsdom. The offline copy offers no sync.

## Rules

- **DOM.** Text goes in through `textContent` and `append()` only. No `innerHTML`.
- **CSP** (`app/_headers`): same origin only. No inline scripts or styles, no external fonts or CDNs.
- **Practices.** Each has a stable `id` (`#/practice/mirror`). The first six keep their old numbers
  (`#/practice/6`), so append new practices; `group: "short"` lists one under "Short practices".
- **Journal.** Reflections and draws live in this browser (`diamond.journal.v1`, drafts in `diamond.draft.N`),
  and on the server only when the reader turns on sync with a passkey. Sync is offered only on https (or
  http://localhost) while storage is readable; a browser with no sync record asks the server nothing.
  Without storage, the reader keeps the journal in memory and says so.
- **History.** The chapters are the path: the contents page has one main button, Begin (or "Continue · Chapter N"
  once a chapter was read, which reopens that chapter's visit; past Chapter 1, a quiet "Begin again" sits under it). "This time in the timeline" in a chapter opens
  `#/timeline/<century>` at the chapter's own time. The timeline and the map
  are side trips (`sideTrips()`), offered on the contents page and in every chapter. Their way back
  (`wayBack()`) reopens the chapter's own visit, so its place and open `<details>` return; across days it uses
  the chapter number in `diamond:history:last`.
- **Back.** Each visit keeps its scroll place (and `anchor`: the start of the block at the top of the screen, so a
  change above it does not move the place) and open `<details>` in memory, in `sessionStorage` (by visit token) and in `history.state`,
  so Back, a reload and a discarded tab return to the same place. A built Chinese column's sideways place (its
  distance from the right edge) is part of it (`cols`), and so is the link, word or character the reader left by
  (`left`, a `trail.js` record): it blinks on the way back when it is on screen.
- **Margin.** Each section's `noteAt` is a phrase found once in its English, outside its drawer links. It opens
  "In the margin" in the sheet (`marginView`); the details at the end stay. `tests/chinese.test.js` checks it.
- **Drawers.** Markup changes no word: `tests/glossary.test.js` holds a hash of the plain text. Link a term in a
  section's English only where it first appears in the book or is central there (at most 6). Never mark up `zh`. A drawer's `match` lists the English words that open it; add only words that
  translate the drawer's subject wherever its scope allows (for example "mind" is not `xin`: in "object of mind"
  it translates 法).
  Every drawer states only what its sources support, and hedges legends ("the Platform Sutra tells").
- **Art.** Public domain or CC0 only, from Commons file pages, The Met, Cleveland, the Art Institute of Chicago,
  or the British Library where it says public domain. For a 3D object the photo's own license counts. At most
  260 KB a file, with `width` and `height` set. `tests/art.test.js` holds these rules. The offline copy has no
  images: it shows the caption and the link.
- **Content.** The English, notes, questions, meditations and history chapters are new writing.
  Thích Nhất Hạnh's teaching inspired the meditations; do not copy his text or any modern translation.
  History chapters link to their sources.
- Light and dark themes follow the system setting.
- No italics (they read poorly on a phone): a verse sits on a tinted panel, a foreign word takes the gold.

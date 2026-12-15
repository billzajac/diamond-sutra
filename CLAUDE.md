# CLAUDE.md

The Diamond Sutra · Where do I end? A reader for the Diamond Sutra: 32 sections
in a new English rendering beside Kumārajīva's Chinese, margin notes, a question
and a private journal for each section, six Touching the Earth meditations, and
twelve illustrated history chapters. A companion to `../tao-of-power`. Live at
https://diamond.windupworkshop.com (Cloudflare Worker, static assets only).
The main reader uses a phone, in the Brave browser. Test at phone width.

## Commands

```sh
npm test             # node --test tests/*.test.js (content, Library export, reader in jsdom)
npm run serve        # wrangler dev on http://localhost:5183 (applies app/_headers: CSP, CORS)
npm run portable     # write "The Diamond Sutra.html", one self-contained offline copy (git-ignored)
npm run library      # rebuild app/data/search/ for the Library (needs ../library with npm ci and npm run build)
npm run deploy       # npm test, then wrangler deploy (needs a Cloudflare login)
```

Run `npm test` before you say a change is done. Run `npm run portable` after
any change to the reader. Run `npm run library` after any change to
`app/data/sections.json`; `tests/library.test.js` fails until you do.

## Layout

- `app/` is the whole site. No bundler, no framework, no service worker.
  - `index.html`, `book.css`, `reader.js` (hash router: `#/`, `#/contents`, `#/p/N`, `#/p/N/note`,
    `#/p/N/question`, `#/all`, `#/practice[/id]`, `#/history[/N]`, `#/journal`, `#/draw[/how]`, `#/about`).
  - `store.js`: localStorage with a memory fallback; reflections and the draw history (`diamond:draws`).
  - `draw.js`: the salākā draw (1 to 32, chosen with `crypto` before the basket moves) and its basket.
  - `markup.js`: drawer links `[[shown text|id]]` in `en`, `note`, `question` and chapter bodies; `plainText()`
    gives the words a reader sees (the journal download, previews and the Library export use it).
  - `sheet.js`: the drawer sheet. The whole sheet is one history entry (`sheet: true`); Back closes it.
  - `map.js`: maps as SVG from `data/map.json` (built once by `scripts/build-map.py` from Natural Earth 1:50m:
    land, lakes, rivers, no borders). Place buttons sit over the drawing; close places share one button.
  - `time.js`: `yearText()` and centuries for the timeline.
  - `landscape.js` (the cover) and `plates.js` (the line illustrations) draw on canvas.
  - `data/sections.json`, `practice.json`, `history.json`: the content. `data/glossary.json`: the drawers
    (`id → { title, kind, zh?, sa?, pi?, dates?, place?, body ≤ 90 words, more? ≤ 250, sources }`), loaded on
    first use, never with the cover. Also on first use: `timeline.json` (sorted by `from`, BCE negative, four lanes),
    `routes.json` (stages between place drawers, each with a certainty and a source), `map.json`, and `art.json`
    with `app/art/*.jpg`. `loadData(name)` loads each once; a route's page waits for its files (`needs()`), then
    renders and restores its place once. History chapters carry `era: [from, to]` and `art: [id]`.
  - `data/search/`: the Library's search export, built by `scripts/build-library.mjs`. The Library
    (https://library.windupworkshop.com) fetches it cross-origin; `app/_headers` allows that origin.
- `sources/zh.json`: the Chinese witness. `tests/content.test.js` checks that the sections keep it exactly.
- `scripts/portable.mjs`: the offline copy. It joins every module into one script, so top-level names
  must be unique across modules; `tests/modules.test.js` checks that, and that each module imports what it uses.
  `tests/reader.test.js` runs the offline copy in jsdom.

## Rules

- **DOM.** Text goes in through `textContent` and `append()` only. No `innerHTML`.
- **CSP** (`app/_headers`): same origin only. No inline scripts or styles, no external fonts or CDNs.
- **Practices.** Each has a stable `id` (`#/practice/mirror`). The first six keep their old numbers
  (`#/practice/6`), so append new practices; `group: "short"` lists one under "Short practices".
- **Journal.** Reflections live in `localStorage` (`diamond:reflection:N`) in the reader's browser only.
  Draws live in `diamond:draws` (the last 1,000).
  Without storage, the reader keeps them in memory and says so.
- **Back.** Each visit keeps its scroll place and open `<details>` in memory, in `sessionStorage` (by visit token) and in `history.state`,
  so Back, a reload and a discarded tab return to the same place.
- **Drawers.** Markup changes no word: `tests/glossary.test.js` holds a hash of the plain text. Link a term in a
  section's English only where it first appears in the book or is central there (at most 6). Never mark up `zh`.
  Every drawer states only what its sources support, and hedges legends ("the Platform Sutra tells").
- **Art.** Public domain or CC0 only, from Commons file pages, The Met, Cleveland, the Art Institute of Chicago,
  or the British Library where it says public domain. For a 3D object the photo's own license counts. At most
  260 KB a file, with `width` and `height` set. `tests/art.test.js` holds these rules. The offline copy has no
  images: it shows the caption and the link.
- **Content.** The English, notes, questions, meditations and history chapters are new writing.
  Thích Nhất Hạnh's teaching inspired the meditations; do not copy his text or any modern translation.
  History chapters link to their sources.
- Light and dark themes follow the system setting.

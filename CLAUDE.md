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
    `#/p/N/question`, `#/all`, `#/practice[/N]`, `#/history[/N]`, `#/journal`, `#/about`).
  - `landscape.js` (the cover) and `plates.js` (the line illustrations) draw on canvas.
  - `data/sections.json`, `practice.json`, `history.json`: the content.
  - `data/search/`: the Library's search export, built by `scripts/build-library.mjs`. The Library
    (https://library.windupworkshop.com) fetches it cross-origin; `app/_headers` allows that origin.
- `sources/zh.json`: the Chinese witness. `tests/content.test.js` checks that the sections keep it exactly.
- `scripts/portable.mjs`: the offline copy. `tests/reader.test.js` runs it in jsdom.

## Rules

- **DOM.** Text goes in through `textContent` and `append()` only. No `innerHTML`.
- **CSP** (`app/_headers`): same origin only. No inline scripts or styles, no external fonts or CDNs.
- **Journal.** Reflections live in `localStorage` (`diamond:reflection:N`) in the reader's browser only.
  Without storage, the reader keeps them in memory and says so.
- **Back.** Each visit keeps its scroll place and open `<details>` in memory, in `sessionStorage` (by visit token) and in `history.state`,
  so Back, a reload and a discarded tab return to the same place.
- **Content.** The English, notes, questions, meditations and history chapters are new writing.
  Thích Nhất Hạnh's teaching inspired the meditations; do not copy his text or any modern translation.
  History chapters link to their sources.
- Light and dark themes follow the system setting.

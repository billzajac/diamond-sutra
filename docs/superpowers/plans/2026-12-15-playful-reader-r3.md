# Playful reader R3: time, maps and art — implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.
> Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Give the history chapters a sense of time and place: "Elsewhere at this time" lanes, a timeline page,
maps with routes and locator maps, public-domain art, and about 35 more drawers.

**Architecture:** Three new lazy data files (`timeline.json`, `map.json`, `routes.json`) and one art catalog
(`art.json` plus `app/art/*.jpg`), loaded on first use through one loader that the glossary already uses. A new
module `app/map.js` draws a map as SVG from projected path data; place dots are HTML buttons laid over it, so they
are real 44 px targets that open drawers. The offline copy embeds every data file and leaves out the images.

**Tech stack:** plain ES modules, `node --test` with jsdom, Python 3 (map build only), Brave for checks.

**Spec:** `docs/superpowers/specs/2026-12-15-playful-reader-design.md` §5 and §6. R1 and R2 plans in the same folder.

## Global constraints

- CSP `default-src 'self'`: every image, map and data file is same-origin. No tiles, no CDNs, no inline styles
  (positions over the map go in through `element.style.setProperty`, which CSP allows, or CSS custom properties).
- DOM text through `textContent`/`append()` only; SVG through `createElementNS`. No `innerHTML`.
- Top-level names unique across modules (`tests/modules.test.js`).
- The cover loads none of the new files. Each loads on first use.
- Art: public domain or CC0 only; each file ≤ 260 KB; `source` a Commons file page or a museum's own record.
- `map.json` ≤ 150 KB. No modern borders.
- Back, reload and a discarded tab return to the same place, including the timeline filter and the map view.
- Prose rules from CLAUDE.md; legends hedged; every timeline event and route stage has a source.

## Plan panel changes (2026-12-15)

The panel (Astra, Opus, Flash; Neon pending) agreed on four changes, all checked against the code:
- **A page waits for its data, then renders and restores once.** Each route names the files it needs
  (`history/N` → timeline, art; `timeline` → timeline, glossary; `map` → map, routes, glossary). `render()`
  starts the loads, returns, and renders when they settle (only if the hash has not changed). An optional file
  that fails is left out: the chapter shows without lanes or art. A page whose own data fails (`#/map`,
  `#/timeline`) shows "This page did not load" and a link to try again. So no block arrives after the restore,
  and the index of each `<details>` stays the same.
- **Route places come with the routes (Task 4):** Liangzhou, London and Huế get drawers in Task 4. A stage may
  have `from: null` and be text only: where the 868 scroll was printed is not known, and no line is drawn from
  Chengdu. Thích Nhất Hạnh's exile is a text-only stage too.
- **Art sources are the spec's list plus the Met:** Commons file pages, metmuseum.org (CC0), clevelandart.org,
  artic.edu, and bl.uk where the record says public domain. No britishmuseum.org (mostly CC BY-NC-SA), no si.edu.
  For a 3D object, the photo's own license must be CC0 or public domain.
- **Map dots group when they sit close:** places closer than 32 px on a 320 px map share one button ("Śrāvastī,
  Jeta’s Grove") that opens a small chooser. Buttons are at least 32 px. A text list of every place, as drawer
  buttons, follows the map; the SVG is `aria-hidden`.

Also: "Appears in" is rebuilt whenever a data file loads, and a drawer tap loads timeline and routes with the
glossary (their failure is tolerated). The timeline groups events by century, and inside each century by lane
(India, China, Asia, The wider world), so the reading order and the visual order match on every width; at
≥ 900 px the four lanes sit side by side. Filter buttons wrap and are 44 px high. The Asia window goes east to
145° E (Japan). The offline copy embeds every new file from Task 1 on; the sheet's art view shows no image offline.
`yearText(-5, 30) === '5 BCE–30 CE'`. Task 7 also adds drawer links in the margin notes (spec §6).

## Review focus

1. A reader returns (Back, reload) to a history chapter whose art and lanes load late: the place must hold.
   Images carry `width`/`height`, so they take their space before they load. Test: reader.test.js checks both
   attributes on every chapter image.
2. A tap on a map dot at 320 px: dots that sit close together must stay tappable and not overlap. Test: the map
   page test asserts each place button has a label and opens its drawer; Brave check at 320 px for overlap.
3. The offline copy without images: figures show their caption and source link, and no broken image.
   Test: reader.test.js runs the portable copy and finds no `img` in a chapter with art.
4. A route stage whose place is unknown (where the 868 scroll was printed): drawn dashed and said in words.
   Test: routes data test requires `certainty` on every stage; the map page lists each stage in text.
5. The timeline filter on a phone: Back after opening a drawer from the timeline returns to the same filter and
   scroll. Test: jsdom keeps `history.state.lane`.

---

### Task 1: One lazy loader

**Files:** Modify `app/reader.js`; test `tests/reader.test.js`.

**Interfaces:** Produces `loadData(name: 'glossary'|'timeline'|'map'|'routes'|'art') → Promise<object>`; it
resolves from `books[name]` when present, fetches `/data/<name>.json` once otherwise, and clears its cache on
failure so a later call retries. `loadGlossary()` becomes `loadData('glossary')`.

- [ ] Test: a page that needs no data file fetches none (cover); a failed fetch is retried on the next call.
- [ ] Implement; keep the R2 behavior (settleTerms, termWanted, the failure note).
- [ ] `npm test` passes; commit.

### Task 2: Timeline data, eras, "Elsewhere at this time"

**Files:** Create `app/data/timeline.json`; modify `app/data/history.json` (`era: [from, to]` on each chapter,
no body change: the plain-text hash test must still pass); modify `app/reader.js`, `app/book.css`;
create `tests/timeline.test.js`.

**Interfaces:** Data `[{ from, to?, approx?, region: 'india'|'china'|'asia'|'world', text, id?, chapter?,
sources: [{title, url}] }]`, sorted by `from`. Produces `yearText(from, to?, approx?) → string` ("c. 480–400 BCE",
"402", "1900–1908") and `elsewhere(chapter) → Node` (a closed `<details>` titled "Elsewhere at this time ·
<era>", with four labelled lanes: India, China, Asia, The wider world; an event with `id` shows a drawer button).

- [ ] Tests (data): every event has a known region, an https source and text ≤ 22 words; ids exist in the
      glossary; every chapter has an era, and each era holds at least one event in each lane.
- [ ] Tests (unit): `yearText(-480, -400, true) === 'c. 480–400 BCE'`, `yearText(402) === '402'`,
      `yearText(-5) === '5 BCE'`, `yearText(1900, 1908) === '1900–1908'`.
- [ ] Test (jsdom): `#/history/1` shows the details with four lanes once the timeline loads.
- [ ] Implement. The block sits after the chapter text and before Sources.
- [ ] `npm test`; commit.

### Task 3: Timeline page `#/timeline`

**Files:** Modify `app/reader.js`, `app/book.css`; test `tests/reader.test.js`.

**Interfaces:** Route `#/timeline`, linked from the History contents page ("Timeline  →") and from each
"Elsewhere" block. Filter buttons All / India / China / Asia / The wider world, with `aria-pressed`; the choice
lives in `history.state.lane` (through `keep()`), so Back and reload return to it. Events are grouped under
century headings. Events with `chapter` carry "Chapter N →"; events with `id` are drawer buttons. At ≥ 900 px
the groups show four lane columns (CSS grid; the region sets the column); below that, one list.

- [ ] Test (jsdom): filter "China" hides other regions; after a navigation away and Back, "China" is still
      pressed; a chapter link goes to the chapter.
- [ ] Implement; `npm test`; commit.

### Task 4: The map data and `app/map.js`

**Files:** Create `scripts/build-map.py` (adapted from `../tao-of-power/scripts/build-map.py`), `app/data/map.json`,
`app/map.js`, `app/data/routes.json`, `tests/map.test.js`; modify `scripts/portable.mjs` (module and data lists).

**Interfaces:**
- `map.json`: `{ source, views: { asia: { window: [W, E, S, N], lat0, scale, width, height, land, rivers: [{name, d}] },
  world: {…} } }`. Asia: about 60–125° E, 5–48° N (India to Japan, the Silk Road). World: about 15° W–125° E,
  0–60° N (adds London, Paris, the Dordogne). Rivers: Ganges, Yamuna, Indus, Tarim, Huang, Chang Jiang/Yangtze,
  Mekong, Thames, Seine, Garonne. Equirectangular at `lat0`, Douglas–Peucker simplified.
- `routes.json`: `[{ id, title, who?: <glossary id>, stages: [{ from: <place id>, to: <place id>, year?, certainty:
  'known'|'likely'|'unknown', text, source: {title, url} }] }]`. Place ids are glossary ids that have `place`.
  Routes: Kumārajīva (Kucha → Liangzhou → Chang’an); the 868 scroll (printed where is not known; the British
  Library names Chengdu as one possibility → Dunhuang/Cave 17, `unknown`); Stein (Dunhuang → London, 1907–1909);
  Thích Nhất Hạnh (Huế → exile from 1966 → Plum Village, 1982 → Huế, 2018).
- `app/map.js` exports `project(view, lon, lat) → [x, y]`, `viewFor(points) → 'asia'|'world'` (asia when every
  point is inside its window), and `drawMap(view, { places, routes, small }) → SVGSVGElement` (land, rivers, route
  lines with `data-certainty`, dashed for likely and unknown, place dots; labels only when not `small`).
  Top-level names unique (`mapProject`… style prefix not needed if no clash; the module test decides).

- [ ] Tests: `project` maps the window corners to `[0,0]` and `[width,height]`; `viewFor` picks asia for Kucha and
      Chang’an and world for London; `map.json` ≤ 150 KB with both views; every route stage names glossary places
      with `place`, a certainty and an https source.
- [ ] Run `python3 scripts/build-map.py <dir with Natural Earth 1:50m land, rivers, lakes>`; commit the output.
- [ ] Implement `map.js`; `npm test`; commit.

### Task 5: Map page `#/map` and locator maps

**Files:** Modify `app/reader.js`, `app/book.css`; test `tests/reader.test.js`.

**Interfaces:** Route `#/map`, linked from History contents and from place drawers ("On the map  →"). A view
switch Asia / World (`aria-pressed`, kept in `history.state.view`). The SVG fills the width; each place is an HTML
`button.term.dot` placed over it by percentage (`--x`, `--y` custom properties set with `style.setProperty`), with
the place name as its label and a 44 px hit area. Below the map: each route as a list of its stages in words
("Kucha → Liangzhou, 385, known"), with its source link. Place drawers get a small locator map (`drawMap(view,
{ places: [this], small: true })`, `aria-hidden`, after the forms line) once `map` has loaded; the text stays first.
`appearsIn(id)` adds routes ("Map · <route title>") and timeline events ("Timeline · <year>").

- [ ] Tests (jsdom): `#/map` shows one button per place, each opens its drawer; the view switch survives Back;
      a place drawer shows a locator `svg` after the map loads.
- [ ] Implement; `npm test`; commit.

### Task 6: Art

**Files:** Create `app/art/*.jpg`, `app/data/art.json`, `tests/art.test.js`; modify `app/data/history.json`
(`art: [id]` on chapters), `app/data/glossary.json` (`art: [id]` on entries), `app/reader.js`, `app/book.css`,
`scripts/portable.mjs` (`book.art`, and `book.offline = true` so figures show no image).

**Interfaces:** `art.json`: `{ <id>: { file, title, creator, date, collection, license, source, w, h, alt } }`.
Produces `figure(id) → HTMLElement`: a `<figure>` with a lazy `<img>` (`width`/`height` set, `alt`, `decoding=async`),
a caption (title, creator, date) and a button "About this image" that opens an Art view in the sheet (the image
larger, the alt text, collection, license, and the source link). Offline: no `<img>`; the caption and the source
link only. History chapters show their art after the plate; drawers show the first `art` id after the body.

- [ ] Tests (art.test.js): license matches public domain or CC0; source is Commons, metmuseum.org, clevelandart.org,
      artic.edu, si.edu, britishmuseum.org or bl.uk; the file exists, is ≤ 260 KB, and its JPEG size equals `w`×`h`;
      `alt` is present; every `art` id in history and glossary exists.
- [ ] Test (jsdom): a chapter with art shows an `img` with width and height; the portable copy shows none.
- [ ] Implement; `npm test`; commit.

### Task 7: More drawers (toward about 100) and links

**Files:** Modify `app/data/glossary.json`, `app/data/history.json` (markup only), `app/data/timeline.json`
(`id` links).

- [ ] Add about 35 entries: the route places (Liangzhou, Kashgar, Kashmir, Chengdu, London, Huế, Paris), people
      (Paul Pelliot, Shenhui, Faxian, Xuanzang, Nāgārjuna, Bodhidharma, Wang Jie, Liang Kai), texts (Lotus Sutra,
      Heart Sutra, Jātakas), ideas (nirvana, sangha, karma, buddha-nature), and art entries where a work earns
      its own drawer. Same rules as R2 (the brief in the R2 plan; tests in `tests/glossary.test.js`).
- [ ] Link them in chapters (first mention, ≤ 6 per section unchanged), from timeline events and from routes.
- [ ] `npm test` (hash unchanged, every id exists, every drawer reachable); commit.

### Task 8: Verify, fact-check, review, ship

- [ ] `npm test`, `npm run portable`, `npm run library` (vectors unchanged; only `index.json` may change).
- [ ] Brave at 320, 390, 1280 px, light and dark: `#/timeline`, `#/map` (dots at 320 px), a chapter with art and
      lanes, a place drawer with its locator map; axe; reduced motion; the offline file; the cover fetches no new file.
- [ ] Fact-check agent on the timeline, routes, new drawers and art credits.
- [ ] Code review: `code-reviewer`, `ui-ux-expert`, the panel. Fix and log.
- [ ] CLAUDE.md: the new files, the loader, the art rules, the map build.
- [ ] Merge (in a worktree from origin/main), push, `npm run deploy`, check production in Brave.

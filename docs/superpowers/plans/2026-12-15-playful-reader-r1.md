# Playful reader R1 (draw, draw history, short practices) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Release R1 of the playful reader: a salākā ticket draw with an animated basket, a journal history of draws, three short practices with step-by-step breathing, and stable practice ids.

**Architecture:** Two new ES modules beside `app/reader.js`: `app/draw.js` (pure draw logic plus the basket SVG view) and `app/store.js` (the storage helpers and the draw history, moved out of `reader.js`). `reader.js` keeps routing and pages. `scripts/portable.mjs` concatenates every module into one script, so every top-level name is unique across modules, and its `export` stripping covers `export const` too.

**Tech Stack:** Plain ES modules, SVG via `createElementNS`, Web Crypto, Web Animations API (`element.animate`, guarded), node:test + jsdom.

**Spec:** `docs/superpowers/specs/2026-12-15-playful-reader-design.md` (sections 1–3, Releases, Constraints).

## Global Constraints

- No `innerHTML`; text through `textContent`/`append`. CSP `default-src 'self'`: no inline styles or scripts (`element.animate` and CSSOM are allowed).
- 44 px touch targets; light and dark from CSS custom properties; `prefers-reduced-motion: reduce` shows the result at once.
- `#/practice/1`–`6` keep their meaning; existing `diamond:reflection:N` keys keep working.
- Each section has exactly 1/32 odds; the section is chosen before the animation.
- Formatting: prettier 3 with `--no-semi --single-quote --print-width 100`.
- After any `app/` change: `npm run portable`; `npm test` must pass.
- Remembrances text: exactly the seven lines in spec §3 (fresh wording), with the credit note.

## Review Focus

1. **Draw, then Back:** the reader draws, opens the section, presses Back: they see the result again (the drawn ticket), not a new draw. Test in Task 3.
2. **Two quick taps on "Draw":** one draw is recorded, not two. Test in Task 3.
3. **Blocked storage:** drawing still works and the draw shows in the Journal for this visit, with the warning. Test in Task 2.
4. **Old practice links:** `#/practice/6` still opens "Cleaning the mirror"; history 8's link opens it too. Test in Task 4.
5. **Offline file:** the portable copy draws and shows practices with `fetch` absent. Test in Task 5.

---

### Task 1: Storage module and the draw history

**Files:**
- Create: `app/store.js`
- Modify: `app/reader.js` (remove `fallback`, `blocked`, `read`, `save`, `key`, `warning`; import them)
- Modify: `scripts/portable.mjs` (module list `['store', 'landscape', 'plates', 'draw', 'reader']`; strip `^export (function|const|let) ` to the bare declaration)
- Test: `tests/store.test.js`

**Interfaces:**
- Produces (all `export function` unless noted):
  - `storeRead(k: string): string`, `storeSave(k: string, v: string): boolean`, `storageBlocked(): boolean` (the existing behavior of `read`, `save`, `blocked`, renamed so the names are unique in the portable scope).
  - `reflectionKey(n: number): string` → `'diamond:reflection:' + n`.
  - `export const STORAGE_WARNING` (the existing warning text).
  - `readDraws(): Array<{ n: number, at: string }>` (oldest first; `[]` on bad JSON).
  - `addDraw(n: number, at = new Date().toISOString()): void` (appends, keeps the last 1,000, key `diamond:draws`).
  - `clearDraws(): void`.

- [ ] **Step 1: Write the failing tests** in `tests/store.test.js`, loading `app/store.js` in a jsdom window (or with a `globalThis.localStorage` stub): `addDraw(5, '2026-12-15T10:00:00Z')` then `readDraws()` deep-equals `[{ n: 5, at: '2026-12-15T10:00:00Z' }]`; 1,005 `addDraw` calls leave 1,000 with the first 5 dropped; `clearDraws()` gives `[]`; a stored value `'not json'` gives `[]`; with a `localStorage` whose `setItem` throws, `addDraw(7)` then `readDraws()` still returns the draw and `storageBlocked()` is true.
- [ ] **Step 2: Run** `node --test tests/store.test.js`. Expected: FAIL (module missing).
- [ ] **Step 3: Implement `app/store.js`** by moving the storage code out of `reader.js`; draws are JSON in one key through `storeRead`/`storeSave`, so blocked storage falls back to memory as reflections do. Update `reader.js` to import and use the new names. Update `portable.mjs` as listed (keep `draw` in the list; Task 3 creates the file — until then make the list skip missing files with `existsSync`).
- [ ] **Step 4: Run** `npm test`. Expected: all pass (the reader tests prove the move changed nothing).
- [ ] **Step 5: Commit** `Storage helpers in store.js; draw history (diamond:draws, last 1,000)`.

### Task 2: Journal page shows draws; download includes them

**Files:**
- Modify: `app/reader.js` (`journal()`, the storage listener)
- Test: `tests/reader.test.js`

**Interfaces:**
- Consumes: `readDraws`, `clearDraws`, `storageBlocked`, `STORAGE_WARNING` from Task 1.

- [ ] **Step 1: Write the failing test** `journal lists draws, clears them, and downloads them`: with `diamond:draws` = `[{n:3,at:'2026-12-14T09:00:00Z'},{n:10,at:'2026-12-15T09:00:00Z'}]` and no reflections, `#/journal` shows a heading "My draws" and two `.draw-entry` rows, newest first: the first row's link `href` ends `#/p/10` and its text contains "10" and "Let the heart arise"; the "Download journal" button exists (draws only); clicking "Clear draw history" with `window.confirm` stubbed to `true` leaves no `.draw-entry`; with `confirm` stubbed `false`, nothing is cleared. A `storage` event with key `diamond:draws` re-renders an open Journal page. Under blocked storage, a draw added in memory shows with the warning text.
- [ ] **Step 2: Run** `npm test`. Expected: FAIL.
- [ ] **Step 3: Implement** in `journal()`: a "My draws" section after the reflections (date as `toLocaleDateString(undefined, { dateStyle: 'medium' })`, then `NN · Title →` link to `#/p/N`), the clear button with `confirm('Clear the draw history? Your reflections stay.')`, and the download text gaining a "My draws" block (`YYYY-MM-DD  NN. Title` lines). The storage listener also accepts `diamond:draws` (render on `#/journal` and `#/` and `#/draw`).
- [ ] **Step 4: Run** `npm test`. Expected: PASS.
- [ ] **Step 5: Commit** `Journal: my draws (newest first, clear, in the download)`.

### Task 3: The draw (`#/draw`, `#/draw/how`) and the cover

**Files:**
- Create: `app/draw.js`
- Modify: `app/reader.js` (routes `draw`, `draw/how`; `home()`), `app/book.css`, `app/index.html` (no change to nav)
- Test: `tests/draw.test.js`, `tests/reader.test.js`

**Interfaces:**
- Produces:
  - `drawTicket(fill = (a) => crypto.getRandomValues(a)): number` → 1..32. Rejection sampling as tao's `randInt` (`limit = 2**32 - (2**32 % 32)`, which equals `2**32`, so no value is rejected); returns `1 + (x % 32)`.
  - `basket(onDraw: () => number): SVGElement-containing <figure>` — the view: 32 tickets in a woven basket; `onDraw` is called once per tap of its "Draw a ticket" button and returns the section; the view animates that ticket rising and turning (~3 s total; `matchMedia('(prefers-reduced-motion: reduce)')` → no animation), then calls the `done(n)` callback it was given. Signature: `basket({ onDraw, done }): HTMLElement`.
- Consumes: `addDraw`, `readDraws` (Task 1).

- [ ] **Step 1: Write the failing tests.** `tests/draw.test.js`: a `fill` that writes `k` for k = 0..31 gives `k + 1`; `fill` writing `2**32 - 1` gives 32; `fill` writing 32 gives 1; 3,200 draws with a counting `fill` that writes `i` each call give each section exactly 100. `tests/reader.test.js` → test `draw from the cover, record it, and come back to the result`: the cover has links "Begin reading" (`#/p/1`) and "Draw a section" (`#/draw`); at `#/draw`, with `crypto.getRandomValues` stubbed to write 9, clicking the button twice quickly records exactly one draw `{ n: 10 }`, then the page shows "Section 10", the title "Let the heart arise", the section's first line, and a link `Read section 10 →` to `#/p/10`; the cover then lists "Recent draws" with `10 · Let the heart arise`; going to `#/p/10` and Back shows the same result (no new draw recorded; `history.state.drawn === 10`). `#/draw/how` has an `h1` "How the draw works" and the honesty note.
- [ ] **Step 2: Run** `npm test`. Expected: FAIL.
- [ ] **Step 3: Implement `app/draw.js`.** SVG `viewBox="-180 -110 360 220"`: an elliptical woven basket (two ellipses plus cross-hatched weave paths) seen from above; 32 tickets as thin rounded rects (`width 7, height 120`) fanned inside with fixed pseudo-random angles from a seeded generator (seed 32; same picture every time); each ticket has a small number mark. On draw: the drawn ticket's group animates up (`translateY(-90px) rotate(0)`) and the others drop to `opacity: .25`; then the ticket's number shows large in the theme's gold. Colors from CSS custom properties (`--paper`, `--ink`, `--gold`, new `--bamboo: #c9a463` light / `#b08a4a` dark). Fallback when `element.animate` is absent or reduced motion: apply the final state at once.
- [ ] **Step 4: Implement routes in `reader.js`.** `#/draw`: page with `h1` "Draw a section", one line ("Like the meal tickets monks once drew from a basket. Each of the 32 sections has the same chance."), the basket, a link "How the draw works" (`#/draw/how`). On draw: `addDraw(n)`, `history.replaceState({ ...history.state, drawn: n }, '')` via the existing `keep()`; if `history.state.drawn` is set on render, show the result at once (Back case). A second tap while animating is ignored. `#/draw/how`: `h1` "How the draw works" and this text (exact):
  "In the monasteries of early India, a lay supporter sometimes offered a meal to a few monks rather than to all of them. Tradition says the monks then took tickets by lot: slips of heartwood, bamboo or palm leaf, marked, mixed in a basket or a fold of a robe. (Buddhaghosa's commentary on the Vinaya describes this.)\n\nThe draw here borrows that picture. Nothing says the Buddha or the monks chose teachings this way. The thirty-two sections are later reading aids.\n\nThere's a gentle irony I like. In Section 1 the Buddha goes for food from house to house in order, 次第, the opposite of a lottery. A meal by ticket and a meal in order: two ways of not choosing who feeds you.\n\nYour browser picks the section with its secure random numbers, before the basket moves. Each section has exactly one chance in thirty-two. The tickets go back after every draw."
  plus source links: "Vinaya Texts, Cullavagga (salākā)" → `https://www.wisdomlib.org/buddhism/book/vinaya-3-the-cullavagga/d/doc370293.html`, "Samantapāsādikā on meal tickets" → `https://epitaka.org/en/book/Sp-iv/sal%C4%81kabhattakath%C4%81-450`.
  `home()`: the cover's action row holds "Begin reading →" (or "Continue · NN →") and "Draw a section" (secondary style); under the list title, "Recent draws": the last 3 draws, newest first, as links. CSS: the action row wraps (`flex-wrap: wrap; gap: 12px`), each button ≥ 44 px.
- [ ] **Step 5: Run** `npm test`. Expected: PASS.
- [ ] **Step 6: Commit** `The draw: salākā tickets in a basket, 1/32 each, result kept for Back; cover and recent draws`.

### Task 4: Stable practice ids and the short practices (a third, "Looking into my phone", was added during R1)

**Files:**
- Modify: `app/data/practice.json`, `app/plates.js`, `app/reader.js`, `app/book.css`, `tests/content.test.js`
- Test: `tests/reader.test.js`, `tests/content.test.js`

**Interfaces:**
- Practice entry: `{ id, title, n, plate, group?, body?, steps?: string[], note?: string, sources?: [{ title, url }] }`. Ids for the existing six, in order: `before`, `spiritual`, `after`, `ends`, `here`, `mirror` (plates: `tree`, `light`, `sun`, `bowl`, `sound`, `mirror`). New, appended: `one-minute` (`n: 3`, `plate: 'tree'`, `group: 'short'`), `remembrances` (`n: 32`, `plate: 'sun'`, `group: 'short'`).
- `plate(type, n, name?)`: `name` wins when given.
- `practiceAt(ref: string): number` in `reader.js` → 1-based index for a number or an id; `practiceHref(p)` → `'practice/' + p.id`.

- [ ] **Step 1: Write the failing tests.** content: every practice has a unique `id`, a `plate` in the drawings, `body` or a non-empty `steps`; `remembrances.steps` has 7 items and its first is "Breathing in, I see that I am growing old. Breathing out, I can't step outside growing old."; `one-minute.steps` deep-equals the five lines of spec §3. reader: `#/practice/6` and `#/practice/mirror` both show "Cleaning the mirror"; history 8's link `href` ends `#/practice/mirror`; section 3 lists two practice links ("Everyone here with me", "Touching the earth, one minute"); every section ends with a link "Touch the earth · one minute" to `#/practice/one-minute`; at `#/practice/remembrances` one step shows, "Next breath" shows the next (7 steps, then the button is gone), "Show all" shows all 7; the credit note and the AN 5.57 link (`https://www.dhammatalks.org/suttas/AN/AN5_57.html`) are present; the Practice contents page lists the two short practices first under "Short practices".
- [ ] **Step 2: Run** `npm test`. Expected: FAIL.
- [ ] **Step 3: Write the data.** Add ids and plates to the six; append the two entries. `one-minute`: title "Touching the earth, one minute"; steps exactly spec §3; a one-line `body`: "One minute, anywhere. Lower down only as far as is comfortable." `remembrances`: title "The Five Remembrances, and two more"; steps exactly spec §3 lines 1–7; `note` exactly: "The Buddha taught the first five as things to reflect on often (AN 5.57). The fourth is about being parted from all that is dear. The breathing shape and the last two lines follow Thích Nhất Hạnh's No Death, No Fear (pp. 149–150), in new words."; `sources`: AN 5.57 (dhammatalks URL above), "Plum Village · Daily contemplations" → `https://plumvillage.org/daily-contemplations-on-impermanence-interbeing`.
- [ ] **Step 4: Implement.** `page('practice', …)` resolves the id or number; `list()` for practice uses ids, and the contents page groups `group: 'short'` first under the heading "Short practices", then "Six bows"; `reading()` uses `filter` and lists every linked practice; the end-of-section link; the steps view (`<ol class="steps-practice">`, one visible `<li>` at a time, `aria-live="polite"` on the list, buttons "Next breath" and "Show all"); `note` and `sources` after the steps. History 8 link → `practice/mirror`.
- [ ] **Step 5: Run** `npm test`. Expected: PASS.
- [ ] **Step 6: Commit** `Practices: stable ids, the one-minute Touching the Earth and the Five Remembrances with two more`.

### Task 5: Offline copy, Brave check, docs

**Files:**
- Modify: `scripts/portable.mjs` (already lists the modules), `tests/reader.test.js`, `CLAUDE.md`
- Test: `tests/reader.test.js`

- [ ] **Step 1: Write the failing test** `the offline copy draws and steps through a practice without fetch`: open `portable()` in jsdom with `window.fetch` deleted in `beforeParse`; `#/draw` draws (stubbed crypto), `#/practice/remembrances` steps; no error is logged (`virtualConsole` collects `jsdomError`).
- [ ] **Step 2: Run** `npm test`. Expected: FAIL until the module list and export stripping are complete; fix until PASS.
- [ ] **Step 3:** `npm run portable`. Start `npx wrangler dev --port 5183` in the background; run the Brave script (`/private/tmp/claude-501/s/276436822329/scratchpad/brave.mjs`) with routes `draw`, `draw/how`, `practice/one-minute`, `practice/remembrances` added: no console errors, no overflow at 320/390/1280, axe clean in light and dark; screenshot the draw mid-animation and the result.
- [ ] **Step 4:** Update `CLAUDE.md` (layout: `store.js`, `draw.js`; routes; the unique-names rule for the portable scope; practice ids).
- [ ] **Step 5: Commit** `Offline copy carries the draw and practices; docs`.

---

## Later plans (outline only; each gets its own plan before work starts)

- **R2:** `app/markup.js` (parser: nodes + plain text), question out of `<label>`, sheet (one history entry, in-memory stack, `popstate`), `load(name)` data loader, `glossary.json` (~35 entries), "Words in this section" chips, `build-library.mjs` on plain text, fact-check agent pass, Brave and reviews.
- **R3:** `timeline.json`, "Elsewhere at this time", `#/timeline`; `scripts/build-map.py` and `map.json`, `#/map`, locator maps; `art.json`, `app/art/`, `scripts/check-art.mjs`; glossary toward ~100; fact-check pass; reviews.

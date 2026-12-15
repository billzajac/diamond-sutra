# The Diamond Sutra reader, a more playful version: design

Date: 2026-12-15. Status: approved by Billy (approach A; 1a fresh wording for the remembrances; 2a fact-check agent before shipping).
Revision 2 after the builder check and the design panel (Astra, Opus, Neon for Kimi, Flash).

## Intent

Billy wants the book to feel more alive and fun, and to stay a book. A reader on a phone (Brave) should be able to
draw a section by chance, tap into the people, places, words and stories behind the text, see what else was
happening in the world, look at maps and art, and do two very short practices. The journal remembers what the
reader drew.

## Goals

1. **A chance draw** at the start, by a method people in the Buddha's India might have used, with an animated
   visualizer as good as tao's stick draw. The cover offers it **beside** "Begin reading" (Billy chose (b): the
   book keeps reading in order as its main path).
2. **A journal history of draws.**
3. **Three short practices:** the Five Remembrances (Billy's seven lines), a one-minute Touching the Earth, and
   "Looking into my phone" (interbeing, after Thích Nhất Hạnh's cloud in a sheet of paper; added by Billy during R1).
4. **Drawers:** tap a marked word to open a short note about a person, place, idea, word, Chinese character, god,
   story, text or work of art. Drawers link to other drawers, sections and history chapters.
5. **Time and place:** "Elsewhere at this time" timelines on the history chapters and a timeline page; beautiful
   maps; linked public-domain art.
6. More links to interesting things all through the book.

## Releases (decided after the panel)

- **R1:** the draw, the journal history of draws, the three short practices, stable practice ids.
- **R2:** the drawer sheet, the markup and its shared parser, about 35 glossary entries, Chinese term chips.
- **R3:** timeline, maps, art; the glossary grows toward about 100 entries.

Each release ships on its own after tests, Brave checks, reviews and (R2, R3) a fact-check pass by a fresh agent
that checks each claim against its listed source.

## Non-goals (this version)

- Several dated reflections per section (one reflection per section stays).
- A dedication prompt ("Who would you like to offer this reading to?", Astra's idea): a good later idea.
- Adding drawer entries to the Library's search.
- Audio, sync, accounts.

## Anti-goals (a failure even if it works)

- Noise: streaks, badges, sounds, pop-ups, forced draws, predictions or fortune-telling language.
- Text so full of underlines that reading in order gets harder.
- Invented scholarship: every drawer states facts that its listed sources support; uncertain things are hedged
  ("tradition says", "as reported").
- Copied wording from Thích Nhất Hạnh or any modern translator. The two practices use Billy's own words.
- A slower first page: drawers, maps, timelines and art load on first use, not with the cover.

## Constraints

- Plain ES modules, no framework, no bundler. No `innerHTML`; text goes in through `textContent`/`append`.
- CSP `default-src 'self'`: every image, map and data file is same-origin. No map tiles, no CDNs.
- Light and dark themes from CSS custom properties; 44 px touch targets; reduced motion respected.
- **One data loader:** `load(name)` reads `globalThis.diamondBook[name]` first and fetches `/data/<name>.json`
  only when it is missing; `portable.mjs` inlines every data file and module (its file lists grow with each
  release), and a jsdom test runs the portable file with `fetch` disabled.
- The portable offline file (`npm run portable`) keeps working. It includes all text, drawers, timelines and maps,
  and leaves out the art images (it shows the caption and the link).
- The Library search export (`scripts/build-library.mjs`) must index the visible text: strip the drawer markup.
  Its tests compare the export with the sections, so they change with it.
- Journal storage stays backward compatible: existing `diamond:reflection:N` keys keep working.
- Art: public domain or CC0 only, from Wikimedia Commons, the Cleveland Museum of Art, the Art Institute of
  Chicago, or the British Library; at most 260 KB a file; each with its credit, license and source link
  (tao's `check-art.mjs` rule).

## Approaches considered

- **A. Grow the current reader, borrowing tao's proven parts (chosen).** Drawer markup in the data, one glossary
  file, a bottom sheet modeled on tao's `sheet.js`, an SVG draw view, maps built once from Natural Earth like
  tao's About map, vendored art with a check script. Keeps the existing reader and its tests.
- B. Link to the Library's atlas for maps and timelines. Less work, but it takes the reader away from the book
  Billy wants to be more fun. Used only as an extra link.
- C. Rebuild on tao's whole app. Brings sync, audio and a search model the book does not need, and puts the
  finished reader at risk.

## The design (decided)

### 1. The draw (`#/draw`)

- **Method: salākā meal tickets.** The Vinaya describes meals offered to the Sangha by ticket (salākabhatta) and
  voting by tickets. Buddhaghosa's commentary (Samantapāsādikā, salākabhattakathā) says the tickets were of
  heartwood, bamboo or palm leaf, marked, mixed, and taken from a basket or a fold of the robe. Dice were known
  in early India, and the Buddha warned against gambling, so the book does not use them.
- **Honesty note** ("How does the draw work?", a short page `#/draw/how` in R1, a drawer from R2): the tickets are
  an adaptation. Nothing says the Buddha or monks chose teachings this way; the 32 divisions are later reading
  aids. A ticket gave out a meal by chance; Section 1's alms round went house to house "in order" (次第), the
  opposite of chance, and the note says so.
- **Odds:** the section is chosen **before** the animation, with Web Crypto: an unbiased integer in 0..31 (tao's
  `randInt` with rejection; 2³² is a multiple of 32, so no value is rejected) plus 1. Each section has exactly
  1/32. Tickets go back after each draw; repeats are welcome. The animation only shows the result.
- **What the reader sees:** a shallow woven basket from slightly above with 32 thin bamboo tickets, each with a
  small ink mark; the drawn ticket shows its number. Tap "Draw": the tickets shift, one rises and turns, its number shows, the others fade, and the
  section title and its first line appear with "Read section N →". About 3 seconds. With reduced motion: the
  ticket appears at once. A finger can stir the tickets for fun; that never changes the result.
- The cover shows "Begin reading →" and "Draw a section" side by side (stacked when narrow) (plus "Continue · NN" when there is a place
  to resume).

### 2. The journal history of draws

- Each draw is saved: `{ n, at }` (section, ISO time) in `localStorage` key `diamond:draws` (JSON array, newest
  last, at most 1,000; oldest dropped). Blocked storage: kept in memory, with the existing warning.
- The Journal page gains **"My draws"**: date, section number and title, a link to the section; newest first.
  A "Clear draw history" button asks for confirmation and clears only draws.
- The journal download includes the draws after the reflections, and works with draws only.
- Another tab's draw updates an open Journal page (the storage listener also watches `diamond:draws`).
- The cover shows the last 3 draws under the buttons (as tao's "Recent draws").

### 3. Short practices

Both are new entries **appended** to `app/data/practice.json`, so `#/practice/1`–`6` keep their meaning. Every
practice gets a stable `id`; new routes are `#/practice/<id>` and the old number routes keep working. Fields: an
entry has `body` (prose) or `steps` (an array of lines), or both; `group: "short"` puts it first on the Practice
page under "Short practices"; `plate` names its drawing. A section lists every practice linked to it (`filter`,
not `findIndex`). Steps show one per tap ("Next breath"), with "Show all". Each section page ends with a quiet
link "Touch the earth · one minute →".

- **Touching the Earth, one minute** (Billy's words), linked to Section 3 ("Every last one of us"):
  1. Breathe in. Breathe out.
  2. Lower yourself down and touch the earth, or rest a hand on the ground or your knee.
  3. Find something big of the earth to look at: a hill, a cloud, a body of water, or even a tree.
  4. Touching the earth, I am all who came before me, both blood and spirit.
  5. Touching the earth, I am all who come after me.
- **The Five Remembrances, and two more** (AN 5.57), linked to Section 32. Billy chose (1a): a fresh version in
  the book's voice, keeping his "Breathing in / Breathing out" shape and his meaning, not the published wording:
  1. Breathing in, I see that I am growing old. Breathing out, I can't step outside growing old.
  2. Breathing in, I see that I will fall ill. Breathing out, I can't step outside illness.
  3. Breathing in, I see that I will die. Breathing out, I can't step outside dying.
  4. Breathing in, I see that one day I will part from everyone and everything I love. Breathing out, I can't
     step outside that parting.
  5. Breathing in, I see that what I do with my body, my words and my mind is all I truly own. Breathing out, I
     can't step outside what my actions bring.
  6. Breathing in, I see what mindfulness is worth. Breathing out, I find peace and joy here, in this moment.
  7. Breathing in, I promise to ease the suffering of someone I love, every day. Breathing out, I promise to bring
     them joy, every day.
  A note says: the Buddha taught the first five as things to reflect on often (AN 5.57, linked; the fourth is
  separation from all that is dear); the breathing shape and lines 6–7 follow Thích Nhất Hạnh's *No Death, No
  Fear* (pp. 149–150), in new words.

- **Looking into my phone** (added during R1), linked to Section 30: the cloud-in-the-paper way of looking,
  done with the phone in the reader's hand: lithium (hard rock, and brine dried in the sun), cobalt (much of it from
  the Congo, some dug by hand), the meal that fed those hands, the glass that was once sand. Sources: a Plum Village
  talk, Lion's Roar, and USGS 2026 summaries.

### 4. Drawers

- **Markup:** `[[shown text|id]]` inside `en`, `note`, `question` (sections), `body` (history, practice) and
  glossary bodies. A drawer link is a button styled with a faint dotted underline. **One shared parser**
  (`app/markup.js`) gives both DOM nodes and plain text; the plain text feeds the journal download, draw previews,
  snippets, and `build-library.mjs` (excerpts, snippets, both embeddings), so search indexes exactly what the
  reader sees. The question moves out of the textarea's `<label>`: the textarea gets `aria-labelledby`, so links
  in a question are valid HTML.
- **Chinese terms:** no buttons inside the Chinese text (it stays exactly the witness). Under the Chinese block,
  a row "Words in this section" shows 44 px chips for the glossary terms of kind `character` or `word` whose
  `zh` occurs in that section; multi-character terms (次第, 夢幻泡影) match first.
- **Data:** `app/data/glossary.json`, an object `id → entry`:
  `{ title, kind, zh?, sa?, pi?, dates?, place?: { lat, lon }, body, more?, sources: [{ title, url }], art?: [id] }`.
  `kind` is one of: person, place, idea, word, character, deity, story, text, art, event. `body` ≤ 90 words and
  may hold `[[…|id]]` links; `more` ≤ 250 words, behind "More".
- **History contract:** an open sheet is **one** history entry: `pushState({ ...history.state, sheet: true })`
  with the same hash, so the page's visit token, scroll place and open details stay with it. Moving from drawer
  to drawer happens inside the sheet (an in-memory stack with its own "←" button); the browser's Back closes the
  whole sheet (`popstate` handler). A link in a drawer that leaves the page (a section, a chapter) closes the
  sheet with `history.back()` first and then navigates, so no stale sheet entry stays behind. A reload with
  `sheet: true` in `history.state` opens no sheet and replaces the state without it. Place-keeping ignores sheet
  scrolling, and the sheet's own `details` sit outside `main`.
- **The sheet:** a bottom sheet with a drag handle, title, kind label, script forms (Chinese, Sanskrit, Pāli),
  dates, body, an art thumbnail (R3), a small locator map for places (R3), sources, and "Appears in" (sections,
  chapters, practices, timeline events and map routes that link it; computed from a small backlink index built
  with the glossary). Modeled on tao's `sheet.js` (pull down to close, focus return).
- **Density:** at most about 6 drawer links in a section's English, and only the first time a term appears in
  that section. Notes and history chapters may have more.
- **Content:** about 35 entries in R2 (the people, places and ideas the history chapters and the most-read
  sections name), growing toward about 100 in R3. Kumārajīva's Chinese has 阿修羅 but not 帝釋, 梵天 or 乾闥婆:
  entries for Indra, Brahmā and gandharvas say they come from the Sanskrit or the history chapters. Story
  entries name their tradition (Huineng's firewood and verses: the Platform Sutra tradition; Kṣāntivādin:
  Jātaka 313 names the king Kalābu; Dīpaṃkara: name the version, for example the ascetic Megha in Gandhāran
  reliefs). Candidates: People: Subhūti, Śākyamuni, Kumārajīva, Huineng, Shenxiu, Hongren,
  Wang Jie, Wang Yuanlu, Aurel Stein, Paul Pelliot, Xuanzang, Anāthapiṇḍada, Prince Jeta, Thích Nhất Hạnh,
  Kṣāntivādin, Dīpaṃkara, and others the history chapters name. Places: Śrāvastī, Jeta's Grove, Kucha,
  Chang'an, Dunhuang and Cave 17, Huangmei, Caoxi, Plum Village. Ideas: emptiness, merit, the four marks (self,
  person, being, life), bodhisattva, Tathāgata, prajñā, pāramitā, suchness, the four fruits, kalpa, the seven
  treasures, the sands of the Ganges, the raft, interbeing, continuation. Gods and beings: Indra (Śakra),
  Brahmā, devas, asuras, gandharvas. Stories: Kṣāntivādin and King Kali, Dīpaṃkara and the young ascetic,
  Huineng hearing the sutra while selling firewood, the mirror verses. Characters: about 25 (金, 剛, 般, 若,
  住, 相, 心, 法, 如, 夢, 幻, 泡, 影, 露, 電, 筏, 次第 and others the notes discuss). Each entry has at least one
  source link. Writing follows the book's voice (short sentences, "I" allowed in notes), and the hedging rule.

### 5. Time, maps and art

- **Timeline data:** `app/data/timeline.json`: `[{ from, to?, approx?, region: india|china|asia|world, text, id?,
  sources: [{ title, url }] }]` (BCE as negative years). About 60 events, each with a source.
- **"Elsewhere at this time":** each history chapter gets `era: [from, to]`; the chapter shows a compact block
  of four lanes (India, China, the rest of Asia, the wider world) with the events in that range. Astra's starting
  rows: the Buddha's time (Kosala, late Zhou, Achaemenid Persia, classical Greece); c. 402 (Gupta, Later Qin,
  Kucha, late Rome); 868 (Pāla, Tang, Heian Japan, Abbasid Iraq with its capital at Samarra); 1900–1908 (British
  Raj, late Qing, Meiji Japan, early cinema; Pelliot came in 1908).
- **Timeline page `#/timeline`:** on a phone, one vertical list by date with region filter chips (no sideways
  scrolling, which fights Brave's edge-swipe Back); on a wide screen, four lanes. History chapters are pinned on
  it; an event with an id opens its drawer. Linked from the History page, not the header.
- **Maps:** `app/data/map.json`, built once by a script from Natural Earth 1:50m land, rivers and lakes (public
  domain), like tao's `scripts/build-map.py`. Two views: Asia (India to Japan, the Silk Road) and World (for
  London, Paris and Plum Village). Drawn as SVG in the theme's colors, with relief-free coastlines, rivers and
  no modern borders. A map page `#/map` (linked from History) shows places as dots (tap for the drawer) and
  routes as lines, each segment with a source and a certainty: Kumārajīva (Kucha → Liangzhou → Chang'an); the
  868 scroll (where it was printed is not known; the British Library names Chengdu as one possibility) and its
  way to Cave 17 (dashed); Stein's way to London; Thích Nhất Hạnh (Huế; exile from 1966; Plum Village, 1982;
  dashed stages). Place drawers show a small locator map.
- **Art:** `app/art/` plus `app/data/art.json` (`id, title, creator, date, collection, license, source url,
  file, w, h, alt`). About 12–20 works to start, for example the 868 frontispiece (British Library), Mogao cave
  paintings, Gandhāran Buddhas, Kizil murals, Song and Yuan paintings of Huineng, a Jātaka relief. History
  chapters and drawers show them; a tap shows a larger view with the credit and the link. A check script holds
  the license, size and credit rules.

### 6. More links

Notes and history chapters get drawer links and source links where they help: museum records, the Sanskrit at
GRETIL, the Chinese at Wikisource, CBETA, SuttaCentral for the Pāli parallels, Plum Village pages.

## Testing (decided)

- Unit tests: the draw's odds (a mocked random source gives each of 32 results; the mapping is exact), the markup
  parser (nested text, ids, no HTML), glossary integrity (every linked id exists; every entry has a source;
  lengths), timeline and map data shape, art rules, journal draws (save, cap, clear, download, blocked storage).
- jsdom flows in `tests/reader.test.js`: draw → section; drawer open → next drawer → Back → close, scroll kept;
  practice steps; journal history.
- Brave at 320, 390 and 1280 px, light and dark, axe, reduced motion, the portable file offline.

## Left to the builder

- The drawing of the bowl and tickets and the exact animation, within the description above.
- Which words get drawer links (within the density rule) and the exact entry list (about 100).
- Map projection, simplification level and label placement; the file size budget (target ≤ 150 KB for
  `map.json`).
- The timeline events, within the four lanes and the eras.
- Which artworks, within the license rules.
- How the sheet code is shared with tao (copy and adapt; no shared package).
- The order of work. Suggested: draw and journal history, practices, drawers and glossary, timeline, maps, art.

# Journal saving and passkey sync Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task (most tasks share `app/store.js` and `app/reader.js`, so they run inline in order). Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A journal of many entries per section, with drafts, Export and Import, and optional passkey sync, built on byte copies of the Book of Changes core, with a lossless upgrade of the old `diamond:reflection:N` and `diamond:draws` keys.

**Architecture:** The core (`app/js/core/*`, `worker/*`, `tests/core/*`) is copied byte for byte from book-of-changes at commit `12d92b71ab633513c23b11b463220348cc364e1b` and checked by a test. Diamond's own code wires it: `app/identity.js` (journal store), `app/upgrade.js` (old keys into the journal), `app/store.js` (storage object, state, syncer, saver, Sync UI), `app/journal-view.js` (the section box and the Journal page), and `worker/pack.js` (the Wrangler entry). The offline copy links real module scopes.

**Tech Stack:** Plain ES modules, no bundler; Cloudflare Worker + static assets + D1; `@simplewebauthn/server` 14.1.0; `node --test` with jsdom 31 and `node:sqlite` (Node 22.12+).

**Spec:** `docs/superpowers/specs/2026-12-15-passkey-sync-design.md` (read it first; this plan only adds the builder's decisions).

## Global Constraints

- No bundler, no framework, no service worker. No `innerHTML`. CSP same origin (`/api/*` is same origin).
- Do not edit a file under `app/js/core/`, `worker/{index,sync,analytics,body}.js`, `worker/sync-schema.sql`, or `tests/core/`. A needed change there stops the work (it belongs in book-of-changes).
- Every core call that takes `storage` gets Diamond's storage object: `makeSyncer` (also its `snapshot`, `wipe`, `reload`), `makeSetJournal`, `makeSave`, `makeSyncUi`, `keptJournal`, `journalStore.load/save/loadDraft/saveDraft/wipeLocal/snapshot`.
- `journalStore = makeJournal({ app: 'diamond', isUnit, sanitizeDraw })`; `isUnit(n)`: whole number 1 to 32; a draw is `{ id, at, unit }`.
- Worker: `makeWorker({ events: [], journal: journalStore, rpName: 'The Diamond Sutra', accountLabel: 'Diamond journal', cookie: '__Host-diamond_s' })`; 403 when the URL origin is not `env.ORIGIN`.
- Rate limits `AUTH_LIMIT` 4401 (20/60 s), `SYNC_LIMIT` 4402 (60/60 s), `SIGNUP_LIMIT` 4403 (3/60 s). D1 `diamond-sync`, binding `SYNC_DB`. Vars `RP_ID=diamond.windupworkshop.com`, `ORIGIN=https://diamond.windupworkshop.com`. No `run_worker_first`.
- Sync is offered only on an `https:` page or on `localhost`, and only while storage is readable. Elsewhere no Sync box, no sync card, no request.
- A session check runs only where sync is offered, after the upgrade, and only when a sync record or a pending sign-out exists.
- Draft key `diamond.draft.N`; journal key `diamond.journal.v1`. No draw limit.
- Test at phone width. `npm test` and `npm run portable` before a step is done.

## Builder's calls (the design left these open)

1. **Storage failure.** The memory fallback is on only while storage cannot be read (a read or the `localStorage` getter throws): then every key lives in memory, `storageBlocked()` is true, the warning shows, and sync is off. A failed write to readable storage (storage full) throws to the caller: the core's own `onFail` toast says "Could not save", `makeSave` keeps the change in memory for Export, and the core's checks before "Delete synced copy" and "Remove it from this browser" read the real storage.
2. **Upgraded entry times.** `createdAt = updatedAt = '2000-01-01T00:00:00.000Z'` (a fixed past time). Reruns and other devices make byte-identical entries, and any later edit or deletion wins a merge. The Journal shows such an entry's date as "Before this journal" in place of the year 2000.
3. **Ids.** A synchronous 106-bit hash (two cyrb53 runs with different seeds, hex). Entry: `old-r-<hash("r|" + n + "|" + text)>`. Draw: `old-d-<hash("d|" + at + "|" + n + "|" + k)>`, k = the place among identical (at, n) pairs before it, from 0.
4. **Blank text.** An old reflection that holds only white space is no entry; its key is removed.
5. **Storage-event upgrade.** An old tab writes on each keystroke, so the re-run waits 2 s after the last old-key event (a debounce). Each distinct text still becomes an entry: an old tab that types "ab" in two quick keystrokes makes one entry, "ab".
6. **Delete and Remove** use an inline confirm box (`.confirm`), as in Book of Changes. No Undo toast.
7. **Fifth difference.** The design names five differences from Tao and lists four. The fifth is the explicit **Save** in place of save-on-each-keystroke (design, "Pages").

## Review Focus

1. A reader with sync off, in a private window or with storage blocked: the page says the words live in memory; Save, Edit, Delete, Export and Import still work; no request goes out. (Task 5, Task 6 tests.)
2. An old tab that is still open after the deploy types into a reflection: the text becomes one more entry, never lost, never one entry per keystroke. (Task 3 test "old tab writes after the upgrade".)
3. An Import of a file from another app or a broken file: a toast says why, nothing changes. (Task 6 test.)
4. Two tabs: a save in tab A shows in tab B's list without losing tab B's typed text or focus. (Task 5 test.)
5. Back to the Journal page after a draw was removed (the number of `<details>` changed): the open state comes back by name. (Task 6 test.)

---

### Task 1: Copy the core

**Files:**
- Create: `app/js/core/{journal,sync,sync-ui,drafts,ui,trail,track}.js`, `worker/{index,sync,analytics,body}.js`, `worker/sync-schema.sql`, `tests/core/{sync,sync-fuzz,sync-worker,sync-ui,journal-sync,drafts,ui}.test.js`, `tests/core/helpers/{journal,fake-browser,fake-d1,limits,stream}.js`
- Create: `docs/CORE.md`, `tests/core-copy.test.js`
- Modify: `package.json` (dependency `@simplewebauthn/server: 14.1.0`, `engines.node >=22.12`, `test: node --test tests/*.test.js tests/core/*.test.js`)

**Interfaces:**
- Produces: `CORE_FILES` (the list above, in `tests/core-copy.test.js`) and `CORE_COMMIT`.

- [ ] **Step 1:** Write `tests/core-copy.test.js`: for each path, `execFileSync('git', ['-C', BOC, 'show', CORE_COMMIT + ':' + path])` equals `readFileSync(path)`. `BOC = resolve(repoRoot, '../book-of-changes')`; when absent, `t.skip('book-of-changes is not here')`. Run it: FAIL (files missing).
- [ ] **Step 2:** Copy with `git -C ~/code/book-of-changes archive 12d92b7 <paths> | tar -x -C .`; `npm install @simplewebauthn/server@14.1.0 --save-exact`. Write `docs/CORE.md` (commit, command, file list, "do not edit here").
- [ ] **Step 3:** `npm test`: all core tests and `core-copy` PASS, and the copy test reports as run (not skipped).
- [ ] **Step 4:** Commit `Core: copy the journal, sync and Worker core from book-of-changes 12d92b7`.

### Task 2: Offline copy links real module scopes

**Files:**
- Modify: `scripts/portable.mjs`, `tests/modules.test.js`
- Test: `tests/portable.test.js`

**Interfaces:**
- Produces: `link(entry: string, read: (path) => string): string` in `scripts/portable.mjs` (exported for the test). Each module becomes `const $m<i> = await (async () => { <imports as const destructuring from earlier $m>; <body, export keywords removed>; return { <exported names> } })();` in dependency order from `reader.js`. Supported: `import { a, b as c } from './x.js'` (one or more lines), `export function|async function|const|let NAME`.

- [ ] **Step 1:** Tests in `tests/portable.test.js`: (a) `link` binds `import { a as b }`; (b) an import cycle throws `/cycle/`; (c) top-level `await` outside the entry throws; (d) `</script` or `<!--` in the linked script throws; (e) two modules may share a top-level name. Run: FAIL.
- [ ] **Step 2:** Implement `link`. Resolve paths relative to the importing file. Keep the data, fonts and CSS inlining as they are.
- [ ] **Step 3:** `tests/modules.test.js`: drop the unique-name test; the missing-import test covers Diamond's own `app/*.js` only.
- [ ] **Step 4:** `npm test` PASS (the existing reader tests run the linked copy unchanged). Commit `Offline copy: link modules in their own scopes`.

### Task 3: Journal store, storage object, and the upgrade

**Files:**
- Create: `app/identity.js`, `app/upgrade.js`, `tests/upgrade.test.js`
- Modify: `app/store.js` (storage object only here), `tests/store.test.js`

**Interfaces:**
- Produces in `app/identity.js`: `isUnit(n): boolean`, `sanitizeDraw(d): { id, at, unit }`, `journalStore`.
- Produces in `app/store.js`: `storage` (`getItem`, `setItem`, `removeItem`, `length`, `key(i)`), `storageBlocked(): boolean`, `forgetUnsaved(key | null)`, `STORAGE_WARNING` (unchanged words), `storeRead(k)`, `storeSave(k, v)` (kept for `diamond:last`).
- Produces in `app/upgrade.js`: `OLD_TIME = '2000-01-01T00:00:00.000Z'`, `isOldKey(k): boolean`, `oldKeys(storage): string[]`, `upgradeOld({ journal, storage }): { added: number, removed: string[], kept: string[] }`, `removeOld(storage)`, `oldIdHash(s): string`.

- [ ] **Step 1:** Tests in `tests/upgrade.test.js` (fake Map storage, real `journalStore`):
  - reflections 3 and 10 and draws `[{n:3,at:T1},{n:3,at:T1},{n:7,at:T2}]` → 2 entries with `unit` 3 and 10 and the exact text, 3 draws (two equal draws stay two), both old keys gone, `journalStore.validate(stored).ok`.
  - a draw `{n:5, at:'yesterday'}` and one `{n:40, at:T1}` → left out; `diamond:draws` stays byte-identical; the good draws are in the journal; the next run adds nothing.
  - a second run (old keys put back as they were) adds nothing and changes no byte of the journal.
  - an upgraded entry deleted (`journalStore.remove`) then the old key put back (an old tab): no entry comes back, the key is removed.
  - an upgraded entry edited, then the old key put back: the edit stays.
  - old tab writes after the upgrade (new text in `diamond:reflection:3`): one more entry; both texts present.
  - storage whose `setItem` for the journal key throws: nothing removed, `added` 0.
  - white-space-only reflection: no entry, key removed.
- [ ] **Step 2:** Tests in `tests/store.test.js`: a working storage passes through; a throwing `localStorage` getter → memory mode, `storageBlocked()` true, `length`/`key` list memory keys; a `setItem` that throws on readable storage rethrows and is not kept in memory. Run both: FAIL.
- [ ] **Step 3:** Implement. `upgradeOld` order: read old keys → build items → skip ids already in entries/draws/tombstones → candidate passes `validate` → `save` → `load` → remove a key only when every item is in the read-back journal or was skipped, and the key held no bad draw. No DOM and no window listener at the top level of `store.js` (Node imports it).
- [ ] **Step 4:** `npm test` PASS. Commit `Journal store and the upgrade of old reflections and draws`.

### Task 4: State, syncer and the start order

**Files:**
- Modify: `app/store.js`

**Interfaces:**
- Produces: `state` (`{ journal, change(mutate, stamp?) }`), `syncer`, `syncUi`, `syncOffered(): boolean`, `startJournal({ onWiped })` (window listeners, the upgrade, the session check), `upgradeNow()`.
- Wiring follows `~/code/marcus/app/js/app.js`: `makeSyncer` with `storage`, `snapshot: (j) => journalStore.snapshot(j, storage)`, `wipe: () => { journalStore.wipeLocal(storage); removeOld(storage) }`, `reload: () => { state.journal = journalStore.load(storage) }`, `locks: navigator.locks`, `fetch` bound to the window; `makeSave` with `onSaved: () => syncer.syncNow()`; `gateDrafts(syncer.guardWrite, syncer.generation)`; `makeSyncUi({ syncer, journal: journalStore, drawWords: ['draw','draws'], storage })`.
- `startJournal` order: storage listener for `journalStore.KEY` (reload) → `upgradeNow()` → storage listener for old keys (debounced 2 s, through `syncer.guardWrite`) → when `syncOffered()` and (record or `PENDING_LOGOUT`): `syncer.check()`, `visibilitychange` and `online` → `syncNow`.

- [ ] **Step 1:** Implement; `reader.js` calls `startJournal` before its first `render()`.
- [ ] **Step 2:** `npm test` and `npm run portable` PASS (Tasks 5–7 add the tests that use it). Commit `Journal state, syncer and start order`.

### Task 5: The section page box

**Files:**
- Create: `app/journal-view.js` (`reflectionBox(s): HTMLElement`)
- Modify: `app/reader.js` (`editor()` goes), `tests/reader.test.js`

**Interfaces:**
- Consumes: `state`, `syncer`, `syncUi`, `storage`, `storageBlocked`, `STORAGE_WARNING`, `journalStore`, core `h`, `fill`, `toast`, `fmtDate`, `keepAboveKeyboard`, `draftWriter`.
- Produces: `<section class="reflection">` with the label, `<label>` (question + textarea), `<div class="row">` Save + status `<small role="status">`, `<ul class="entries">`. Status words: "Draft kept in this browser. Save adds it to your journal." / `STORAGE_WARNING` / after Save "Saved to your journal."

- [ ] **Step 1:** Tests (jsdom, offline copy at the https URL): type → `diamond.draft.3` holds it, no entry yet; reload → the box holds the draft; Save → one entry, box empty, draft gone; Save twice → two entries; Edit → textarea with Save/Cancel, Save updates text, Cancel restores; Delete → confirm → entry gone and a tombstone; a journal write from "another tab" + storage event → the list shows it while the box keeps its text and focus; storage blocked → `STORAGE_WARNING` before typing, Save works in memory, the Journal shows it; `#/p/7/question` focuses `.reflection`; `article > details + nav.steps + .reflection` holds once main's uncommitted change is in. Run: FAIL.
- [ ] **Step 2:** Implement (Marcus `journal-box.js` is the model). The list redraw is its own `SYNC_EVENT` + storage listener on the list (the box holds a textarea, so not `onSyncNews` on the section); it skips while the list holds an open editor or confirm. An edit of a removed entry is saved as a new entry.
- [ ] **Step 3:** `npm test`, `npm run portable` PASS. Commit `Section page: drafts, Save, Edit and Delete`.

### Task 6: The Journal page

**Files:**
- Modify: `app/journal-view.js` (`journalPage(): HTMLElement[]`), `app/reader.js` (`journal()`, `downloadJournal`, `localDay` go; Back keeps `<details>` by name), `tests/reader.test.js`

**Interfaces:**
- Produces: the page of the design ("Journal page"). `<details data-name="draws">`; the core's `details.more` is named `more`. Visit place `open` becomes `{ [name]: boolean }`; an old array from sessionStorage is read by position. Name = `data-name`, else `more` for `.more`, else the summary text.
- Count line `N entries · M draws`. Backup line (sync off, entries changed since `lastExportAt`): Tao's `backupNote` words. Not offered (file: or blocked): one line "Sync works on the website. Here, Export keeps a copy." with Export and Import.
- Export: `journalStore.toExport`, `exportFilename()`, records `lastExportAt`. Import: `validate`, then a confirm "File has N entries and M draws. Merge combines both journals; where they disagree, the newer edit or deletion wins." Merge / Cancel.
- The kept-journal line: core `keptJournal({ journal: journalStore, state, storage })`; words as Book of Changes `restoreBox` with "draws"; button "Restore it (merge)".
- Redraw keeps focus (by `data-focus` key, or button text inside `.sync-box`), scroll, and the open state of More and Draw history; while an editor or confirm is open in the page it waits and runs when that closes.

- [ ] **Step 1:** Tests: upgrade data (reflections + draws + a bad draw) → entries newest first with section links, "Before this journal" dates, `Draw history (N)` with Remove; Remove → confirm → gone; Export → a Blob whose JSON validates and `lastExportAt` set; Import a valid file → Merge → merged; Import another app's file → toast with the reason, no change; Import, then Cancel → no change; empty journal → Sync box and Import still there; at a `file:` URL with `PublicKeyCredential` and `isSecureContext` stubbed → no `.sync-box`, no `.sync-card` after a draw, no `fetch` call, Export and Import present; Back after a draw Remove → Draw history open again. Run: FAIL.
- [ ] **Step 2:** Implement (Book of Changes `views/journal.js` is the model).
- [ ] **Step 3:** `npm test`, `npm run portable` PASS. Commit `Journal page: entries, Export, Import, Sync box, draw history`.

### Task 7: Draws in the journal

**Files:**
- Modify: `app/reader.js` (`drawPage`, `recentDraws`, storage listener), `app/store.js` (old draw functions go), `tests/reader.test.js`

- [ ] **Step 1:** Update the draw tests to read `diamond.journal.v1` (`draws[0].unit === 10`); the result holds `syncUi.syncCard()` where offered (absent in jsdom: no passkeys); the cover's recent draws read `state.journal.draws` and change on a journal storage event and on `SYNC_EVENT`. Run: FAIL.
- [ ] **Step 2:** Implement: `state.change((j) => { journalStore.recordDraw(j, { unit: n }) })`.
- [ ] **Step 3:** `npm test`, `npm run portable` PASS. Commit `Draws live in the journal; the sync card after a draw`.

### Task 8: Worker, config, styles and words

**Files:**
- Create: `worker/pack.js`, `tests/pack.test.js`, `.dev.vars` (not committed)
- Modify: `wrangler.jsonc`, `package.json` (`serve`), `app/index.html` (`<div id="toast" role="status" hidden>`), `app/book.css`, `app/reader.js` (About words), `CLAUDE.md`

- [ ] **Step 1:** `tests/pack.test.js`: a request to another origin → 403; `GET /api/session` with a fake D1 → `{ account: null }`; `/` → `env.ASSETS.fetch`. Run: FAIL. Implement `worker/pack.js`. PASS.
- [ ] **Step 2:** `wrangler.jsonc`: `main`, `assets.binding`, D1 (id filled at deploy), vars, rate limits, `compatibility_date` `2026-11-01` (as the core apps). `serve`: `wrangler d1 execute diamond-sync --local --file worker/sync-schema.sql && wrangler dev --port 5183 --local-upstream localhost:5183`.
- [ ] **Step 3:** CSS for `.btn` (`.primary`, `.quiet`, `.red`, `.danger`, `.create`, disabled), `.row`, `.confirm`, `.backup`, `.sync-box`, `.sync-card`, `.sync-lead`, `.sync-warn`, `details.more`, `.muted`, `.small`, `#toast`, `#toast.warn`, `.entries`, light and dark, tap targets 44 px.
- [ ] **Step 4:** Words: Journal lead and About (in this browser; on the server only with sync; not end-to-end encrypted; "Delete synced copy" removes it); `CLAUDE.md` (first paragraph, Commands, Layout, the module rule, the Journal rule).
- [ ] **Step 5:** `npm test`, `npm run portable` PASS. Commit `Worker entry, config, styles and words`.

### Task 9: Checks in a real browser

- [ ] **Step 1:** `npm run serve`. curl: `/` has the CSP; `/data/search/<file>` has `Access-Control-Allow-Origin: https://library.windupworkshop.com`; `/api/session` → `{"account":null}`.
- [ ] **Step 2:** Playwright Chromium at 390×844, two contexts (two devices), a CDP virtual authenticator each (ctap2, internal, resident key, user verified) sharing one credential: create a passkey in A, write in A; sign in in B (import the credential to B's authenticator), write in B; Sync now on both; both entries on both. Check that the `__Host-diamond_s` cookie is kept on localhost; if not, use `--local-protocol https`.
- [ ] **Step 3:** Screenshots at phone width, light and dark: the section page, the Journal page (sync off, sync on, More open), Export, Import confirm, the offline copy from `file:` (no sync controls). Look at each.

### Task 10: Review, land, deploy

- [ ] **Step 1:** One parallel batch: `code-reviewer`, `ui-ux-expert`, the deep panel, `/security-review`. Verify each finding against the code; fix each confirmed one; `npm test`.
- [ ] **Step 2:** Rebase on main if it moved. Check main's uncommitted diff applies (`git apply --check --3way` in a scratch checkout). Fast-forward main (stash and pop Billy's changes only when the check passed; otherwise push `HEAD:main` from the worktree and leave the checkout alone). Push.
- [ ] **Step 3:** `wrangler d1 create diamond-sync`; id into `wrangler.jsonc`; commit; `wrangler d1 execute diamond-sync --remote --file worker/sync-schema.sql`; `npm run deploy` from the worktree.
- [ ] **Step 4:** Live curl: `/api/session` → `{"account":null}`; `POST /api/auth/register/options` with `Origin: https://diamond.windupworkshop.com` → 200; `/` CSP; `/data/search/*` CORS.

---

## Panel revisions (plan panel, deep tier, 2026-12-15; these win over the tasks above)

Seats: Astra, Opus, Fable, Neon (for Kimi), Flash. Each item was checked against the code.

**Upgrade (Task 3)**
- R1. The candidate starts from `journalStore.load(storage)` (the stored journal, not this tab's memory). After the save, `state.journal = merge(state.journal, load(storage))`. Both the start run and the storage-event run go through `syncer.guardWrite`. The event run then dispatches `SYNC_EVENT` `{ changed: true }` and calls `syncNow()`.
- R2. Compare and remove: just before `removeItem`, read the key again; remove it only when the value is the one that was upgraded. Otherwise it stays for the next run.
- R3. Only `diamond:reflection:N` with N 1–32 is an old key; other keys stay untouched.
- R4. `diamond:draws` that is not JSON or not an array, or holds a non-object: the key stays as it is; the reflections still upgrade. `upgradeNow()` never throws.
- R5. A `diamond:draws` key with bad draws is written back with only the bad draws (so its good draws cannot come back into another account's journal after "Use only this account's journal").
- R6. An upgrade that adds an item sets `lastExportAt` to null: the new item is not in any Export.
- R7. Entry ids carry the section: `old-r-NN-<hash>` (NN zero-padded), so equal times sort by section.
- R8. The storage-event run waits 2 s after the last old-key event, and runs only while this tab is visible (else at the next `visibilitychange` to visible). Reason: removing a key empties the box of an old tab (old `reader.js` sets its textarea to the stored value, `''`). Residual: two visible windows on one computer, one old, one new; a pause of 2 s in the old one makes one entry per pause. No text is lost.
- R9. "Remove it from this browser": Diamond's `wipe` removes only the old keys whose every item was in the journal held just before the removal (captured when `setJournal` gets `{ replace: true }`). An old key with text not in that journal stays, and upgrades at the next start. Rule 7 holds for every key that the server holds.

**Storage (call 1, Task 3)**
- R10. Memory mode starts when a read (or the `localStorage` getter) throws, and stays on for the life of the page. `storeSave` on readable storage that refuses a write returns false, keeps no memory copy, and does not start memory mode. A draft write that fails shows `STORAGE_WARNING` in the box's status line. Diamond supplies `onFail: (e) => toast('Could not save: ' + e + '. Export your journal now.', { warn: true, ms: 8000 })` (the core has no toast of its own).
- R11. Known core limit (not changed here; it is book-of-changes code): with storage full, `adopt()` can say "Sync is on" while its record was not saved. Reported to Billy.

**Start order and wiring (Task 4)**
- R12. `visibilitychange`, `online` and `pageshow` listeners are added whenever `syncOffered()`. Only `syncer.check()` waits for a record or a pending sign-out. `onSaved` calls `syncNow()` only when `syncOffered()`.
- R13. `syncOffered()`: `(protocol 'https:' || (protocol 'http:' && hostname 'localhost')) && !storageBlocked()`.
- R14. The wiring adds, from Marcus: `onChange` dispatching `SYNC_EVENT` (and the expired toast), `onDefer`, `onRefused`, `onPending` (beforeunload), `afterWipeDrafts` with `onWipedElsewhere`, the journal-key listener through `syncer.reloadJournal()` (also for `key === null`). `fetch: (...a) => globalThis.fetch(...a)`, `locks: globalThis.navigator?.locks ?? null`: nothing reads `window` at import time.
- R15. `<div id="toast" role="status" hidden>` moves to Task 4 (toasts are used from Task 5 on).

**Pages (Tasks 5–7)**
- R16. Every editor, confirm box and the Import confirm captures `syncer.stamp()` when it opens and passes it to `state.change`. Mutators use block bodies (`addEntry` returns the entry).
- R17. Save that resolves false keeps the text and the draft. Test it with a full storage.
- R18. The section list redraw that was skipped while its editor was open runs when the editor closes.
- R19. One date helper for both pages: an entry with `createdAt === OLD_TIME` shows "Before this journal".
- R20. Blocked storage on the site gets its own line: "Sync is off while this browser's storage is unavailable. Export keeps a copy." The backup line leaves out "Turn on sync, or" where sync is not offered.
- R21. `<details>` names: `data-name` where set; the others by their place among unnamed ones (on `#/all` the summaries repeat).
- R22. The draw result is built with core `fill()` (native `replaceChildren` prints `null`).

**Linker (Task 2, done)**
- R23. Each module function starts with `'use strict'`; `export let` fails the build (imports are copies, not live bindings). Non-entry modules run as plain functions (already so), so the reader still renders before the first await.

**Tests to add**
- R24. https start with no record: zero `fetch`. With a record: one `GET /api/session`, after the upgrade. With a pending sign-out: the logout goes, nothing resumes. Debounced old-key events (fake timers): one entry. "Remove it from this browser" removes covered old keys and keeps `diamond:last`. Edit of a removed entry → a new entry. Kept-journal restore. Journal-page Edit and Delete; backup line before and after Export. `tests/pack.test.js`: missing `ORIGIN` → 403.

**Landing (Task 10)**
- R25. No stash on Billy's checkout. Push `HEAD:main` from the worktree; leave the main checkout and its uncommitted work alone. The D1 database is created and its id is committed (done in Task 8).
- R26. `engines.node` follows jsdom: `^22.22.2 || ^24.15.0 || >=26.0.0`.

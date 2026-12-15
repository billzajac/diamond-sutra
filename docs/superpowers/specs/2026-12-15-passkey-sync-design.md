# Journal saving and passkey sync — design

Date: 2026-12-15. Status: approved by Billy on 2026-12-15, with the five differences from Tao as written. Revised after a builder check and a
five-seat deep panel (Astra, Opus, Fable, Neon for Kimi, Flash).

## Intent

Billy reads the Diamond Sutra on a phone and on a computer. Today each browser keeps its own
reflections, and the only copy out is a `.txt` download. Billy wants the journal synced between
devices, built the same way as the Tao of Power: the same mechanisms, the same buttons, and a
similar layout. (Billy's words: "make it the same as tao. i want the journal to be sync'd between devices.")

## Goals

- A reader turns on sync with a passkey (no email, no password) and sees one journal on every
  device: reflections and draw history.
- The Journal page has Tao's controls: **Export**, **Import** (Merge / Cancel), the backup line, and a
  **Sync** box (Turn on sync → Sign in with passkey / Create a passkey; Sign out; a **More** drawer with
  Sync now, Export, Import, Delete synced copy).
- After a draw, the sync card offers sync until the reader turns it on or taps **Not now**.
- The reflections and draws a browser holds today move into the new journal with no loss.
- It works in Brave on iPhone and Brave on macOS with iCloud Keychain passkeys.

## Non-goals

- No end-to-end encryption, no account recovery, no sharing between readers, no real-time push.
- No journal search or filters (Tao's journal browser), no margin notes, no analytics.
- No Import **Replace…** (see "Differences from Tao").
- A Tao passkey does not sign in here: passkeys belong to one domain. Diamond gets its own account.

## Anti-goals

- A reflection that exists on only one device is not lost by a sync or by the upgrade.
- A deleted reflection does not come back, and an edited reflection does not go back to older text.
- A reader who does not turn on sync sends no journal data anywhere.
- Journal text does not reach logs, and no error echoes it.

## Constraints

- No bundler, no framework, no service worker. No `innerHTML`. CSP stays same origin (`/api/*` is same origin).
- The offline copy (`The Diamond Sutra.html`) still works from a file, with Export and Import and no sync.
- No service worker means a tab opened before the deploy keeps the old code until it reloads.
- The main reader uses a phone in Brave. Test at phone width.

## Approaches

1. **Byte copies of the Book of Changes core, checked against a pinned commit. Chosen (Claude's call; Billy handed over the how).**
   `~/code/book-of-changes` holds the text-agnostic originals (`makeJournal`, `makeSyncer`, `makeSyncUi`,
   `makeSyncApi`). Marcus already uses byte copies. Diamond gets the same merge, server and Sync box, and
   later core fixes copy over. Cost: the offline build needs real module scopes, and the pages around the
   Sync box (entries, Export, Import) are Diamond's own code, as in every app that uses the core.
2. Copy Tao's fork. Rejected: `tao.*` keys, passages 1–81, cookie and names are written into the files,
   so each file needs hand edits and fixes do not copy over.
3. A small sync for one text per section. Rejected: with a fixed id per section the newer text wins, so
   one text is lost when two devices both wrote about a section before the first sync.

## Design

### Core files (copied, not edited here)

From `book-of-changes` at commit `12d92b71ab633513c23b11b463220348cc364e1b` (or a later one the builder
pins), recorded in `docs/CORE.md` with the copy command:

- `app/js/core/`: `journal.js`, `sync.js`, `sync-ui.js`, `drafts.js`, `ui.js`, `trail.js`, `track.js`.
  The folder path stays `app/js/core/`: the copied tests import it by that path.
  `ui.js` imports `trail.js`; Diamond does not call `startTrail()` or `configureTrail()` and keeps its own Back code.
  `sync-ui.js` imports `track.js`; Diamond does not call `configureTrack()`, so nothing is sent.
- `worker/index.js`, `sync.js`, `analytics.js`, `body.js`, `sync-schema.sql` (the Marcus pattern). The core
  `index.js` answers `/api/e`; with no analytics database and no client events it stores nothing.
- `tests/core/`: `sync`, `sync-fuzz`, `sync-worker`, `sync-ui`, `journal-sync`, `drafts`, `ui` tests and
  `helpers/` (`journal`, `fake-browser`, `fake-d1`, `limits`, `stream`). Node 22.12 or later (`node:sqlite`).
  A copied test that needs a pack file Diamond does not have stays out; `docs/CORE.md` lists it and the reason.
- `tests/core-copy.test.js` compares each copied file with
  `git -C ../book-of-changes show <pinned commit>:<path>`, and skips when that repository is absent.
  `npm test` runs `tests/*.test.js tests/core/*.test.js`.
- A core file that needs a change for Diamond is changed in book-of-changes and copied. Stop and tell
  Billy first: that change touches another project.

### Diamond's own files

- `app/identity.js`: `journalStore = makeJournal({ app: 'diamond', isUnit, sanitizeDraw })`, where
  `isUnit(n)` is true for a whole number 1 to 32. The browser and the Worker import the same object.
  A draw is `{ id, at, unit }`; `sanitizeDraw` drops other fields.
- `app/store.js`:
  - One Storage-shaped object (`getItem`, `setItem`, `removeItem`, `length`, `key`) over `localStorage`,
    with try/catch and the present memory fallback. **Every core call gets this object** as its `storage`
    argument. The core's own default reads `globalThis.localStorage` outside a `try` and throws when the
    browser blocks storage.
  - `storageBlocked()`, the storage warning, `diamond:last`, and the visit place tokens stay as they are.
  - The journal in memory and the save path: `makeSyncer`, `makeSetJournal`, `makeSave`, `gateDrafts`,
    `makeSyncUi`. Marcus's `app/js/app.js` is the model for the order of these calls.
  - While storage is blocked, sync is off (its account record cannot persist) and the page says so.
- `worker/pack.js`: the Wrangler entry. `makeWorker({ events: [], journal: journalStore, rpName: 'The Diamond Sutra',
  accountLabel: 'Diamond journal', cookie: '__Host-diamond_s' })`, and a 403 for a request whose URL origin is not `ORIGIN`.
- `wrangler.jsonc`: `main: worker/pack.js`, `assets.binding: ASSETS`, D1 `diamond-sync` (binding `SYNC_DB`,
  with its `database_id`), vars `RP_ID=diamond.windupworkshop.com` and `ORIGIN=https://diamond.windupworkshop.com`,
  rate limits `AUTH_LIMIT` 4401 (20 per 60 s), `SYNC_LIMIT` 4402 (60 per 60 s), `SIGNUP_LIMIT` 4403 (3 per 60 s).
  41xx, 42xx and 43xx are taken on the account. No `run_worker_first`: a matching file is served first with
  the headers of `app/_headers`, and only other requests reach the Worker.
- Local: `npm run serve` applies the schema to local D1, then runs `wrangler dev` on 5183 with
  `--local-upstream localhost:5183` (as Book of Changes does), so the request origin is localhost.
  `.dev.vars` (git-ignored) holds `RP_ID=localhost` and `ORIGIN=http://localhost:5183`. Check that the
  `__Host-` cookie is kept in Brave on localhost; if not, use Marcus's `--local-protocol https` setup.
- `package.json`: `@simplewebauthn/server` at the core's exact version.

### Data and the upgrade

- The journal lives in `diamond.journal.v1`: `{ version, app, lastExportAt, entries, draws, tombstones }`.
  An entry is `{ id, unit, text, createdAt, updatedAt }`. A section can hold several entries.
- The upgrade moves `diamond:reflection:N` and `diamond:draws` into the journal. Its rules:
  1. Ids are deterministic and made with a synchronous hash (no `crypto.subtle`). Entries and draws use
     different prefixes. An entry id comes from the section and the text. A draw id comes from the time,
     the section, and its place among identical draws, so two equal draws stay two.
  2. An item whose id is already in `entries`, `draws` or `tombstones` is skipped. So a second run does
     not undo an edit and does not bring back a deleted reflection.
  3. A draw with an unreadable time or section is left out of the journal and its old key stays.
     One bad draw would otherwise make the core refuse the whole journal at the next load.
  4. The candidate journal passes `journalStore.validate` before the save. After the save the upgrade reads
     the journal back with `load()`. An old key is removed only when each of its items is in what was read
     back, or is skipped by rule 2.
  5. It runs at each start while an old key exists, and on a `storage` event for an old key (an old tab
     wrote one). It runs before any session check, sign-in or sync.
  6. Text that an old tab writes after the upgrade becomes one more entry. Say so in the code comment; no text is lost.
  7. "Remove it from this browser" also removes the old keys.
- No limit on draws (the 1,000 limit goes): a local trim would come back from the server at the next merge.
  The server refuses a journal over 512 KB, which is several thousand draws; the core then says
  "The journal is too large to sync. Export keeps a full copy."
- A session check (`syncer.check()`) runs only on the live site, after the upgrade, and only when this
  browser holds a sync record or a pending sign-out. A browser with no local sign of sync asks the server nothing.

### Pages

Section page, under the question:

```
A QUESTION TO SIT WITH
Where do I end?
┌──────────────────────────────┐
│ Write a reflection…          │
└──────────────────────────────┘
[ Save ]   Draft kept in this browser. Save adds it to your journal.
12 Dec 2026
The cup and the hand…  [Edit] [Delete]
```

- Typing keeps one draft per section (`diamond.draft.N`, through core `draftWriter` with Diamond's storage
  object, so it also works in memory). A draft is not in the journal, in Export, or in sync, and the status line says so.
  The writer is released when the reader leaves the page. A draft is cleared only after its Save succeeds.
- **Save** adds an entry and starts a sync when sync is on. This replaces save-on-each-keystroke: several
  entries per section need a clear moment of saving (Claude's call, from "same as tao").
- **Edit** opens the entry's text in place with Save and Cancel; its unsaved text lives in memory only.
  An edit of an entry that another tab or device removed is saved as a new entry (Tao's rule).
  **Delete** asks once, then removes; the removal syncs.
- The box keeps the class `.reflection` (`#/p/N/question` focuses it, and the page links sit before it).
- On sync news or a save in another tab, only the list of saved entries is redrawn. The box, its text and focus stay.

Journal page, top to bottom:

```
My journal
3 entries · 12 draws
Not backed up yet. 3 entries are only in this browser. Turn on sync, or Export it now.
[ Export ]                      ← here while sync is off; inside More while sync is on
…entries, newest first, each with its section link, Edit, Delete…
Sync
Use a passkey to see this journal on your other devices.
[ Turn on sync ]
▸ More   → [Sync now] [Export] [Import] [Delete synced copy]
▸ Draw history (12)   → each draw with Remove
```

- The Sync box, the sync card, their confirm boxes and toasts are the core's (`makeSyncUi`). The kept-journal
  line ("Use only this account's journal" keeps the old one aside; "Restore it (merge)") uses core `keptJournal`.
- Diamond writes the rest: the count line, the backup line (Tao's words), Export, Import, entries, draw
  history. Model: `book-of-changes/app/js/views/journal.js`, which uses the present core API. Export writes
  JSON and records `lastExportAt`. Import validates the file, then offers Merge and Cancel.
- An empty journal still shows the Sync box and Import, so a new device can sign in or import.
- The sync card sits in the draw result (as in Book of Changes). The cover's recent draws read the journal
  (`unit`) and follow sync news.
- `index.html` gets `<div id="toast" role="status">`; the core's `toast()` needs it.
- `book.css` gets the classes the core uses: `.btn` (`.primary`, `.quiet`, `.red`, `.danger`, `.create`,
  disabled), `.row`, `.confirm`, `.backup`, `.sync-box`, `.sync-card`, `.sync-lead`, `.sync-warn`,
  `details.more`, `.muted`, `.small`, `#toast` and `#toast.warn`. They follow Diamond's look, light and dark,
  with phone-size tap targets. Do not copy `core.css`.
- Diamond's `render()` replaces the page and moves focus to `main`. The core calls its `render` argument
  after sign-in and on sync news, so the Journal page passes its own redraw: it keeps focus, scroll, and
  the open state of More and Draw history, and it leaves an open editor or confirm box alone.
- The Back rule holds. `<details>` are restored by a stable name, not by their position: the number of
  `<details>` on the Journal page changes.

### Offline copy

- `scripts/portable.mjs` links modules: each module runs once in its own function scope, in dependency
  order, with imports (also `a as b`) bound to exports. `reader.js` keeps its async start. An import cycle fails the build.
- `tests/modules.test.js` keeps the missing-import check; the unique-name check goes.
- Diamond offers sync only when the page is `https:` or on localhost. Elsewhere (a `file:` page) it does not
  build the Sync box or the sync card and asks the server nothing; it shows one line of its own with Export
  and Import. The core's own check is not enough: a `file:` page can count as a secure context with passkey APIs.
- `tests/reader.test.js` runs the offline copy in jsdom: the upgrade (also a bad draw, a second run, a
  deleted entry), write, draft, save, edit, delete, export, import, the no-storage path, and no sync
  controls even with `PublicKeyCredential` and `isSecureContext` set.

### Words that change

- `CLAUDE.md`: the first paragraph ("static assets only"), Commands, Layout, the module-name rule, and the
  Journal rule, which becomes: reflections and draws live in this browser, and on the server only when the reader turns on sync.
- The Journal page lead and the About page say the same, say that the synced copy is not end-to-end
  encrypted, and say that "Delete synced copy" removes it.
- The `wrangler.jsonc` comment.

### Security

Auth code: `/security-review` joins the code review. `RP_ID` and `ORIGIN` come from Worker vars. A missing
rate-limit binding answers 503 outside localhost (core behaviour). Check with `npm run serve` that the page
keeps its CSP and that `/data/search/*` keeps its header for the Library.

### Deploy

`wrangler d1 create diamond-sync`; put its id in `wrangler.jsonc`;
`wrangler d1 execute diamond-sync --remote --file worker/sync-schema.sql`; then `npm run deploy`.
The database is new and empty. After deploy, test on the phone and the computer: create a passkey, write
on each device, and see both entries on both.

## Differences from Tao (for Billy to check)

- **No Import Replace…** Tao's Replace marks the rest removed, and the core's Restore then restores nothing.
  Book of Changes and Marcus already offer Merge only. (Three panel seats recommended this.)
- **"Download journal" (`.txt`) goes.** Export (JSON) takes its place.
- **"Clear draws" becomes Remove on each draw.**
- **No journal search or filters.**

## Order with other work

`main` has uncommitted reader changes (page links above the reflection) and `playful-r2` is open in
`../diamond-sutra-r2`. Both touch `app/reader.js`. This work runs in its own worktree from `main`; the
branch that lands second rebases.

## Left to the builder

File split inside `app/` beyond the files named here; the hash and the exact id text; CSS values; test structure.

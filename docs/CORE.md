# The core

The journal, sync and Worker core is copied byte for byte from `~/code/book-of-changes` at commit
`7e80fefcd834abcb6ccaa836e26676a9a154cad7`. `tests/core-copy.test.js` compares each file with that commit
(it skips when `../book-of-changes` is absent). Copy command, from this repository's root:

```sh
git -C ../book-of-changes archive 7e80fefcd834abcb6ccaa836e26676a9a154cad7 \
  app/js/core/{journal,sync,sync-ui,drafts,ui,trail,track,column,audio}.js app/css/column.css \
  worker/{index,sync,analytics,body}.js worker/sync-schema.sql \
  tests/core/{sync,sync-fuzz,sync-worker,sync-ui,journal-sync,drafts,ui,column}.test.js \
  tests/core/helpers/{journal,fake-browser,fake-d1,limits,stream}.js | tar -x -C .
```

Do not edit a core file here. Make the change in book-of-changes, copy it again, and update the commit above and
`CORE_COMMIT` in `tests/core-copy.test.js`. The folder path stays `app/js/core/`: the copied tests import it by that path.

The Chinese column (`column.js`, `css/column.css`) and the Mandarin sound (`audio.js`, with the recordings that
`../book-of-changes/scripts/core/vendor-audio.py` copies into `app/audio/`) are core too. Diamond's character
drawer around them is its own: `app/chars.js`.

Diamond's own files around the core: `app/identity.js` (the journal store), `app/upgrade.js` (old keys into the
journal), `app/store.js` (storage, state, syncer), `app/journal-view.js` (the section box and the Journal page),
and `worker/pack.js` (the Wrangler entry).

`trail.js` gives the blink on the way back: `sheet.js` and `reader.js` use `blink`, `recordOf`, `findRecord`,
`alignTo`, `onScreen` and `focusQuiet`, and `configureTrail({ view: 'main', bar: 'header' })`; `book.css` holds
the `.trail-*` classes. Not used here: `startTrail()` (Diamond keeps its own Back code and its own history state),
and `configureTrack()` (`sync-ui.js` imports `track.js`; without it nothing is sent). The core `index.js` answers
`/api/e`; with no `ANALYTICS_DB` binding and no events it stores nothing.

Core tests left out: every other file in book-of-changes `tests/core/`. They test core modules Diamond does not
copy (search, audio, router, the service worker and others), and several read pack files Diamond does not have.

`@simplewebauthn/server` is pinned at 14.1.0, the version book-of-changes uses. Node 22.12 or later (`node:sqlite`).

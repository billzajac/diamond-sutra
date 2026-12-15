# The core

The journal, sync and Worker core is copied byte for byte from `~/code/book-of-changes` at commit
`12d92b71ab633513c23b11b463220348cc364e1b`. `tests/core-copy.test.js` compares each file with that commit
(it skips when `../book-of-changes` is absent). Copy command, from this repository's root:

```sh
git -C ../book-of-changes archive 12d92b71ab633513c23b11b463220348cc364e1b \
  app/js/core/{journal,sync,sync-ui,drafts,ui,trail,track}.js \
  worker/{index,sync,analytics,body}.js worker/sync-schema.sql \
  tests/core/{sync,sync-fuzz,sync-worker,sync-ui,journal-sync,drafts,ui}.test.js \
  tests/core/helpers/{journal,fake-browser,fake-d1,limits,stream}.js | tar -x -C .
```

Do not edit a core file here. Make the change in book-of-changes, copy it again, and update the commit above and
`CORE_COMMIT` in `tests/core-copy.test.js`. The folder path stays `app/js/core/`: the copied tests import it by that path.

Diamond's own files around the core: `app/identity.js` (the journal store), `app/upgrade.js` (old keys into the
journal), `app/store.js` (storage, state, syncer), `app/journal-view.js` (the section box and the Journal page),
and `worker/pack.js` (the Wrangler entry).

Not used here: `startTrail()` and `configureTrail()` (`ui.js` imports `trail.js`; Diamond keeps its own Back code),
and `configureTrack()` (`sync-ui.js` imports `track.js`; without it nothing is sent). The core `index.js` answers
`/api/e`; with no `ANALYTICS_DB` binding and no events it stores nothing.

Core tests left out: every other file in book-of-changes `tests/core/`. They test core modules Diamond does not
copy (search, audio, router, the service worker and others), and several read pack files Diamond does not have.

`@simplewebauthn/server` is pinned at 14.1.0, the version book-of-changes uses. Node 22.12 or later (`node:sqlite`).

// The reader's storage, the journal in memory, and the optional passkey sync (the core in js/core, from
// book-of-changes). Nothing here reads window or the DOM at import time: tests import it in Node.
import { journalStore } from './identity.js'
import { upgradeOld, removeCoveredOld, isOldKey } from './upgrade.js'
import { makeSyncer, makeSetJournal, makeSave, SYNC_EVENT } from './js/core/sync.js'
import { makeSyncUi } from './js/core/sync-ui.js'
import { gateDrafts, afterWipeDrafts } from './js/core/drafts.js'
import { toast } from './js/core/ui.js'

export const STORAGE_WARNING =
  'Storage unavailable. Changes are temporary. Copy your words before closing this page.'

// Memory mode: once this browser refuses to read localStorage (blocked, a private window), every key lives in
// memory for the rest of the visit, and sync is off. A write that a readable storage refuses (it is full) is not
// kept in memory: it throws to the caller, so the core says "Could not save", and its checks before a delete or a
// removal read what storage really holds.
let memoryMode = false
const memory = new Map()
const local = () => globalThis.localStorage
const readable = () => {
  if (memoryMode) return null
  try {
    const ls = local()
    ls.getItem('diamond:last')
    return ls
  } catch {
    memoryMode = true
    return null
  }
}
readable()

/** True while the journal lives in memory only: the reader is told so, and sync is off. */
export const storageBlocked = () => memoryMode

/** One Storage-shaped object for every core call (the core's own default reads localStorage outside a try). */
export const storage = {
  getItem(k) {
    const ls = readable()
    if (ls) {
      try {
        return ls.getItem(k)
      } catch {
        memoryMode = true
      }
    }
    return memory.has(k) ? memory.get(k) : null
  },
  setItem(k, v) {
    const ls = readable()
    if (ls) return ls.setItem(k, String(v)) // a full storage throws here, to the caller
    memory.set(k, String(v))
  },
  removeItem(k) {
    const ls = readable()
    if (ls) return ls.removeItem(k)
    memory.delete(k)
  },
  get length() {
    const ls = readable()
    return ls ? ls.length : memory.size
  },
  key(i) {
    const ls = readable()
    return ls ? ls.key(i) : ([...memory.keys()][i] ?? null)
  },
}

/** A plain value (the reading place): '' when there is none. */
export function storeRead(k) {
  try {
    return storage.getItem(k) || ''
  } catch {
    return ''
  }
}
/** False when storage refused it; nothing is kept in memory then. */
export function storeSave(k, v) {
  try {
    if (v) storage.setItem(k, v)
    else storage.removeItem(k)
    return true
  } catch {
    return false
  }
}

/** Sync is offered on the site (https, or http on localhost for `npm run serve`), while storage is readable. */
export function syncOffered() {
  const l = globalThis.location
  const site = l?.protocol === 'https:' || (l?.protocol === 'http:' && l?.hostname === 'localhost')
  return !!site && !storageBlocked()
}

const couldNotSave = (error) =>
  toast('Could not save: ' + error + '. Export your journal now.', { warn: true, ms: 8000 })
const news = (detail) => globalThis.dispatchEvent?.(new CustomEvent(SYNC_EVENT, { detail }))

/**
 * The journal in memory. change(mutate, stamp) changes it and saves (core makeSave); it resolves false when
 * nothing was saved. An editor passes the syncer.stamp() of the time it opened: a save under another account is
 * refused. A mutate function must not return a value by mistake: a value that is not false or null replaces the
 * journal, so write `(j) => { journalStore.addEntry(j, …) }`.
 */
export const state = {
  journal: journalStore.load(storage),
  change: (mutate, stamp) => saver.change(mutate, stamp),
}

// "Remove it from this browser" saves an empty journal ({ replace: true }) and then calls wipe(): the old keys
// whose items were in the journal held just before go too. Text in an old key that no journal holds stays.
const setStored = makeSetJournal({ journal: journalStore, state, storage, onFail: couldNotSave })
let heldBefore = null
function setJournal(j, o = {}) {
  if (o.replace) heldBefore = journalStore.merge(state.journal, journalStore.load(storage))
  return setStored(j, o)
}

export const syncer = makeSyncer({
  app: 'diamond',
  journal: journalStore,
  fetch: (...a) => globalThis.fetch(...a),
  storage,
  getJournal: () => state.journal,
  setJournal,
  reload: () => {
    state.journal = journalStore.load(storage)
  },
  // A second "Use only this account's journal" adds to the journal kept aside by the first: neither is lost.
  snapshot: (j) => {
    let prev = null
    try {
      const v = journalStore.validate(JSON.parse(storage.getItem(journalStore.SNAPSHOT_KEY) ?? 'null'))
      if (v.ok) prev = v.journal
    } catch {}
    // Without deletions: a deletion in one kept journal must not remove the other's text.
    const bare = (x) => ({ ...x, tombstones: [] })
    return journalStore.snapshot(prev ? journalStore.merge(bare(prev), bare(j)) : j, storage)
  },
  wipe: () => {
    journalStore.wipeLocal(storage)
    removeCoveredOld(storage, heldBefore ?? journalStore.empty())
    heldBefore = null
  },
  locks: globalThis.navigator?.locks ?? null,
  onChange: (detail) => {
    if (detail.expired)
      toast('Signed out of sync. Sign in again on the Journal page.', { warn: true, ms: 6000 })
    if (detail.wiped) afterWipe({ here: true })
    news(detail)
  },
  onDefer: () =>
    toast(
      'Another tab is removing the journal from this browser. This will be saved when it is done.',
      { warn: true, ms: 8000 },
    ),
  onRefused: () =>
    toast('Not saved: another account is signed in here now. Copy your text if you need it.', {
      warn: true,
      ms: 12000,
    }),
  onPending: (waiting) => {
    if (waiting) addEventListener('beforeunload', holdUnload)
    else removeEventListener('beforeunload', holdUnload)
  },
})
const saver = makeSave({
  journal: journalStore,
  state,
  storage,
  gate: (write, stamp) => syncer.guardWrite(write, stamp),
  onFail: couldNotSave,
  onSaved: () => {
    if (syncOffered()) syncer.syncNow()
  },
})
gateDrafts(
  (write) => syncer.guardWrite(write),
  () => syncer.generation(),
)
export const syncUi = makeSyncUi({
  syncer,
  journal: journalStore,
  drawWords: ['draw', 'draws'],
  storage,
})

function holdUnload(e) {
  e.preventDefault()
  e.returnValue = ''
}

/** "Remove it from this browser", in this tab or another: open editors with text keep it; else the page is drawn again. */
function afterWipe({ here = false } = {}) {
  const drafts = afterWipeDrafts()
  // An entry's Edit box is no draft writer: its text counts too.
  const typing = [...document.querySelectorAll('main textarea')].some((t) => t.value.trim())
  if (drafts || typing) {
    if (!here)
      toast(
        'The journal was removed from this browser in another tab. Your unsaved text is still here; Save keeps it.',
        { warn: true, ms: 10000 },
      )
    // The page stays: its lists catch up, and an empty box starts a new draft writer. (Here, onChange sends it.)
    if (!here) news({ changed: true, wiped: true })
    return
  }
  dispatchEvent(new HashChangeEvent('hashchange'))
}

/**
 * Move old reflections and draws into the journal (app/upgrade.js), through the syncer's write gate (it waits
 * while another tab removes the journal). With `told`, pages hear of new items, and a sync starts.
 */
export function upgradeNow({ told = false } = {}) {
  return syncer
    .guardWrite(() => {
      const r = upgradeOld({ journal: journalStore, storage })
      // merge() keeps the memory's lastExportAt: the new items are in no Export, so the backup line counts them.
      if (r.added && r.into === 'journal')
        state.journal = { ...journalStore.merge(state.journal, journalStore.load(storage)), lastExportAt: null }
      // Storage refused the save: the old keys stay, and memory holds the items, so the page and Export show them.
      if (r.refused && !r.pending)
        toast('Could not keep your old reflections with the journal set aside: storage is full. They stay in this browser.', {
          warn: true,
          ms: 8000,
        })
      if (r.pending) {
        state.journal = journalStore.merge(state.journal, { ...journalStore.empty(), ...r.pending })
        toast('Could not move your old reflections into the journal: storage is full. Export your journal now.', {
          warn: true,
          ms: 8000,
        })
      }
      return r
    })
    .then((r) => {
      // Pages hear of new items even when this ran late (it waited for a removal in another tab).
      if (r?.added || r?.pending) news({ changed: true })
      if (r?.added && r.into === 'journal' && told && syncOffered()) syncer.syncNow()
      return r
    })
}

const UPGRADE_WAIT = 2000 // ms after an old tab's last write

/**
 * Once, before the first page: the journal follows other tabs, the upgrade runs, and (where sync is offered)
 * sync starts. A session check runs only when this browser holds a sync record or a pending sign-out: a browser
 * with no sign of sync asks the server nothing.
 */
export function startJournal() {
  // First of all storage listeners: pages read state.journal after it is current.
  addEventListener('storage', (e) => {
    if (e.key === journalStore.KEY || e.key === null) syncer.reloadJournal()
  })
  const first = upgradeNow()
  // An old tab (opened before this version) still writes the old keys, on each keystroke. Wait until it pauses,
  // and run only while this tab is in view: removing a key empties the old tab's box, so do not do it while the
  // reader types there.
  let timer
  let waiting = false
  const run = () => {
    if (document.visibilityState !== 'visible') {
      waiting = true
      return
    }
    upgradeNow({ told: true })
  }
  const later = () => {
    clearTimeout(timer)
    timer = setTimeout(run, UPGRADE_WAIT)
  }
  addEventListener('storage', (e) => {
    if (isOldKey(e.key)) later()
  })
  document.addEventListener('visibilitychange', () => {
    if (waiting && document.visibilityState === 'visible') {
      waiting = false
      later()
    }
  })
  syncer.onWipedElsewhere(() => afterWipe())
  addEventListener('pageshow', (e) => {
    if (e.persisted) syncer.revive()
  })
  if (!syncOffered()) return first
  document.addEventListener('visibilitychange', () =>
    syncer.syncNow({ keepalive: document.visibilityState === 'hidden' }),
  )
  addEventListener('online', () => syncer.syncNow())
  return first.then(() => {
    if (syncer.record() || storage.getItem(syncer.keys.PENDING_LOGOUT)) return syncer.check()
  }).catch(() => {}) // check() signs out and tells the reader itself when adopting fails
}

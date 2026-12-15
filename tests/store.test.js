import { test } from 'node:test'
import assert from 'node:assert/strict'

// A fresh copy of the module for each case, over the storage this case gives it (or a getter that throws).
let copy = 0
async function fresh(local) {
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    get: typeof local === 'function' ? local : () => local,
  })
  return import('../app/store.js?copy=' + copy++)
}
const memory = (hooks = {}) => {
  const m = new Map()
  return {
    m,
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => (hooks.setItem ? hooks.setItem(k, v, m) : m.set(k, String(v))),
    removeItem: (k) => m.delete(k),
    get length() {
      return m.size
    },
    key: (i) => [...m.keys()][i] ?? null,
  }
}

test('readable storage passes through', async () => {
  const local = memory()
  const s = await fresh(local)
  s.storage.setItem('a', 1)
  assert.equal(local.m.get('a'), '1')
  assert.equal(s.storage.getItem('a'), '1')
  assert.equal(s.storage.length, 1)
  assert.equal(s.storage.key(0), 'a')
  s.storage.removeItem('a')
  assert.equal(local.m.size, 0)
  assert.equal(s.storageBlocked(), false)
})

test('blocked storage keeps every key in memory, for the whole visit, and says so', async () => {
  const s = await fresh(() => {
    throw Error('blocked')
  })
  assert.equal(s.storageBlocked(), true)
  s.storage.setItem('diamond.draft.3', 'words')
  assert.equal(s.storage.getItem('diamond.draft.3'), 'words')
  assert.deepEqual([s.storage.length, s.storage.key(0)], [1, 'diamond.draft.3'])
  assert.equal(s.storeSave('diamond:last', '4'), true)
  assert.equal(s.storeRead('diamond:last'), '4')
  assert.match(s.STORAGE_WARNING, /unavailable/)
})

test('a full storage refuses a write: it throws, nothing is kept in memory, and memory mode does not start', async () => {
  const local = memory({
    setItem: () => {
      throw Object.assign(Error('full'), { name: 'QuotaExceededError' })
    },
  })
  const s = await fresh(local)
  assert.throws(() => s.storage.setItem('k', 'v'), /full/)
  assert.equal(s.storage.getItem('k'), null)
  assert.equal(s.storeSave('diamond:last', '4'), false)
  assert.equal(s.storageBlocked(), false)
  const toast = { firstChild: null, append: (t) => (toast.text = t.textContent), hidden: true }
  globalThis.document = { getElementById: () => toast, createTextNode: (textContent) => ({ textContent }) }
  try {
    const r = s.state.change((j) => {
      j.lastExportAt = '2026-12-15T09:00:00.000Z'
    })
    assert.equal(await r, false, 'the journal save reports the failure')
    assert.match(toast.text, /Could not save: QuotaExceededError: full\. Export your journal now\./)
  } finally {
    delete globalThis.document
  }
})

test('sync is offered on https and on http://localhost only, while storage is readable', async () => {
  const s = await fresh(memory())
  const at = (href) => {
    globalThis.location = new URL(href)
    return s.syncOffered()
  }
  try {
    assert.equal(at('https://diamond.windupworkshop.com/'), true)
    assert.equal(at('http://localhost:5183/'), true)
    assert.equal(at('file:///Users/me/The%20Diamond%20Sutra.html'), false)
    assert.equal(at('file://localhost/Users/me/The%20Diamond%20Sutra.html'), false)
    assert.equal(at('http://example.com/'), false)
  } finally {
    delete globalThis.location
  }
})

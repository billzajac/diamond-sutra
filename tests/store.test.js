import { test } from 'node:test'
import assert from 'node:assert/strict'

// A fresh copy of the module for each case, over the storage this case gives it.
let copy = 0
async function fresh(storage) {
  globalThis.localStorage = storage
  return import('../app/store.js?copy=' + copy++)
}
const memory = () => {
  const m = new Map()
  return {
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => m.set(k, String(v)),
    removeItem: (k) => m.delete(k),
  }
}

test('draws are kept oldest first, capped at 1,000, and cleared', async () => {
  const s = await fresh(memory())
  s.addDraw(5, '2026-12-15T10:00:00Z')
  assert.deepEqual(s.readDraws(), [{ n: 5, at: '2026-12-15T10:00:00Z' }])
  for (let i = 0; i < 1004; i++) s.addDraw((i % 32) + 1, 'T' + i)
  const draws = s.readDraws()
  assert.equal(draws.length, 1000)
  assert.equal(draws[0].at, 'T4')
  assert.equal(draws.at(-1).at, 'T1003')
  s.clearDraws()
  assert.deepEqual(s.readDraws(), [])
  assert.equal(s.reflectionKey(3), 'diamond:reflection:3')
})

test('a broken value reads as no draws', async () => {
  const storage = memory()
  storage.setItem('diamond:draws', 'not json')
  const s = await fresh(storage)
  assert.deepEqual(s.readDraws(), [])
})

test('blocked storage keeps draws in memory and says so', async () => {
  const s = await fresh({
    getItem() {
      throw Error('blocked')
    },
    setItem() {
      throw Error('blocked')
    },
    removeItem() {
      throw Error('blocked')
    },
  })
  s.addDraw(7, 'now')
  assert.deepEqual(s.readDraws(), [{ n: 7, at: 'now' }])
  assert.equal(s.storageBlocked(), true)
  assert.match(s.STORAGE_WARNING, /unavailable/)
})

test('only whole draws of sections 1 to 32 are read', async () => {
  for (const value of ['{}', 'null', '5']) {
    const storage = memory()
    storage.setItem('diamond:draws', value)
    assert.deepEqual((await fresh(storage)).readDraws(), [], value)
  }
  const storage = memory()
  storage.setItem(
    'diamond:draws',
    JSON.stringify([
      null,
      { n: 99, at: 'a' },
      { n: 2.5, at: 'b' },
      { n: 0, at: 'c' },
      { n: 4 },
      { n: 32, at: 'd' },
    ]),
  )
  assert.deepEqual((await fresh(storage)).readDraws(), [{ n: 32, at: 'd' }])
})

test('an unsaved draw warns, and another tab clearing the store wins over it', async () => {
  const storage = memory()
  let full = true
  const setItem = storage.setItem
  storage.setItem = (k, v) => {
    if (full && k === 'diamond:draws') throw Error('quota')
    setItem(k, v)
  }
  const s = await fresh(storage)
  s.addDraw(9, 'a')
  s.storeSave('diamond:last', '9')
  assert.equal(s.storageBlocked(), true, 'still warns: the draw lives only in memory')
  storage.removeItem('diamond:draws')
  s.forgetUnsaved(null)
  full = false
  s.addDraw(3, 'b')
  assert.deepEqual(s.readDraws(), [{ n: 3, at: 'b' }], 'the cleared draw does not come back')
  assert.equal(s.storageBlocked(), false)
})

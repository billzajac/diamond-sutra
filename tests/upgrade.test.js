import { test } from 'node:test'
import assert from 'node:assert/strict'
import { journalStore as J } from '../app/identity.js'
import { upgradeOld, removeCoveredOld, isOldKey, OLD_TIME } from '../app/upgrade.js'

// A Storage-shaped map. `hooks` can change what one call does (an old tab writing, a full storage).
function memory(init = {}, hooks = {}) {
  const m = new Map(Object.entries(init))
  return {
    m,
    getItem: (k) => (hooks.getItem ? hooks.getItem(k, m) : m.has(k) ? m.get(k) : null),
    setItem: (k, v) => (hooks.setItem ? hooks.setItem(k, v, m) : m.set(k, String(v))),
    removeItem: (k) => m.delete(k),
    get length() {
      return m.size
    },
    key: (i) => [...m.keys()][i] ?? null,
  }
}
const T1 = '2026-12-14T09:00:00.000Z'
const T2 = '2026-12-15T09:00:00.000Z'
const old = (over = {}) => ({
  'diamond:reflection:3': 'The cup and the hand',
  'diamond:reflection:10': 'Let it arise',
  'diamond:draws': JSON.stringify([
    { n: 3, at: T1 },
    { n: 3, at: T1 },
    { n: 7, at: T2 },
  ]),
  'diamond:last': '10',
  ...over,
})
const stored = (s) => JSON.parse(s.m.get(J.KEY))

test('reflections and draws move into the journal, and the old keys go', () => {
  const s = memory(old())
  const r = upgradeOld({ journal: J, storage: s })
  assert.equal(r.added, 5)
  const j = stored(s)
  assert.ok(J.validate(j).ok)
  assert.deepEqual(
    j.entries.map((e) => [e.unit, e.text, e.createdAt, e.updatedAt]),
    [
      [3, 'The cup and the hand', OLD_TIME, OLD_TIME],
      [10, 'Let it arise', OLD_TIME, OLD_TIME],
    ],
    'sorted by section',
  )
  assert.deepEqual(
    j.draws.map((d) => [d.unit, d.at]),
    [
      [3, T1],
      [3, T1],
      [7, T2],
    ],
    'two equal draws stay two',
  )
  assert.equal(new Set(j.draws.map((d) => d.id)).size, 3)
  assert.ok(!s.m.has('diamond:reflection:3') && !s.m.has('diamond:reflection:10') && !s.m.has('diamond:draws'))
  assert.equal(s.m.get('diamond:last'), '10', 'the reading place stays')
  assert.equal(j.lastExportAt, null)
})

test('a second run adds nothing and changes no byte', () => {
  const s = memory(old())
  upgradeOld({ journal: J, storage: s })
  const before = s.m.get(J.KEY)
  for (const [k, v] of Object.entries(old())) s.m.set(k, v) // an old tab writes the same values again
  const r = upgradeOld({ journal: J, storage: s })
  assert.equal(r.added, 0)
  assert.equal(s.m.get(J.KEY), before)
  assert.ok(!s.m.has('diamond:reflection:3'), 'the key goes again')
})

test('the same old data on two devices makes the same ids', () => {
  const a = memory(old())
  const b = memory(old())
  upgradeOld({ journal: J, storage: a })
  upgradeOld({ journal: J, storage: b })
  assert.equal(a.m.get(J.KEY), b.m.get(J.KEY))
})

test('a draw with a bad time or section stays out; its key keeps only the bad draws', () => {
  const bad = [{ n: 5, at: 'yesterday' }, { n: 40, at: T1 }, null]
  const s = memory(old({ 'diamond:draws': JSON.stringify([{ n: 3, at: T1 }, ...bad]) }))
  upgradeOld({ journal: J, storage: s })
  assert.deepEqual(
    stored(s).draws.map((d) => d.unit),
    [3],
  )
  assert.deepEqual(JSON.parse(s.m.get('diamond:draws')), bad, 'the bad draws stay in the old key')
  assert.ok(J.validate(stored(s)).ok, 'the journal still loads')
  // "Use only this account's journal" empties the journal: the good draw must not come back from the old key.
  s.m.set(J.KEY, JSON.stringify(J.empty()))
  assert.equal(upgradeOld({ journal: J, storage: s }).added, 0)
})

test('unreadable draws stay as they are, and the reflections still move', () => {
  for (const value of ['not json', '{"n":3}', '7']) {
    const s = memory(old({ 'diamond:draws': value }))
    const r = upgradeOld({ journal: J, storage: s })
    assert.equal(r.added, 2)
    assert.equal(s.m.get('diamond:draws'), value)
    assert.ok(!s.m.has('diamond:reflection:3'))
  }
})

test('a deleted entry does not come back, and an edit stays', () => {
  const s = memory(old())
  upgradeOld({ journal: J, storage: s })
  const j = stored(s)
  const [cup, arise] = j.entries
  J.remove(j, cup.id, T2)
  J.updateEntry(j, arise.id, 'Let it arise, and go', T2)
  s.m.set(J.KEY, JSON.stringify(j))
  // An old tab still holds the old values and writes them again.
  s.m.set('diamond:reflection:3', 'The cup and the hand')
  s.m.set('diamond:reflection:10', 'Let it arise')
  assert.equal(upgradeOld({ journal: J, storage: s }).added, 0)
  const after = stored(s)
  assert.deepEqual(
    after.entries.map((e) => e.text),
    ['Let it arise, and go'],
  )
  assert.ok(after.tombstones.some((x) => x.id === cup.id))
  assert.ok(!s.m.has('diamond:reflection:3') && !s.m.has('diamond:reflection:10'))
})

test('text an old tab writes after the upgrade becomes one more entry', () => {
  const s = memory(old())
  upgradeOld({ journal: J, storage: s })
  s.m.set('diamond:reflection:3', 'The cup and the hand, and the water')
  assert.equal(upgradeOld({ journal: J, storage: s }).added, 1)
  assert.deepEqual(
    stored(s)
      .entries.filter((e) => e.unit === 3)
      .map((e) => e.text)
      .sort(),
    ['The cup and the hand', 'The cup and the hand, and the water'],
  )
})

test('a key that changes between the read and the removal stays', () => {
  let reads = 0
  const s = memory(old(), {
    getItem: (k, m) => {
      // The second read of section 3 (the check before the removal) finds newer text from an old tab.
      if (k === 'diamond:reflection:3' && ++reads === 2) m.set(k, 'The cup and the hand, again')
      return m.has(k) ? m.get(k) : null
    },
  })
  const r = upgradeOld({ journal: J, storage: s })
  assert.ok(r.kept.includes('diamond:reflection:3'))
  assert.equal(s.m.get('diamond:reflection:3'), 'The cup and the hand, again')
  assert.equal(upgradeOld({ journal: J, storage: s }).added, 1, 'the newer text moves at the next run')
})

test('a save that fails removes nothing', () => {
  const s = memory(old(), {
    setItem: (k, v, m) => {
      if (k === J.KEY) throw Object.assign(Error('full'), { name: 'QuotaExceededError' })
      m.set(k, v)
    },
  })
  const r = upgradeOld({ journal: J, storage: s })
  assert.equal(r.added, 0)
  assert.equal(r.removed.length, 0)
  assert.equal(s.m.get('diamond:reflection:3'), 'The cup and the hand')
})

test('a save that seems to work but does not hold removes nothing', () => {
  const s = memory(old(), { setItem: () => {} })
  upgradeOld({ journal: J, storage: s })
  assert.ok(s.m.has('diamond:reflection:3') && s.m.has('diamond:draws'))
})

test('white space only is no entry; keys outside 1-32 stay untouched', () => {
  const s = memory({ 'diamond:reflection:4': '  \n ', 'diamond:reflection:40': 'not a section', 'diamond:reflection:x': 'y' })
  upgradeOld({ journal: J, storage: s })
  assert.ok(!s.m.has('diamond:reflection:4'))
  assert.equal(s.m.get('diamond:reflection:40'), 'not a section')
  assert.equal(s.m.get('diamond:reflection:x'), 'y')
  assert.ok(!isOldKey('diamond:reflection:0') && !isOldKey('diamond:reflection:33') && isOldKey('diamond:reflection:32'))
})

test('an upgrade that adds items clears the export time; one that adds none keeps it', () => {
  const s = memory(old())
  upgradeOld({ journal: J, storage: s })
  const j = stored(s)
  j.lastExportAt = T2
  s.m.set(J.KEY, JSON.stringify(j))
  s.m.set('diamond:reflection:3', 'The cup and the hand') // an old tab, same text
  upgradeOld({ journal: J, storage: s })
  assert.equal(stored(s).lastExportAt, T2)
  s.m.set('diamond:reflection:5', 'New words')
  upgradeOld({ journal: J, storage: s })
  assert.equal(stored(s).lastExportAt, null)
})

test('the upgrade keeps an entry another tab saved', () => {
  const s = memory(old())
  const j = J.empty()
  J.addEntry(j, { unit: 1, text: 'from another tab' })
  s.m.set(J.KEY, JSON.stringify(j))
  upgradeOld({ journal: J, storage: s })
  assert.ok(stored(s).entries.some((e) => e.text === 'from another tab'))
})

test('removal from this browser takes the old keys the journal held, and keeps the others', () => {
  const s = memory(old())
  upgradeOld({ journal: J, storage: s })
  const held = stored(s)
  for (const [k, v] of Object.entries(old())) s.m.set(k, v) // an old tab wrote them back
  s.m.set('diamond:reflection:5', 'not upgraded yet')
  removeCoveredOld(s, held)
  assert.ok(!s.m.has('diamond:reflection:3') && !s.m.has('diamond:draws'))
  assert.equal(s.m.get('diamond:reflection:5'), 'not upgraded yet')
  assert.equal(s.m.get('diamond:last'), '10')
})

test('while a journal is kept aside, old text goes into the kept journal, not the signed-in one', () => {
  const kept = J.empty()
  J.addEntry(kept, { unit: 1, text: 'kept aside' })
  const s = memory({ ...old(), [J.SNAPSHOT_KEY]: JSON.stringify(kept) })
  s.m.set(J.KEY, JSON.stringify(J.empty()))
  const r = upgradeOld({ journal: J, storage: s })
  assert.equal(r.into, 'kept')
  assert.equal(r.added, 5)
  assert.deepEqual(stored(s).entries, [], 'the signed-in journal gets nothing')
  const snap = JSON.parse(s.m.get(J.SNAPSHOT_KEY))
  assert.deepEqual(snap.entries.map((e) => e.text).sort(), ['Let it arise', 'The cup and the hand', 'kept aside'])
  assert.ok(!s.m.has('diamond:reflection:3'), 'the old key goes once the kept journal holds it')
})

test('a refused save leaves the items for memory, and the keys stay', () => {
  const s = memory(old(), {
    setItem: (k, v, m) => {
      if (k === J.KEY) throw new Error('full')
      m.set(k, String(v))
    },
  })
  const r = upgradeOld({ journal: J, storage: s })
  assert.equal(r.added, 0)
  assert.equal(r.pending.entries.length + r.pending.draws.length, 5)
  assert.ok(s.m.has('diamond:reflection:3') && s.m.has('diamond:draws'))
})

test('removal from this browser keeps the bad draws', () => {
  const bad = { n: 9, at: 'yesterday' }
  const s = memory(old({ 'diamond:draws': JSON.stringify([{ n: 3, at: T1 }, bad]) }))
  upgradeOld({ journal: J, storage: s })
  assert.deepEqual(JSON.parse(s.m.get('diamond:draws')), [bad])
  removeCoveredOld(s, stored(s))
  assert.deepEqual(JSON.parse(s.m.get('diamond:draws')), [bad], 'only bad draws: the key stays')
})

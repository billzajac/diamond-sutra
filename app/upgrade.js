// The upgrade: reflections (diamond:reflection:N, one text per section) and draws (diamond:draws) from before the
// journal move into it, with no loss. No DOM: tests run it in Node. The rules (design, "Data and the upgrade"):
// - Ids are deterministic: the same old text or draw gets the same id on every run and every device.
// - An item whose id the journal already has (also as a deletion) is skipped: a rerun undoes no edit and brings
//   back no deleted entry.
// - A draw with an unreadable time or section stays out of the journal; its key keeps it (also on "Remove it
//   from this browser").
// - While a journal is kept aside ("Use only this account's journal"), the items go into that kept journal.
// - An old key goes only after the journal read back from storage holds each of its items, and only while the key
//   still holds the value that was upgraded (an old tab may have written meanwhile).
// - Text that an old tab writes after the upgrade becomes one more entry at the next run: no text is lost.
import { isUnit } from './identity.js'

// Upgraded entries have no time of their own. One fixed past time makes every run and every device write the same
// entry, and any later edit or deletion wins a merge (journal.js stamps those with the present time).
export const OLD_TIME = '2000-01-01T00:00:00.000Z'
export const DRAWS_KEY = 'diamond:draws'
const REFLECTION = /^diamond:reflection:([1-9]\d?)$/

/** An old key: diamond:draws, or diamond:reflection:N for a section N from 1 to 32. */
export function isOldKey(k) {
  if (k === DRAWS_KEY) return true
  const m = REFLECTION.exec(k ?? '')
  return !!m && isUnit(Number(m[1]))
}

/** Every old key in storage. */
export function oldKeys(storage) {
  const keys = []
  try {
    for (let i = 0; i < storage.length; i++) {
      const k = storage.key(i)
      if (isOldKey(k)) keys.push(k)
    }
  } catch {}
  return keys
}

// cyrb53: a small synchronous string hash (53 bits). Two seeds give 106 bits, as 28 hex digits.
function cyrb53(str, seed) {
  let h1 = 0xdeadbeef ^ seed
  let h2 = 0x41c6ce57 ^ seed
  for (let i = 0; i < str.length; i++) {
    const ch = str.charCodeAt(i)
    h1 = Math.imul(h1 ^ ch, 2654435761)
    h2 = Math.imul(h2 ^ ch, 1597334677)
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909)
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909)
  return 4294967296 * (2097151 & h2) + (h1 >>> 0)
}
export const oldIdHash = (s) =>
  cyrb53(s, 1).toString(16).padStart(14, '0') + cyrb53(s, 2).toString(16).padStart(14, '0')

const two = (n) => String(n).padStart(2, '0')
const goodTime = (at) => typeof at === 'string' && !Number.isNaN(Date.parse(at))

/**
 * What one old key holds: { entries, draws, bad, unreadable }. `bad` are the draws that stay out of the journal.
 * `unreadable`: diamond:draws that is not a JSON list; nothing of it moves, and the key stays as it is.
 */
export function itemsOf(key, value) {
  const out = { entries: [], draws: [], bad: [], unreadable: false }
  if (value == null) return out
  if (key !== DRAWS_KEY) {
    const n = Number(REFLECTION.exec(key)[1])
    // White space only is no reflection.
    if (value.trim())
      out.entries.push({
        id: 'old-r-' + two(n) + '-' + oldIdHash('r|' + n + '|' + value),
        unit: n,
        text: value,
        createdAt: OLD_TIME,
        updatedAt: OLD_TIME,
      })
    return out
  }
  let list
  try {
    list = JSON.parse(value)
  } catch {}
  if (!Array.isArray(list)) {
    out.unreadable = true
    return out
  }
  // Two equal draws (same time, same section) stay two: their place among equal draws is part of the id.
  const seen = new Map()
  for (const d of list) {
    if (!d || typeof d !== 'object' || !isUnit(d.n) || !goodTime(d.at)) {
      out.bad.push(d)
      continue
    }
    const same = d.at + '|' + d.n
    const k = seen.get(same) || 0
    seen.set(same, k + 1)
    out.draws.push({ id: 'old-d-' + oldIdHash('d|' + d.at + '|' + d.n + '|' + k), at: d.at, unit: d.n })
  }
  return out
}

const idsOf = (j) => new Set([...j.entries, ...j.draws, ...j.tombstones].map((x) => x.id))
const read = (storage, k) => {
  try {
    return storage.getItem(k)
  } catch {
    return null
  }
}

/** The journal that "Use only this account's journal" kept aside in this browser, or null. */
function keptOf(journal, storage) {
  try {
    const v = journal.validate(JSON.parse(read(storage, journal.SNAPSHOT_KEY) ?? 'null'))
    return v.ok ? v.journal : null
  } catch {
    return null
  }
}

/**
 * Move the old keys into the journal in storage. Starts from the stored journal (not a tab's memory: another tab
 * may have saved). Returns { added, removed, kept, into, pending }: the number of new items, the old keys removed
 * and kept, where the items went ('journal' or 'kept'), and the items a refused save could not store (for memory).
 * While a journal is kept aside here ("Use only this account's journal"), the items go into that kept journal: old
 * keys are this browser's text from before sync, and they reach the signed-in account only by Restore.
 * Never throws.
 * @param {{ journal: ReturnType<import('./js/core/journal.js').makeJournal>, storage: Storage }} o
 */
export function upgradeOld({ journal, storage }) {
  const result = { added: 0, removed: [], kept: [], into: 'journal', pending: null }
  const keys = oldKeys(storage)
  if (!keys.length) return result
  const live = journal.load(storage)
  const aside = keptOf(journal, storage)
  if (aside) result.into = 'kept'
  const base = aside ?? live
  const known = new Set([...idsOf(live), ...(aside ? idsOf(aside) : [])])
  const plan = keys.map((key) => {
    const value = read(storage, key)
    return { key, value, ...itemsOf(key, value) }
  })
  const add = { entries: [], draws: [] }
  const adding = new Set()
  for (const p of plan)
    for (const kind of ['entries', 'draws'])
      for (const x of p[kind])
        if (!known.has(x.id) && !adding.has(x.id)) {
          adding.add(x.id)
          add[kind].push(x)
        }
  if (adding.size) {
    const merged = journal.merge(base, { ...journal.empty(), ...add })
    // The new items are in no Export yet: the backup line counts them again.
    const candidate = { ...merged, lastExportAt: aside ? merged.lastExportAt : null }
    const saved =
      journal.validate(candidate).ok &&
      (aside ? journal.snapshot(candidate, storage) : journal.save(candidate, storage).ok)
    if (!saved) {
      result.kept = keys
      result.refused = true
      if (!aside) result.pending = add
      return result
    }
    result.added = adding.size
  }
  const kept = aside ? keptOf(journal, storage) : null
  const back = new Set([...idsOf(journal.load(storage)), ...(kept ? idsOf(kept) : [])])
  for (const p of plan) {
    const items = [...p.entries, ...p.draws]
    const held = !p.unreadable && items.every((x) => back.has(x.id))
    // Only while the key still holds what was read: an old tab may have written new text meanwhile.
    if (!held || read(storage, p.key) !== p.value) {
      result.kept.push(p.key)
      continue
    }
    keepOnlyBad(storage, p, result)
  }
  return result
}

/** Remove a key whose items are held; a key with bad draws is written again with only those, and stays. */
function keepOnlyBad(storage, p, result = { removed: [], kept: [] }) {
  try {
    if (p.bad.length) {
      const rest = JSON.stringify(p.bad)
      if (rest !== p.value) storage.setItem(p.key, rest)
      result.kept.push(p.key)
    } else {
      storage.removeItem(p.key)
      result.removed.push(p.key)
    }
  } catch {
    result.kept.push(p.key)
  }
}

/**
 * "Remove it from this browser": remove each old key whose every item is in `held` (the journal this browser held
 * right before the removal, which the server holds). A key with text that is in no journal yet stays, and its text
 * moves into the journal at the next start.
 */
export function removeCoveredOld(storage, held) {
  const ids = idsOf(held)
  for (const key of oldKeys(storage)) {
    const value = read(storage, key)
    const p = { key, value, ...itemsOf(key, value) }
    if (p.unreadable || ![...p.entries, ...p.draws].every((x) => ids.has(x.id))) continue
    if (read(storage, key) === value) keepOnlyBad(storage, p)
  }
}

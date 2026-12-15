// The reader's storage: localStorage when the browser allows it, memory when it does not.
// The portable copy joins every module into one script, so each top-level name here is unique.
const storeFallback = new Map()
// True once a read or a write of localStorage has failed, until a save works again.
let storeBlocked = false
export const STORAGE_WARNING =
  'Storage unavailable. Changes are temporary. Copy your words before closing this page.'
// True while a read has failed, or while any entry lives only in memory: the reader is told so.
export function storageBlocked() {
  return storeBlocked || storeFallback.size > 0
}
// Drops the memory copy of a key (all keys for null) after another tab changed it.
export function forgetUnsaved(k) {
  if (k === null) storeFallback.clear()
  else storeFallback.delete(k)
}
export function reflectionKey(n) {
  return 'diamond:reflection:' + n
}
export function storeRead(k) {
  if (storeFallback.has(k)) return storeFallback.get(k)
  try {
    return localStorage.getItem(k) || ''
  } catch {
    storeBlocked = true
    return ''
  }
}
export function storeSave(k, v) {
  try {
    if (v) localStorage.setItem(k, v)
    else localStorage.removeItem(k)
    storeFallback.delete(k)
    storeBlocked = false
    return true
  } catch {
    storeBlocked = true
    storeFallback.set(k, v)
    return false
  }
}
// The history of draws: [{ n, at }], oldest first, the last 1,000.
const DRAWS_KEY = 'diamond:draws'
const DRAWS_KEPT = 1000
export function readDraws() {
  try {
    const draws = JSON.parse(storeRead(DRAWS_KEY) || '[]')
    if (!Array.isArray(draws)) return []
    return draws
      .filter((d) => Number.isInteger(d?.n) && d.n >= 1 && d.n <= 32 && typeof d.at === 'string')
      .slice(-DRAWS_KEPT)
  } catch {
    return []
  }
}
export function addDraw(n, at = new Date().toISOString()) {
  storeSave(DRAWS_KEY, JSON.stringify([...readDraws(), { n, at }].slice(-DRAWS_KEPT)))
}
export function clearDraws() {
  storeSave(DRAWS_KEY, '')
}

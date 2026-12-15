// The journal store, with no DOM: the browser and the Worker (worker/pack.js) import the same object, so the
// sync server runs the same validate() and merge() as the pages.
import { makeJournal } from './js/core/journal.js'

// A section of the sutra: a whole number from 1 to 32.
export const isUnit = (n) => Number.isInteger(n) && n >= 1 && n <= 32
// A draw is { id, at, unit }: any other field (from an imported file, say) goes.
export const sanitizeDraw = (d) => ({ id: d.id, at: d.at, unit: d.unit })
export const journalStore = makeJournal({ app: 'diamond', isUnit, sanitizeDraw })

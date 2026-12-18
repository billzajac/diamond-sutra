// The book's drawer links: [[shown text|id]] inside the English, notes, questions and chapters.
// One parser for the reader, the journal download and the Library export, so all of them see the same words.
// The portable copy joins every module into one script, so each top-level name here is unique.

const MARKUP = /\[\[([^[\]|]+)\|([^[\]|]+)\]\]/g

/** A link's id that names a place in the book ("p/13/line-world", "practice/before"), not a drawer. */
export const PLACE = /^(p|practice|history|about|four-lines)(\/[\w-]+)*$/

/** Text and links, in order. Anything that is not a whole [[text|id]] stays as literal text. */
export function parseMarkup(s) {
  const parts = []
  let at = 0
  for (const m of s.matchAll(MARKUP)) {
    if (m.index > at) parts.push(s.slice(at, m.index))
    parts.push({ text: m[1], id: m[2] })
    at = m.index + m[0].length
  }
  if (at < s.length) parts.push(s.slice(at))
  return parts
}

/** The words a reader sees, with no markup. */
export function plainText(s) {
  return parseMarkup(s)
    .map((part) => (typeof part === 'string' ? part : part.text))
    .join('')
}

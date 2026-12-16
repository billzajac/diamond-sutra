// The drawers' English words: a drawer's `match` lists words that open it where they appear in the text.
// They are found when the page renders, so the stored text (and its plain-text hash) does not change.
// The portable copy joins every module into one script, so each top-level name here is unique.

const SCOPED_KINDS = ['character', 'word']
const escapeTerm = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
// A word's edges: no letter, mark, digit or hyphen next to it ("anti-gods" is not "gods").
const EDGE = '[\\p{L}\\p{M}\\p{N}\\-\\u2010\\u2011]'

/**
 * A matcher for the glossary: find(text, { zh, seen, skip, inside }) → [string | { text, id }]. `zh` is the
 * section's Chinese when the text belongs to a section, else null. A character or word drawer matches only in a
 * section whose Chinese holds one of its forms (split on " · "); the other drawers match anywhere. When several drawers share a word, a character or word drawer comes first. A drawer in `seen`
 * (or `skip`) is not matched; each one matched is added to `seen`, so a block names a drawer once. A word found in one
 * of the `inside` phrases (links already in the block, such as "perfection of wisdom") is not matched again.
 */
export function termMatcher(glossary) {
  const byWord = new Map() // a word, lowercased → drawer ids, character and word drawers first
  const ids = Object.keys(glossary).sort(
    (a, b) => SCOPED_KINDS.includes(glossary[b].kind) - SCOPED_KINDS.includes(glossary[a].kind),
  )
  for (const id of ids)
    for (const word of glossary[id].match || []) {
      const key = word.toLowerCase()
      byWord.set(key, [...(byWord.get(key) || []), id])
    }
  if (!byWord.size) return (text) => [text]
  const words = [...byWord.keys()].sort((a, b) => b.length - a.length).map(escapeTerm)
  let pattern
  try {
    pattern = new RegExp(`(?<!${EDGE})(?:${words.join('|')})(?!${EDGE})`, 'giu')
  } catch {
    return (text) => [text] // a browser without lookbehind (Safari before 16.4): no underlines, and nothing breaks
  }
  const fits = (id, zh) => {
    const g = glossary[id]
    if (!SCOPED_KINDS.includes(g.kind)) return true
    return zh != null && Boolean(g.zh) && g.zh.split(' · ').some((form) => zh.includes(form))
  }
  // Is the word a whole word of one of the phrases already linked?
  const wordIn = (word, phrases) =>
    phrases.some((p) => new RegExp(`(?<!${EDGE})${escapeTerm(word)}(?!${EDGE})`, 'iu').test(p))
  return (text, { zh = null, seen = new Set(), skip = null, inside = [] } = {}) => {
    const parts = []
    let at = 0
    for (const m of text.matchAll(pattern)) {
      const fit = (byWord.get(m[0].toLowerCase()) || []).filter((x) => x !== skip && fits(x, zh))
      // A word whose drawer was already named in this block stays plain.
      if (!fit.length || fit.some((x) => seen.has(x))) continue
      if (wordIn(m[0], inside)) continue
      const id = fit[0]
      seen.add(id)
      if (m.index > at) parts.push(text.slice(at, m.index))
      parts.push({ text: m[0], id })
      at = m.index + m[0].length
    }
    if (at < text.length) parts.push(text.slice(at))
    return parts
  }
}

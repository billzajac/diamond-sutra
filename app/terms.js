// The drawers' English words: a drawer's `match` lists words that open it where they appear in the text.
// They are found when the page renders, so the stored text (and its plain-text hash) does not change.
// The portable copy joins every module into one script, so each top-level name here is unique.

const SCOPED_KINDS = ['character', 'word']
const escapeTerm = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/**
 * A matcher for the glossary: find(text, { zh, seen, skip }) → [string | { text, id }]. `zh` is the section's
 * Chinese when the text belongs to a section, else null. In a section, a drawer that has `zh` matches only when
 * one of its forms (split on " · ") is in the section's Chinese; outside the sections, a character or word drawer
 * does not match. When several drawers share a word, a character or word drawer comes first. A drawer in `seen`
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
  const pattern = new RegExp(`(?<![\\p{L}\\p{M}\\p{N}])(?:${words.join('|')})(?![\\p{L}\\p{M}\\p{N}])`, 'giu')
  const fits = (id, zh) => {
    const g = glossary[id]
    if (zh == null) return !SCOPED_KINDS.includes(g.kind)
    return !g.zh || g.zh.split(' · ').some((form) => zh.includes(form))
  }
  return (text, { zh = null, seen = new Set(), skip = null, inside = [] } = {}) => {
    const linked = inside.map((p) => p.toLowerCase())
    const parts = []
    let at = 0
    for (const m of text.matchAll(pattern)) {
      const fit = (byWord.get(m[0].toLowerCase()) || []).filter((x) => x !== skip && fits(x, zh))
      // A word whose drawer was already named in this block stays plain.
      if (!fit.length || fit.some((x) => seen.has(x))) continue
      if (linked.some((p) => p.includes(m[0].toLowerCase()))) continue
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

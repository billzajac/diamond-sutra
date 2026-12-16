// The characters of the Chinese: the reading each place in the sutra uses, and the character drawer.
// The column itself is the core's (js/core/column.js); the sound is the core's (js/core/audio.js).
// The portable copy joins every module into one script, so each top-level name here is unique.
import { h } from './js/core/ui.js'
import { sayButton } from './js/core/audio.js'

/**
 * The reading of each place that a word of `readings` covers: Map(at → { py, word, source }). `at` counts the code
 * points of `zh`, as the core column does. Longer words win, and a place keeps the first word that covers it.
 */
export function hereReadings(zh, readings) {
  const text = [...zh]
  const out = new Map()
  const words = [...readings].sort((a, b) => [...b.zh].length - [...a.zh].length)
  for (const w of words) {
    const word = [...w.zh]
    for (let i = 0; i + word.length <= text.length; i++) {
      if (!word.every((c, k) => text[i + k] === c)) continue
      if (word.some((_, k) => out.has(i + k))) continue
      word.forEach((_, k) => out.set(i + k, { py: w.py[k], word: w.zh, source: w.source }))
    }
  }
  return out
}

/** The readings to offer: the one used here first, then the dictionary's. */
export function readingsFirst(entry, here) {
  const list = entry?.py || []
  return here ? [here.py, ...list.filter((py) => py !== here.py)] : list
}

const charLinkList = (c) => {
  const e = encodeURIComponent(c)
  return [
    ['Wiktionary', `https://en.wiktionary.org/wiki/${e}`],
    ['ctext dictionary', `https://ctext.org/dictionary.pl?if=en&char=${e}`],
  ]
}
const zhSpan = (t, cls = 'zh') => h('span', { class: cls, lang: 'zh-Hant' }, t)

/**
 * A character drawer's view for the sheet: { kind, title, nodes }. `entry` is the lexicon's entry (or undefined),
 * `here` the reading at the tapped place (or undefined), `drawers` the drawer links that hold this character.
 */
export function charDrawer(c, entry, here, drawers = []) {
  const readings = readingsFirst(entry, here)
  const nodes = [h('p', { class: 'big-han', lang: 'zh-Hant', 'aria-hidden': 'true' }, c)]
  if (here) {
    nodes.push(h('p', { class: 'here' }, 'Here it reads ', h('b', {}, here.py),
      [...here.word].length > 1 ? [', in ', zhSpan(here.word)] : '', '. ',
      h('a', { class: 'source', href: here.source, target: '_blank', rel: 'noopener' }, 'Source for this reading ↗')))
  }
  if (readings.length) {
    nodes.push(h('p', { class: 'say-row' }, h('span', { class: 'say-label' }, 'Hear it in Mandarin'),
      ...readings.map((py) => sayButton(py, c))))
  }
  const rows = []
  const row = (name, ...value) => rows.push(h('dt', {}, name), h('dd', {}, ...value))
  if (entry?.senses?.length) row('Meanings', entry.senses.join('; '))
  if (entry?.def) row('Dictionary (Unihan)', entry.def)
  if (entry?.parts?.length) row('Parts', ...entry.parts.flatMap((p, i) => [i ? ' + ' : '', zhSpan(p.c), ' ', p.m]))
  if (entry?.shuowen) {
    row('Shuowen Jiezi (c. 100 CE)', zhSpan(entry.shuowen, 'zh-quote'), ...(entry.shuowenEn ? [' ', entry.shuowenEn] : []))
  }
  if (rows.length) nodes.push(h('dl', { class: 'char-facts' }, ...rows))
  if (!entry) nodes.push(h('p', {}, 'This character has no entry yet.'))
  if (drawers.length) nodes.push(h('div', { class: 'appears' }, h('div', { class: 'label' }, 'In the drawers'), ...drawers))
  nodes.push(h('div', { class: 'char-links' }, ...charLinkList(c).map(([name, href]) =>
    h('a', { class: 'source', href, target: '_blank', rel: 'noopener' }, name + ' ↗'))))
  return { kind: 'Character', title: h('span', {}, zhSpan(c), readings.length ? '  ' + readings.join(' · ') : ''), nodes }
}

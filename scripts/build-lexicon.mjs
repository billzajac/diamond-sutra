// The character drawers' data: app/data/lexicon.json, for every character of the sutra.
// In: Unihan readings and definitions (../book-of-changes/sources/raw/unihan/Unihan_Readings.txt, git-ignored there),
// the hand-checked senses, parts and Shuowen lines of the sibling apps' lexicons (../tao-of-power and
// ../book-of-changes app/data/lexicon.json; their prose fields story and gap stay out), and sources/readings.json.
// Out: app/data/lexicon.json { 字: { py, def, senses?, parts?, shuowen?, shuowenEn? } } (the core lexicon shape, which
// the core vendor-audio.py reads) and app/data/readings.json [{ zh, py, source }], the words' readings.
// Run: node scripts/build-lexicon.mjs (then python3 -I ../book-of-changes/scripts/core/vendor-audio.py app).
import { readFileSync, writeFileSync } from 'node:fs'

const read = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8')
const sections = JSON.parse(read('app/data/sections.json'))
const zh = sections.map((s) => s.zh).join('\n')
// Every Han character a reader can tap: the sutra, and the English, notes, drawers, chapters and practices around it.
const pages = ['sections', 'glossary', 'history', 'practice'].map((name) => read(`app/data/${name}.json`)).join('')
const want = [...new Set([...pages].filter((c) => /\p{Script=Han}/u.test(c)))].sort()

const unihan = {}
for (const line of read('../book-of-changes/sources/raw/unihan/Unihan_Readings.txt').split('\n')) {
  const m = line.match(/^U\+([0-9A-F]+)\t(kMandarin|kDefinition|kXHC1983)\t(.*)$/)
  if (m) (unihan[String.fromCodePoint(parseInt(m[1], 16))] ||= {})[m[2]] = m[3]
}
const sibling = (path) => JSON.parse(read(path))
const tao = sibling('../tao-of-power/app/data/lexicon.json')
const yijing = sibling('../book-of-changes/app/data/lexicon.json')
const { words } = JSON.parse(read('sources/readings.json'))
const KEEP = ['senses', 'parts', 'shuowen', 'shuowenEn']
// A sense that names the sibling app's own book is about that book, not this one.
const OTHER_BOOK = /Laozi|Daodejing|Tao Te Ching|Zhuangzi|hexagram|trigram|Book of Changes|Yijing|Wang Bi/i

const chars = {}
for (const c of want) {
  const u = unihan[c]
  if (!u?.kMandarin) throw Error(`${c}: no Unihan reading`)
  // The first reading is Unihan's usual one; then the others the Xiandai Hanyu Cidian lists.
  const py = [...u.kMandarin.split(' '), ...(u.kXHC1983 || '').split(' ').map((x) => x.split(':')[1])]
  for (const w of words) [...w.zh].forEach((ch, i) => { if (ch === c) py.push(w.py[i]) })
  // A character's own reading in the sutra (佛 fó) comes first, also where no word gives the place's reading.
  const own = words.find((w) => w.zh === c)
  if (own) py.unshift(own.py[0])
  const entry = { py: [...new Set(py.filter(Boolean))], def: u.kDefinition || '' }
  const rich = tao[c]?.senses ? tao[c] : yijing[c]?.senses ? yijing[c] : null
  for (const k of KEEP) if (rich?.[k]) entry[k] = rich[k]
  if (entry.senses) entry.senses = entry.senses.filter((sense) => !OTHER_BOOK.test(sense))
  if (entry.senses && !entry.senses.length) delete entry.senses
  if (entry.parts?.some((part) => OTHER_BOOK.test(part.m))) delete entry.parts
  if (OTHER_BOOK.test(entry.shuowenEn || '')) delete entry.shuowenEn
  chars[c] = entry
}
for (const w of words) {
  if (!zh.includes(w.zh)) throw Error(`${w.zh}: not in the sutra`)
  if ([...w.zh].length !== w.py.length) throw Error(`${w.zh}: one reading per character`)
}
writeFileSync(new URL('../app/data/lexicon.json', import.meta.url), JSON.stringify(chars) + '\n')
writeFileSync(new URL('../app/data/readings.json', import.meta.url), JSON.stringify(words) + '\n')
const rich = Object.values(chars).filter((e) => e.senses).length
console.log(`lexicon: ${want.length} characters (${rich} with senses), ${words.length} word readings`)

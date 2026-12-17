// Rebuild the checked-in Library export after changing sections.json.
// Run npm ci and npm run build in ../library first. The reader needs neither model.
import { createHash } from 'node:crypto'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import {
  bytesHash,
  embed,
  loadIndex,
  loadModel,
  MODEL,
  toInt8,
} from '../../library/site/search/core.js'
import {
  chapterHubs,
  DEEP_DIM,
  fnv,
  gateCutoff,
  HUB_DOCS,
  loadDeep,
  QUERY_PREFIX,
  textHash,
  toInt8 as quantize,
} from '../../library/site/search/deep.js'
import { libraryEncoder } from '../../library/scripts/eval/deep-node.mjs'
import { plainText } from '../app/markup.js'
import { VOICES } from '../app/voices.js'

const library = new URL('../../library/', import.meta.url)
const data = new URL('../app/data/', import.meta.url)
const out = new URL('search/', data)
const read = (path) => JSON.parse(readFileSync(new URL(path, library), 'utf8'))
const raw = readFileSync(new URL('sections.json', data))
const sections = JSON.parse(raw)
if (sections.length !== 32 || sections.some((s, i) => s.n !== i + 1))
  throw Error('Expected sections 1–32')

const book = {
  id: 'diamond',
  title: 'The Diamond Sutra',
  origin: 'https://diamond.windupworkshop.com',
}
const plain = (s) => s.replace(/\s+/g, ' ').trim()
// At most 170 characters, cut at a word; a shorter text stays whole (as tao-of-power's build-search.mjs).
const snip = (s, n = 170) => {
  const t = plain(s)
  return t.length > n ? t.slice(0, n).replace(/\s+\S*$/, '') + '…' : t
}
// The Library sees the words a reader sees: drawer markup ([[text|id]]) is removed first.
// A section's note holds its other voice too (the card in the margin), with the voice's name and book.
const voiced = (note, voice) =>
  voice ? note + '\n\n' + VOICES[voice.by].name + ' · ' + VOICES[voice.by].book + '\n\n' + voice.text : note
const entries = sections.flatMap(({ n, title, en, note, voice, question, zh }) => [
  { n, title, type: 'section', body: plainText(en), zh },
  { n, title, type: 'note', body: plainText(voiced(note, voice)) },
  { n, title, type: 'question', body: plainText(question) },
])
const docs = entries.map(({ n, title, type, body }) => ({
  type,
  key: [n, type],
  title,
  snippet: snip(body),
}))
const text = entries.map(({ title, body, zh }) =>
  plain([title, body, zh].join(' '))
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{Mn}/gu, ''),
)

const meta = read(`site/model/${MODEL}.json`)
const model = loadModel(
  meta,
  Uint8Array.from(readFileSync(new URL(`site/model/${MODEL}.bin`, library))).buffer,
)
const { dim } = meta
const count = docs.length
const vecs = new Int8Array(count * dim)
text.forEach((s, i) => vecs.set(toInt8(embed(model, s)), i * dim))
const vecsHash = bytesHash(vecs.buffer)
const sourceHash = createHash('sha256').update(raw).digest('hex')
const ix = { model: MODEL, dim, count, vecsHash, sourceHash, docs, text }
loadIndex(ix, vecs.buffer)

const encoder = await libraryEncoder(fileURLToPath(library))
const deep = new Int8Array(count * DEEP_DIM)
for (const [i, s] of text.entries()) deep.set(quantize(await encoder.encode(s)), i * DEEP_DIM)
const empty = []
for (const q of read('scripts/deep-calibration.json').empty)
  empty.push(await encoder.encode(QUERY_PREFIX + q))
const units = entries.map((s) => s.n)
const vectors = { vecs: deep, units }
const header = {
  v: 1,
  model: read('site/model/bge/manifest.json').model,
  modelSha: encoder.sha256,
  dim: DEEP_DIM,
  count,
  vecsHash,
  textHash: textHash(ix),
  deepHash: fnv(deep.buffer),
  cutoff: gateCutoff(empty, vectors),
  enabled: true,
  hubDocs: HUB_DOCS,
  hub: chapterHubs(vectors),
  units,
}
loadDeep(header, deep.buffer, ix, encoder.sha256)

mkdirSync(out, { recursive: true })
const write = (name, obj) => writeFileSync(new URL(name + '.json', out), JSON.stringify(obj) + '\n')
write('index', ix)
write('library', {
  v: 1,
  book,
  vecsHash,
  labels: { section: 'Section', note: 'Note', question: 'Question' },
  docs: entries.map(({ n, type }) => ({
    href: '#/p/' + n + (type === 'section' ? '' : '/' + type),
    context: 'Section ' + n,
  })),
})
write('excerpts', { v: 1, vecsHash, excerpts: entries.map((s) => s.body) })
write('deep', header)
writeFileSync(new URL('vecs.bin', out), vecs)
writeFileSync(new URL('deep.bin', out), deep)
console.log(`Library search indexed ${count} entries.`)

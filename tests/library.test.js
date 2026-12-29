import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { plainText } from '../app/markup.js'
import { VOICES } from '../app/voices.js'
import { PARALLELS } from '../app/prose.js'
import { indexText, LABELS, libraryEntries, sourceHash } from '../scripts/library-entries.mjs'

// A note with its voice and its Sanskrit parallel, as the Library holds it.
const voiced = (s) =>
  [
    s.note,
    ...(s.voice ? [VOICES[s.voice.by].name + ' · ' + VOICES[s.voice.by].book, s.voice.text] : []),
    ...(PARALLELS[s.n] ? [PARALLELS[s.n]] : []),
  ].join('\n\n')

test('Library search, excerpts and section links match the current text', () => {
  const read = (name) => readFileSync(new URL('../app/data/' + name, import.meta.url))
  const json = (name) => JSON.parse(read('search/' + name + '.json'))
  const sections = JSON.parse(read('sections.json'))
  const ix = json('index'),
    lib = json('library'),
    ex = json('excerpts'),
    deep = json('deep')
  assert.equal(
    ix.sourceHash,
    sourceHash(),
    'Rebuild with npm run library',
  )
  assert.equal(lib.book.origin, 'https://diamond.windupworkshop.com')
  const entries = libraryEntries()
  const inSections = sections.length * 3 // the sections come first
  assert.deepEqual(
    lib.docs.slice(0, inSections).map((d) => d.href),
    sections.flatMap((s) => ['', '/note', '/question'].map((suffix) => '#/p/' + s.n + suffix)),
  )
  assert.deepEqual(
    ex.excerpts.slice(0, inSections),
    sections.flatMap((s) =>
      [s.en, voiced(s), s.question].map(plainText),
    ),
    'the Library shows the words a reader sees, with no drawer markup',
  )
  assert.deepEqual(
    deep.units,
    entries.map((_, i) => (i < inSections ? Math.floor(i / 3) + 1 : 0)),
    'chapter search ranks the sections only',
  )
  assert.deepEqual(ex.excerpts, entries.map((e) => e.body))
  assert.deepEqual(lib.docs, entries.map(({ href, context }) => ({ href, context })))
  assert.deepEqual(lib.labels, LABELS)
  assert.deepEqual(ix.text, entries.map(indexText), 'Rebuild with npm run library')
  assert.deepEqual(
    ix.docs.map(({ key, type, title, names = [] }) => ({ key, type, title, names })),
    entries.map(({ key, type, title, names = [] }) => ({ key, type, title, names })),
  )
  ix.docs.forEach((doc, i) => {
    const whole = ex.excerpts[i].replace(/\s+/g, ' ').trim()
    if (whole.length <= 170) assert.equal(doc.snippet, whole, 'a short text keeps every word')
    else assert.ok(doc.snippet.endsWith('…') && whole.startsWith(doc.snippet.slice(0, -1)))
  })
  // The Library checks the bytes it fetches against these hashes (FNV-1a, 32 bits).
  const fnv = (buf) => {
    let x = 0x811c9dc5
    for (const b of buf) x = Math.imul(x ^ b, 0x01000193) >>> 0
    return x.toString(16).padStart(8, '0')
  }
  assert.equal(fnv(read('search/vecs.bin')), ix.vecsHash, 'vecs.bin is from another build')
  assert.equal(fnv(read('search/deep.bin')), deep.deepHash, 'deep.bin is from another build')
  for (const data of [ex, lib, deep]) assert.equal(data.vecsHash, ix.vecsHash)
  for (const [file, info] of [
    ['vecs', ix],
    ['deep', deep],
  ]) {
    assert.equal(info.count, entries.length)
    assert.equal(read('search/' + file + '.bin').byteLength, info.count * info.dim)
  }
})

test('The Library finds the rest of the book too: Four lines, practices, history and drawers', () => {
  const json = (name) => JSON.parse(readFileSync(new URL('../app/data/' + name + '.json', import.meta.url)))
  const ix = json('search/index')
  const lib = json('search/library')
  const found = (word) => lib.docs.filter((_, i) => ix.text[i].includes(word)).map((d) => d.href)
  assert.ok(found('theseus').includes('#/four-lines/a-ship-of-planks'))
  // Every heading of the page has an entry, and the words of its scene and groups are in it.
  const parts = json('four-lines').parts
  for (const x of parts.flatMap((p) => [p, ...(p.sub || [])]))
    if (x.h) assert.ok(ix.docs.some((d) => d.type === 'four-lines' && d.title === x.h), x.h)
  for (const word of ['andromeda', 'singularity', 'squirrel']) assert.ok(found(word).includes('#/four-lines/where-do-i-end'), word)
  assert.ok(found('only the second step').includes('#/four-lines/every-place-it-appears'))
  assert.ok(ix.docs.find((d) => d.key === 'drawer-four-fruits').names.includes('arhat'))
  const hrefs = new Set(lib.docs.map((d) => d.href))
  assert.equal(hrefs.size, lib.docs.length, 'each entry has its own address')
  for (const p of json('practice')) assert.ok(hrefs.has('#/practice/' + p.id), p.id)
  json('history').forEach((_, i) => assert.ok(hrefs.has('#/history/' + (i + 1))))
  for (const id of Object.keys(json('glossary'))) assert.ok(hrefs.has('#/drawer/' + id), id)
  for (const s of json('sections')) assert.ok(hrefs.has('#/p/' + s.n + '/sanskrit'))
  // The history's side trips and the About page: every event, journey and work of art.
  for (const type of ['timeline', 'routes', 'art']) {
    const all = json(type)
    const got = ix.docs.filter((d) => d.type === (type === 'routes' ? 'route' : type)).length
    assert.equal(got, Object.keys(all).length, type)
  }
  assert.ok(found('sima qian').some((href) => href.startsWith('#/timeline/-2/')))
  assert.ok(found('lu guang').includes('#/map/kumarajiva'))
  for (const id of Object.keys(json('art'))) assert.ok(hrefs.has('#/art/' + id), id)
  assert.ok(found('scholarly review').includes('#/about'))
  assert.ok(found('gilgit').includes('#/about/sanskrit'))
  assert.ok(found('samantapasadika').includes('#/draw/how'))
  assert.ok(found('philosophical entertainer').some((href) => href.endsWith('/voice')))
  assert.ok(found('trisatika').includes('#/p/1/sanskrit') && found('samapta').includes('#/p/32/sanskrit'), 'the title and the ending')
  assert.ok(found('sravastyam').includes('#/p/1/sanskrit'))
  for (const d of ix.docs) assert.ok(LABELS[d.type], d.type)
  assert.ok(!ix.docs.some((d) => /\[\[|\{x\}|undefined/.test(d.snippet)))
})

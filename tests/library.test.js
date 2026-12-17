import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { plainText } from '../app/markup.js'
import { VOICES } from '../app/voices.js'

// A note with its voice, as the Library holds it.
const voiced = (s) =>
  s.voice
    ? [s.note, VOICES[s.voice.by].name + ' · ' + VOICES[s.voice.by].book, s.voice.text].join('\n\n')
    : s.note

test('Library search, excerpts and section links match the current text', () => {
  const read = (name) => readFileSync(new URL('../app/data/' + name, import.meta.url))
  const json = (name) => JSON.parse(read('search/' + name + '.json'))
  const raw = read('sections.json')
  const sections = JSON.parse(raw)
  const ix = json('index'),
    lib = json('library'),
    ex = json('excerpts'),
    deep = json('deep')
  assert.equal(
    ix.sourceHash,
    createHash('sha256').update(raw).digest('hex'),
    'Rebuild with node scripts/build-library.mjs',
  )
  assert.equal(lib.book.origin, 'https://diamond.windupworkshop.com')
  const entries = sections.flatMap((s) => [s, s, s])
  assert.deepEqual(
    lib.docs.map((d) => d.href),
    sections.flatMap((s) => ['', '/note', '/question'].map((suffix) => '#/p/' + s.n + suffix)),
  )
  assert.deepEqual(
    ex.excerpts,
    sections.flatMap((s) =>
      [s.en, voiced(s), s.question].map(plainText),
    ),
    'the Library shows the words a reader sees, with no drawer markup',
  )
  assert.deepEqual(
    deep.units,
    entries.map((s) => s.n),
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

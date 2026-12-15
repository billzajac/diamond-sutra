import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'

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
    sections.flatMap((s) => [s.en, s.note, s.question]),
  )
  assert.deepEqual(
    deep.units,
    entries.map((s) => s.n),
  )
  for (const data of [ex, lib, deep]) assert.equal(data.vecsHash, ix.vecsHash)
  for (const [file, info] of [
    ['vecs', ix],
    ['deep', deep],
  ]) {
    assert.equal(info.count, entries.length)
    assert.equal(read('search/' + file + '.bin').byteLength, info.count * info.dim)
  }
})

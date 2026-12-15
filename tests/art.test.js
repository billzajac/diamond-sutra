import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, statSync } from 'node:fs'

const read = (name) => JSON.parse(readFileSync('app/data/' + name + '.json', 'utf8'))
const art = read('art')
const history = read('history')
const glossary = read('glossary')

// The width and height a JPEG states in its frame header.
function jpegSize(buf) {
  let i = 2
  while (i < buf.length) {
    if (buf[i] !== 0xff) throw Error('not a JPEG marker')
    const marker = buf[i + 1]
    const length = buf.readUInt16BE(i + 2)
    if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker))
      return [buf.readUInt16BE(i + 7), buf.readUInt16BE(i + 5)]
    i += 2 + length
  }
  throw Error('no frame header')
}

const SOURCES =
  /^https:\/\/(commons\.wikimedia\.org\/wiki\/File:|www\.metmuseum\.org\/art\/collection\/search\/|www\.clevelandart\.org\/art\/|www\.artic\.edu\/artworks\/|www\.bl\.uk\/)/

test('every work is public domain or CC0, credited, small, and the size it says', () => {
  assert.ok(Object.keys(art).length >= 10)
  for (const [id, a] of Object.entries(art)) {
    assert.match(a.license, /^(Public domain|CC0)$/, id)
    assert.match(a.source, SOURCES, id)
    for (const k of ['title', 'creator', 'date', 'alt']) assert.ok(a[k], `${id}: ${k}`)
    assert.equal(a.file, 'art/' + id + '.jpg', id)
    const file = 'app/' + a.file
    assert.ok(statSync(file).size <= 260 * 1024, `${id}: over 260 KB`)
    assert.deepEqual(jpegSize(readFileSync(file)), [a.w, a.h], `${id}: width and height`)
  }
})

test('every art id in the chapters and drawers exists', () => {
  for (const h of history) for (const id of h.art || []) assert.ok(art[id], id)
  for (const [term, g] of Object.entries(glossary))
    for (const id of g.art || []) assert.ok(art[id], term + ': ' + id)
})

test('a tiny story is short and names its source', () => {
  for (const [id, a] of Object.entries(art)) {
    if (!a.story) continue
    const words = a.story.split(/\s+/).length
    assert.ok(words >= 15 && words <= 70, `${id}: story has ${words} words`)
    assert.match(a.storySource?.url || '', /^https:\/\//, `${id}: story source`)
    assert.ok(a.storySource.title, `${id}: story source title`)
    assert.ok(!a.story.includes("'"), `${id}: straight apostrophe`)
  }
})

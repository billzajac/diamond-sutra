import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
const read = (path) => JSON.parse(readFileSync(path, 'utf8'))
test('32 ordered readings preserve the Chinese witness', () => {
  const sections = read('app/data/sections.json')
  assert.equal(sections.length, 32)
  assert.deepEqual(
    sections.map((s) => s.zh),
    read('sources/zh.json'),
  )
  sections.forEach((s, i) => {
    assert.equal(s.n, i + 1)
    for (const k of ['title', 'en', 'note', 'question']) assert.ok(s[k].trim())
    assert.match(s.question, /\?$/)
  })
})
test('each history chapter has sources and each bow has a return passage', () => {
  const history = read('app/data/history.json')
  assert.ok(history.length >= 7)
  for (const h of history) {
    assert.ok(h.title && h.body && h.sources.length)
    for (const s of h.sources) assert.ok(s.title && /^https?:/.test(new URL(s.url).protocol))
  }
  const practice = read('app/data/practice.json')
  assert.ok(practice.length >= 3)
  for (const p of practice) assert.ok(p.title && p.body && p.n >= 1 && p.n <= 32)
})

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
  const plates = readFileSync('app/plates.js', 'utf8')
  for (const p of practice) {
    assert.ok(p.title && p.n >= 1 && p.n <= 32, p.id)
    assert.ok(p.body || p.steps?.length, p.id + ' has words')
    if (p.steps) assert.ok(p.steps.length >= 2, p.id + ' has at least two steps')
    assert.match(p.id, /^[a-z][a-z-]*$/, 'ids are words, not numbers')
    assert.ok(plates.includes('  ' + p.plate + ':'), p.id + ' plate ' + p.plate)
    for (const s of p.sources || []) assert.ok(s.title && new URL(s.url).protocol === 'https:')
  }
  assert.equal(new Set(practice.map((p) => p.id)).size, practice.length)
  assert.deepEqual(
    practice.slice(0, 6).map((p) => p.id),
    ['before', 'spiritual', 'after', 'ends', 'here', 'mirror'],
    'the six bows keep their numbers',
  )
  const byId = Object.fromEntries(practice.map((p) => [p.id, p]))
  assert.deepEqual(byId['one-minute'].steps, [
    'Breathe in. Breathe out.',
    'Lower yourself down and touch the earth, or rest a hand on the ground or your knee.',
    'Find something big of the earth to look at: a hill, a cloud, a body of water, or even a tree.',
    'Touching the earth, I am all who came before me, both blood and spirit.',
    'Touching the earth, I am all who come after me.',
  ])
  assert.deepEqual(byId.remembrances.steps, [
    'Breathing in, I see that I am growing old. Breathing out, I can’t step outside growing old.',
    'Breathing in, I see that I will fall ill. Breathing out, I can’t step outside illness.',
    'Breathing in, I see that I will die. Breathing out, I can’t step outside dying.',
    'Breathing in, I see that one day I will part from everyone and everything I love. Breathing out, I can’t step outside that parting.',
    'Breathing in, I see that what I do with my body, my words and my mind is all I truly own. Breathing out, I can’t step outside what my actions bring.',
    'Breathing in, I see what mindfulness is worth. Breathing out, I find peace and joy here, in this moment.',
    'Breathing in, I promise to ease the suffering of someone I love, every day. Breathing out, I promise to bring them joy, every day.',
  ])
})

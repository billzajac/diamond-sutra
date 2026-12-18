import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { plainText } from '../app/markup.js'
import { FOUR_LINES } from '../app/four-lines.js'

const read = (path) => JSON.parse(readFileSync(path, 'utf8'))
const sections = read('app/data/sections.json')
const page = read('app/data/four-lines.json')
const items = page.parts.flatMap((p) => p.groups || []).flatMap((g) => g.items)
const count = (s, part) => s.split(part).length - 1

test('every line on the Four lines page is in its section, word for word', () => {
  assert.ok(items.length >= 30)
  for (const { n, line } of items) {
    assert.ok(sections[n - 1], 'Section ' + n)
    assert.ok(plainText(sections[n - 1].en).includes(line), `Section ${n}: ${line}`)
  }
})

test('the page lists every section whose Chinese takes a name away and gives it back', () => {
  const listed = new Set(items.map((i) => i.n))
  for (const s of sections) if (FOUR_LINES.test(s.zh)) assert.ok(listed.has(s.n), 'Section ' + s.n)
  // And each listed section links back to the page.
  for (const n of listed) assert.match(sections[n - 1].zh, FOUR_LINES, 'Section ' + n)
})

// 以是名字 ("by this name", Section 13) is not the pattern.
test('the English gives 是名 one shape: "That is called X."', () => {
  for (const s of sections) {
    const en = plainText(s.en)
    assert.equal(count(en, 'That is called'), (s.zh.match(/(?<!以)是名/g) || []).length, 'Section ' + s.n)
    assert.doesNotMatch(en, /(^|\. )We call (it|them|this)\b|what he calls|That’s (what we call|called)/, 'Section ' + s.n)
  }
})

test('the four lines are four lines', () => {
  assert.equal(page.verse.split('\n').length, 4)
})

test('the page lists each 是名 of a section once, as its "That is called" line', () => {
  for (const s of sections) {
    const named = (s.zh.match(/(?:^|[^以])是名/g) || []).length
    const lines = items.filter((i) => i.n === s.n).map((i) => i.line)
    assert.equal(new Set(lines).size, lines.length, 'Section ' + s.n + ' lists a line twice')
    assert.equal(lines.reduce((sum, l) => sum + count(l, 'That is called'), 0), named, 'Section ' + s.n)
  }
})

test('the page links only to drawers that exist, and each of its characters is in the lexicon', () => {
  const glossary = read('app/data/glossary.json')
  const lexicon = read('app/data/lexicon.json')
  const bodies = page.parts.flatMap((p) => [p.body, ...(p.groups || []).map((g) => g.body), ...(p.sub || []).map((x) => x.body)])
  const all = [page.verse, ...bodies.filter(Boolean)].join('\n')
  for (const [, id] of all.matchAll(/\[\[[^|\]]+\|([^\]]+)\]\]/g)) assert.ok(Object.hasOwn(glossary, id), id)
  const chars = lexicon
  for (const c of all.match(/\p{Script=Han}/gu) || []) assert.ok(Object.hasOwn(chars, c), c)
})

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { plainText } from '../app/markup.js'
import { FOUR_LINES, lineOf } from '../app/four-lines.js'

const read = (path) => JSON.parse(readFileSync(path, 'utf8'))
const sections = read('app/data/sections.json')
const page = read('app/data/four-lines.json')
const items = page.parts.flatMap((p) => p.groups || []).flatMap((g) => g.items)
const count = (s, part) => s.split(part).length - 1

test('every line on the Four lines page is in its section, word for word', () => {
  assert.ok(items.length >= 30)
  for (const { n, line } of items) {
    assert.ok(sections[n - 1], 'Section ' + n)
    assert.equal(count(plainText(sections[n - 1].en), line), 1, `Section ${n}, once: ${line}`)
  }
})

test('each line has an id of its own in its section, for its address (#/p/N/line-ID)', () => {
  const seen = new Set()
  for (const { n, id } of items) {
    assert.match(id, /^[a-z]+(-[a-z]+)*$/, `Section ${n}: ${id}`)
    assert.ok(!seen.has(n + '/' + id), `Section ${n}: ${id} twice`)
    seen.add(n + '/' + id)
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
  const scenes = page.parts.flatMap((p) => [p, ...(p.sub || [])]).map((x) => x.scene).filter(Boolean)
  for (const sc of scenes) bodies.push(sc.label, sc.how, ...sc.steps.flatMap((x) => [x.line, x.say]), ...sc.back.stops.map((s) => s.say))
  const all = [page.verse, ...bodies.filter(Boolean)].join('\n')
  const practice = read('app/data/practice.json')
  // A link is a drawer, or a place in the book: a line on this page, a section's differences, a meditation.
  const place = (id) => {
    const [type, n, target] = id.split('/')
    if (type === 'practice') return practice.some((p) => p.id === n)
    if (type !== 'p' || !sections[n - 1]) return false
    if (target === 'sanskrit') return !!sections[n - 1].differs
    return target?.startsWith('line-') && lineOf(page, Number(n), target.slice(5)) !== undefined
  }
  for (const [, id] of all.matchAll(/\[\[[^|\]]+\|([^\]]+)\]\]/g))
    assert.ok(Object.hasOwn(glossary, id) || place(id), id)
  const chars = lexicon
  for (const c of all.match(/\p{Script=Han}/gu) || []) assert.ok(Object.hasOwn(chars, c), c)
})

test('where the Chinese and the Sanskrit differ, each note quotes both texts as they are', () => {
  const sanskrit = read('app/data/sanskrit.json').sections
  const noted = sections.filter((s) => s.differs)
  assert.ok(noted.length >= 4)
  for (const s of noted) {
    const d = s.differs
    for (const f of ['body', 'zh', 'zhEn', 'sa', 'saEn']) assert.ok(d[f], `Section ${s.n}: ${f}`)
    assert.ok(s.zh.includes(d.zh), `Section ${s.n}: the Chinese`)
    assert.ok(sanskrit[s.n - 1].includes(d.sa), `Section ${s.n}: the Sanskrit`)
  }
})

test('the scene has the four lines, dozens of named things that say how each comes in, and its stops further back', () => {
  const scenes = page.parts.flatMap((p) => [p, ...(p.sub || [])]).map((x) => x.scene).filter(Boolean)
  assert.equal(scenes.length, 1)
  const [sc] = scenes
  assert.equal(sc.steps.length, 4)
  for (const st of sc.steps) assert.ok(st.line && st.say)
  // The scene's lines are the verse's shape, with "me".
  assert.deepEqual(sc.steps.map((s) => s.line), page.verse.replaceAll('a gift', 'me').split('\n'))
  assert.ok(sc.things.length >= 36)
  for (const t of sc.things) assert.ok(t.label && t.by && Number.isInteger(t.kind) && sc.kinds[t.kind], t.label)
  assert.equal(new Set(sc.things.map((t) => t.label)).size, sc.things.length, 'each name once')
  assert.ok(sc.kinds.every((_, k) => sc.things.some((t) => t.kind === k)), 'each kind has names')
  assert.equal(sc.back.stops[0].name, 'Now')
  for (const s of sc.back.stops) assert.ok(s.name && s.say, s.name)
  // The beginning is drawn as a point: all that we can see now, in a small region. The words say that it was hot and
  // dense everywhere, so the point is not the whole universe.
  assert.match(sc.back.stops.at(-1).say, /everywhere/)
  assert.match(sc.back.stops.at(-1).say, /all that we can see now/)
})

test('the ship has its words and the things a plank is made of', () => {
  const ships = page.parts.flatMap((p) => [p, ...(p.sub || [])]).map((x) => x.ship).filter(Boolean)
  assert.equal(ships.length, 1)
  const [s] = ships
  for (const k of ['label', 'replace', 'all', 'second', 'inside', 'again', 'count', 'sayStart', 'saySome', 'sayDone', 'sayTwo', 'sayInside'])
    assert.ok(s[k], k)
  assert.match(s.count, /\{n\}.*\{all\}/)
  assert.ok(s.plank.length >= 5 && s.plank.length <= 8)
})

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { existsSync, readFileSync } from 'node:fs'
import { PLACE, parseMarkup, plainText } from '../app/markup.js'
import { VOICES, VOICE_ART } from '../app/voices.js'

const read = (name) => JSON.parse(readFileSync('app/data/' + name + '.json', 'utf8'))
const sections = read('sections')
const history = read('history')
const practice = read('practice')
const glossary = read('glossary')
const KINDS = [
  'person',
  'place',
  'idea',
  'word',
  'character',
  'deity',
  'story',
  'text',
  'event',
  'art',
  'language',
]
const words = (s) => s.split(/\s+/).filter(Boolean).length
const links = (s) => parseMarkup(s || '').filter((part) => typeof part !== 'string')

test('markup changes no word the reader sees', () => {
  // The plain text of the English, notes, questions and chapters before any drawer link was added.
  // When the words themselves change on purpose, update this hash (and run npm run library).
  const plain = [
    ...sections.flatMap((s) => [s.en, s.note, s.voice?.text || '', s.question]),
    ...history.map((h) => h.body),
  ]
    .map(plainText)
    .join('\u0000')
  assert.equal(
    createHash('sha256').update(plain).digest('hex'),
    'cef0dc894fbae159c00e1c5decf2f07440eee4b446b1dbf35ca33cbfe44738f6',
  )
})

test('every drawer link names an entry, and sections stay light', () => {
  const fields = [
    ...sections.flatMap((s) => [s.en, s.note, s.voice?.text || '', s.question]),
    ...history.map((h) => h.body),
    ...practice.flatMap((p) => [p.body, p.note, ...(p.steps || [])]),
    ...Object.values(glossary).flatMap((g) => [g.body, g.more]),
  ]
  for (const field of fields)
    for (const { id } of links(field)) assert.ok(glossary[id], 'unknown drawer id: ' + id)
  for (const s of sections) {
    const ids = links(s.en).map((l) => l.id)
    assert.ok(ids.length <= 6, `section ${s.n} has ${ids.length} drawer links`)
    assert.equal(new Set(ids).size, ids.length, `section ${s.n} links one id twice`)
  }
  for (const s of sections) assert.ok(!s.zh.includes('[['), 'the Chinese stays the witness')
})

test('every entry is complete and sourced', () => {
  for (const [id, g] of Object.entries(glossary)) {
    assert.match(id, /^[a-z0-9-]+$/)
    assert.doesNotMatch(id, PLACE, id + ' reads as a place in the book')
    assert.ok(g.title && KINDS.includes(g.kind), id)
    assert.ok(
      g.body && words(plainText(g.body)) <= 90,
      `${id} body has ${words(plainText(g.body))} words`,
    )
    if (g.more) assert.ok(words(plainText(g.more)) <= 250, `${id} more is too long`)
    assert.ok(g.sources?.length, id + ' has a source')
    for (const s of g.sources) assert.ok(s.title && new URL(s.url).protocol === 'https:', id)
    if (g.place) {
      assert.equal(g.kind, 'place', id)
      assert.ok(Math.abs(g.place.lat) <= 90 && Math.abs(g.place.lon) <= 180, id)
    }
    if (['character', 'word'].includes(g.kind)) assert.ok(g.zh, id + ' has its Chinese')
  }
})

test('every drawer can be reached from the book or from another drawer', () => {
  const ids = new Set()
  const scan = (text) => {
    for (const part of parseMarkup(text || '')) if (part.id) ids.add(part.id)
  }
  for (const s of sections)
    for (const f of [s.en, s.note, s.voice?.text, s.question, s.differs?.body, s.differs?.after]) scan(f)
  // The Four lines page links drawers too.
  for (const p of JSON.parse(readFileSync('app/data/four-lines.json', 'utf8')).parts)
    for (const x of [p, ...(p.sub || [])]) scan(x.body)
  for (const c of history) scan(c.body)
  for (const p of practice) for (const f of [p.body, p.note, ...(p.steps || [])]) scan(f)
  for (const e of Object.values(glossary)) {
    scan(e.body)
    scan(e.more)
  }
  // Map routes and timeline events open drawers by id.
  const optional = (name) =>
    existsSync('app/data/' + name + '.json')
      ? JSON.parse(readFileSync('app/data/' + name + '.json', 'utf8'))
      : []
  for (const r of optional('routes'))
    for (const id of [r.who, ...r.stages.flatMap((st) => [st.from, st.to])]) if (id) ids.add(id)
  for (const e of optional('timeline')) if (e.id) ids.add(e.id)
  // Characters and words also open from the chips under a section's Chinese.
  const chips = Object.keys(glossary).filter((id) =>
    sections.some((s) => glossary[id].zh && s.zh.includes(glossary[id].zh)),
  )
  const lost = Object.keys(glossary).filter((id) => !ids.has(id) && !chips.includes(id))
  assert.deepEqual(lost, [])
})

test('each voice in a margin names a known voice and drawing, with https sources', () => {
  for (const s of sections.filter((x) => x.voice)) {
    assert.ok(VOICES[s.voice.by], `section ${s.n} names an unknown voice`)
    assert.ok(VOICE_ART[s.voice.art], `section ${s.n} names an unknown drawing`)
  }
  for (const v of Object.values(VOICES)) {
    assert.ok(v.name && v.dates && v.book && v.about && v.he)
    for (const src of v.sources) assert.match(src.url, /^https:\/\//)
  }
})

test('the Sanskrit has 32 clean sections, with its title, colophon and license', () => {
  const sa = JSON.parse(readFileSync(new URL('../app/data/sanskrit.json', import.meta.url), 'utf8'))
  assert.equal(sa.sections.length, 32)
  for (const [i, text] of sa.sections.entries()) {
    assert.ok(!/vaidya|@/.test(text), `section ${i + 1} keeps a page mark or @`)
    // A verse keeps its own number (Section 26 ends "|| 2 ||"); the section's number goes.
    assert.ok(!text.endsWith('|| ' + (i + 1) + ' ||'), `section ${i + 1} keeps its number`)
  }
  assert.match(sa.title, /^vajracchedikā/)
  assert.match(sa.end, /samāptā/)
  assert.match(sa.sections[0], /^evaṃ mayā śrutam/)
  assert.equal(sa.source.license, 'CC BY-NC-SA 4.0')
})

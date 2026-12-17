// The Chinese column's data and the drawers' English words: lexicon, readings, margin phrases and matches.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { hereReadings, readingsFirst } from '../app/chars.js'
import { termMatcher } from '../app/terms.js'
import { columnModel } from '../app/js/core/column.js'
import { parseMarkup } from '../app/markup.js'

const read = (path) => JSON.parse(readFileSync(path, 'utf8'))
const sections = read('app/data/sections.json')
const glossary = read('app/data/glossary.json')
const lexicon = read('app/data/lexicon.json')
const readings = read('app/data/readings.json')
const isHan = (c) => /\p{Script=Han}/u.test(c)

test('every character a reader can tap has a lexicon entry with a reading', () => {
  const audio = new Set(read('app/audio/index.json'))
  const pages = ['sections', 'glossary', 'history', 'practice'].map((f) => readFileSync(`app/data/${f}.json`, 'utf8')).join('')
  for (const c of new Set([...pages].filter(isHan))) {
    assert.ok(lexicon[c]?.py?.length, c)
    assert.ok(lexicon[c].def || lexicon[c].senses, c + ' has a meaning')
  }
  assert.ok(audio.size > 300)
  for (const e of Object.values(lexicon)) for (const k of Object.keys(e)) assert.ok(['py', 'def', 'senses', 'parts', 'shuowen', 'shuowenEn'].includes(k), k)
})

test('word readings are found in the sutra, one reading per character, each with a source', () => {
  assert.deepEqual(readings, read('sources/readings.json').words, 'npm run lexicon is current')
  const zh = sections.map((s) => s.zh).join('\n')
  for (const w of readings) {
    assert.ok(zh.includes(w.zh), w.zh)
    assert.equal([...w.zh].length, w.py.length, w.zh)
    assert.match(w.source, /^https:\/\//)
    for (const [i, c] of [...w.zh].entries()) assert.ok(lexicon[c].py.includes(w.py[i]), `${c} lists ${w.py[i]}`)
  }
})

test('hereReadings: longer words win, places count code points like the column', () => {
  const zh = '般若波羅蜜\n著衣，般'
  const here = hereReadings(zh, [{ zh: '般若', py: ['bō', 'rě'], source: 's' }, { zh: '著', py: ['zhuó'], source: 's' }])
  assert.equal(here.get(0).py, 'bō')
  assert.equal(here.get(1).word, '般若')
  assert.equal(here.has(9), false, 'a 般 alone keeps the dictionary reading')
  const cells = columnModel(zh).flat(2)
  assert.equal(here.get(cells.find((c) => c.c === '著').at).py, 'zhuó')
  assert.deepEqual(readingsFirst({ py: ['bān', 'bō'] }, { py: 'bō' }), ['bō', 'bān'])
  assert.deepEqual(readingsFirst({ py: ['bān'] }), ['bān'])
  for (const [c, py] of Object.entries({ 佛: 'fó', 地: 'dì', 還: 'huán', 相: 'xiàng', 著: 'zhuó' }))
    assert.equal(lexicon[c].py[0], py, `${c} reads ${py} first, as the sutra does`)
})

test('each section has one margin phrase, found once in its English and outside its drawer links', () => {
  for (const s of sections) {
    assert.ok(s.noteAt?.trim(), `section ${s.n}`)
    assert.equal(s.en.split(s.noteAt).length, 2, `section ${s.n}: once`)
    const at = s.en.indexOf(s.noteAt)
    for (const m of s.en.matchAll(/\[\[[^\]]*\]\]/g))
      assert.ok(at >= m.index + m[0].length || at + s.noteAt.length <= m.index, `section ${s.n}: outside links`)
    assert.ok(!s.noteAt.includes('\n\n'), `section ${s.n}: in one paragraph`)
    // A verse renders line by line (reader.js verseLine), so the phrase and every drawer link stay on one line.
    assert.ok(!s.noteAt.includes('\n'), `section ${s.n}: in one verse line`)
    for (const m of s.en.matchAll(/\[\[[^\]]*\]\]/g)) assert.ok(!m[0].includes('\n'), `section ${s.n}: a link in one line`)
  }
})

test('drawer matches are words; a character or word drawer matches only where the section holds its Chinese', () => {
  for (const [id, g] of Object.entries(glossary))
    for (const word of g.match || []) assert.ok(word.trim() === word && word.length >= 2, `${id}: ${word}`)
  const find = termMatcher(glossary)
  const ids = (text, o) => find(text, o).filter((p) => typeof p !== 'string').map((p) => p.id)
  assert.deepEqual(ids('Let the heart rest, and rest again.', { zh: '心住' }), ['xin', 'zhu'], 'once in a block')
  assert.deepEqual(ids('Let the heart rest.', { zh: '佛' }), [], 'not where the Chinese lacks it')
  assert.deepEqual(ids('Let the heart rest.', { zh: null }), [], 'not outside the sections')
  assert.deepEqual(ids('The Dharma and the dharmas', { zh: '法' }), ['fa'])
  assert.deepEqual(ids('restless remark', { zh: '住相' }), [], 'whole words only')
  assert.deepEqual(ids('Huineng met Hongren.', { zh: null }), ['huineng', 'hongren'])
  assert.deepEqual(ids('a raft', { zh: '筏' }), ['fa-raft'], 'the character drawer first')
  assert.deepEqual(ids('a raft', { zh: null }), ['raft'])
  assert.deepEqual(ids('Huineng', { zh: null, skip: 'huineng' }), [], 'a drawer does not link to itself')
  assert.deepEqual(ids('no perfection of wisdom', { zh: '般若波羅蜜', inside: ['Perfection of Wisdom'] }), [], 'inside a link')
  assert.deepEqual(ids('Chan teachers', { zh: null, inside: ['Chang’an'] }), ['chan'], 'a whole word of a link, not a part')
  assert.deepEqual(ids('titans or anti-gods', { zh: null }), [], 'a hyphen is part of the word')
  assert.deepEqual(ids('great merit', { zh: '功德' }), ['merit'], 'an idea drawer matches in any section')
  assert.deepEqual(ids('like a dream', { zh: '如夢幻泡影' }), ['menghuan'], '"like" is not a drawer word')
  const seen = new Set(['tathagata'])
  assert.deepEqual(ids('the Tathāgata’s words', { zh: '如來', seen }), [], 'a block names a drawer once')
  assert.deepEqual(ids('the Tathāgata’s words', { zh: '如來' }), ['tathagata'], 'a closing apostrophe is a boundary')
})

test('the English of every section keeps its words when the matches are applied', () => {
  const find = termMatcher(glossary)
  for (const s of sections) {
    const plain = parseMarkup(s.en).map((p) => (typeof p === 'string' ? p : p.text)).join('')
    const again = find(plain, { zh: s.zh }).map((p) => (typeof p === 'string' ? p : p.text)).join('')
    assert.equal(again, plain, `section ${s.n}`)
  }
})

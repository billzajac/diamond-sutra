import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { yearText, centuryOf } from '../app/time.js'

test('yearText writes years the way a reader says them', () => {
  assert.equal(yearText(-480, -400, true), 'c. 480–400 BCE')
  assert.equal(yearText(402), '402')
  assert.equal(yearText(-5), '5 BCE')
  assert.equal(yearText(-5, 30), '5 BCE–30 CE')
  assert.equal(yearText(1900, 1908), '1900–1908')
  assert.equal(yearText(868, 868, true), 'c. 868')
})

test('centuries read the usual way', async () => {
  const { centuryOf, centuryText } = await import('../app/time.js')
  assert.equal(centuryText(centuryOf(-551)), '6th century BCE')
  assert.equal(centuryText(centuryOf(-5)), '1st century BCE')
  assert.equal(centuryText(centuryOf(100)), '1st century')
  assert.equal(centuryText(centuryOf(402)), '5th century')
  assert.equal(centuryText(centuryOf(868)), '9th century')
  assert.equal(centuryText(centuryOf(1907)), '20th century')
  assert.equal(centuryText(centuryOf(2022)), '21st century')
  assert.equal(centuryText(centuryOf(1111)), '12th century')
})

test('the timeline: known lanes, short sentences, real sources, drawers that exist', () => {
  const read = (name) => JSON.parse(readFileSync('app/data/' + name + '.json', 'utf8'))
  const timeline = read('timeline')
  const glossary = read('glossary')
  const history = read('history')
  assert.ok(timeline.length >= 50)
  for (const [i, e] of timeline.entries()) {
    assert.ok(['india', 'china', 'asia', 'world'].includes(e.region), e.text)
    assert.ok(Number.isInteger(e.from) && (e.to === undefined || e.to >= e.from), e.text)
    assert.ok(e.text.split(/\s+/).length <= 26, e.text)
    assert.ok(e.sources.length && e.sources.every((s) => /^https:\/\//.test(s.url)), e.text)
    if (e.id) assert.ok(glossary[e.id], e.id)
    if (e.chapter) assert.ok(history[e.chapter - 1], e.text)
    if (i) assert.ok(timeline[i - 1].from <= e.from, 'sorted: ' + e.text)
  }
  // Each chapter's years hold at least one event in every lane.
  for (const [i, h] of history.entries()) {
    const [from, to] = h.era
    const here = timeline.filter((e) => e.from <= to && (e.to ?? e.from) >= from)
    for (const lane of ['india', 'china', 'asia', 'world'])
      assert.ok(
        here.some((e) => e.region === lane),
        `chapter ${i + 1} has no ${lane}`,
      )
  }
})

test('no year 0, and every chapter era reaches a century with events', () => {
  const history = JSON.parse(readFileSync(new URL('../app/data/history.json', import.meta.url)))
  const timeline = JSON.parse(readFileSync(new URL('../app/data/timeline.json', import.meta.url)))
  const centuries = new Set(timeline.map((e) => centuryOf(e.from)))
  for (const e of timeline) assert.ok(e.from !== 0 && e.to !== 0, 'year 0 in ' + e.text)
  history.forEach((h, i) => {
    if (!h.era) return
    assert.ok(!h.era.includes(0), 'chapter ' + (i + 1) + ' uses year 0')
    const [a, b] = h.era.map(centuryOf)
    assert.ok(
      [...centuries].some((c) => c >= a && c <= b),
      'chapter ' + (i + 1) + ' has no century to pin to',
    )
  })
})

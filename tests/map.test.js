import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, statSync } from 'node:fs'
import { project, viewFor, mapSpot } from '../app/map.js'

const map = JSON.parse(readFileSync('app/data/map.json', 'utf8'))
const glossary = JSON.parse(readFileSync('app/data/glossary.json', 'utf8'))

test('map.json holds two views and stays small', () => {
  assert.ok(statSync('app/data/map.json').size <= 150 * 1024)
  for (const name of ['asia', 'world']) {
    const v = map.views[name]
    assert.ok(v.land.startsWith('M') && v.width > 0 && v.height > 0, name)
    assert.ok(v.rivers.length >= 5, name)
  }
})

test('project puts the window corners at the corners of the drawing', () => {
  for (const v of Object.values(map.views)) {
    const [w0, e0, s0, n0] = v.window
    assert.deepEqual(project(v, w0, n0), [0, 0])
    const [x, y] = project(v, e0, s0)
    assert.ok(Math.abs(x - v.width) < 0.1 && Math.abs(y - v.height) < 0.1)
  }
  assert.deepEqual(mapSpot(map, 'asia', map.views.asia.window[0], map.views.asia.window[3]), [0, 0])
})

test('viewFor picks Asia for the Silk Road and the wide view for Europe', () => {
  const at = (id) => glossary[id].place
  assert.equal(viewFor(map, [at('kucha'), at('changan')]), 'asia')
  assert.equal(viewFor(map, [at('plum-village')]), 'world')
})

test('every route stage joins drawer places, with a certainty, a year and a source', () => {
  const routes = JSON.parse(readFileSync('app/data/routes.json', 'utf8'))
  for (const r of routes) {
    assert.ok(r.id && r.title && (!r.who || glossary[r.who]), r.id)
    for (const st of r.stages) {
      for (const end of [st.from, st.to])
        assert.ok(end === null || glossary[end]?.place, `${r.id}: ${end} is not a place drawer`)
      assert.ok(st.from || st.to, r.id)
      assert.ok(['known', 'likely', 'unknown'].includes(st.certainty), r.id)
      assert.ok(Array.isArray(st.year) && st.year.every(Number.isInteger), r.id)
      assert.ok(st.text && /^https:\/\//.test(st.source.url), r.id)
    }
  }
})

import { JSDOM } from 'jsdom'
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { portable } from '../scripts/portable.mjs'
test('read, navigate, return and write with and without storage', async (t) => {
  const dom = new JSDOM(portable(), {
    url: 'https://diamond.windupworkshop.com/',
    runScripts: 'dangerously',
    beforeParse(w) {
      w.scrollTo = (_, y) => {
        w.scrollY = y
      }
      w.HTMLElement.prototype.scrollIntoView = () => {}
      w.HTMLCanvasElement.prototype.getContext = () =>
        new Proxy(
          {
            createLinearGradient() {
              return { addColorStop() {} }
            },
          },
          { get: (o, k) => o[k] || (() => {}) },
        )
    },
  })
  t.after(() => dom.window.close())
  const w = dom.window,
    d = w.document,
    go = (hash) => {
      w.history.pushState(null, '', hash)
      w.dispatchEvent(new w.Event('hashchange'))
    }
  assert.equal(d.querySelectorAll('.list a').length, 32)
  for (const [type, count] of [
    ['p', 32],
    ['history', 12],
    ['practice', 6],
  ])
    for (let i = 1; i <= count; i++) {
      go('#/' + type + '/' + i)
      assert.ok(d.querySelector('article h1'))
      assert.ok(d.querySelectorAll('article p').length >= 1)
      if (type === 'p') assert.ok(d.querySelector('.chinese').textContent)
    }
  go('#/p/3')
  const note = d.querySelector('textarea')
  note.value = '<b>hello</b>'
  note.dispatchEvent(new w.Event('input'))
  go('#/journal')
  assert.equal(d.querySelector('.entry').textContent, note.value)
  assert.equal(d.querySelector('b'), null)
  go('#/all')
  assert.equal(d.querySelectorAll('.chapter').length, 32)
  go('#/p/3')
  assert.equal(d.querySelector('textarea').value, note.value)
  assert.equal(d.title, '03 · Every last one of us · The Diamond Sutra')
  w.localStorage.setItem('diamond:reflection:3', 'from another tab')
  w.dispatchEvent(new w.StorageEvent('storage', { key: 'diamond:reflection:3' }))
  assert.equal(d.querySelector('textarea').value, 'from another tab')
  Object.defineProperty(w, 'localStorage', {
    get() {
      throw Error('blocked')
    },
  })
  go('#/p/1')
  assert.match(d.querySelector('small').textContent, /unavailable/, 'told before typing')
  d.querySelector('textarea').value = 'keep'
  d.querySelector('textarea').dispatchEvent(new w.Event('input'))
  assert.match(d.querySelector('small').textContent, /unavailable/)
  go('#/journal')
  assert.equal(d.querySelector('.entry').textContent, 'keep')
  go('#/p/99')
  assert.equal(d.querySelector('h1').textContent, 'Page not found')
  assert.match(d.querySelector('body').textContent, /Page not found/)
  go('#/p/1')
  assert.match(d.querySelector('small').textContent, /unavailable/)
  go('#/journal')
  assert.match(d.querySelector('main').textContent, /unavailable/)
  go('#/p/7/note')
  assert.ok(d.querySelectorAll('details')[1].open)
  go('#/p/7/question')
  assert.equal(d.activeElement.className, 'reflection')
  go('#/all')
  d.querySelector('details').open = true
  w.scrollTo(0, 1234)
  w.dispatchEvent(new w.Event('scroll'))
  go('#/p/2')
  await new Promise((resolve) => {
    w.addEventListener('hashchange', resolve, { once: true })
    w.history.back()
  })
  assert.ok(d.querySelector('details').open)
  assert.equal(w.scrollY, 1234)
})
test('a reload or a discarded tab returns to the same place', async (t) => {
  const open = (state) =>
    new JSDOM(portable(), {
      url: 'https://diamond.windupworkshop.com/#/p/2',
      runScripts: 'dangerously',
      beforeParse(w) {
        w.scrollTo = (_, y) => {
          w.scrollY = y
        }
        w.HTMLElement.prototype.scrollIntoView = () => {}
        w.HTMLCanvasElement.prototype.getContext = () =>
          new Proxy(
            { createLinearGradient: () => ({ addColorStop() {} }) },
            { get: (o, k) => o[k] || (() => {}) },
          )
        if (state) w.history.replaceState(state, '')
      },
    })
  const first = open()
  t.after(() => first.window.close())
  const w = first.window
  w.addEventListener('click', (event) => event.preventDefault())
  w.document.querySelector('details').open = true
  w.document.querySelector('main').dispatchEvent(new w.Event('toggle'))
  w.scrollTo(0, 640)
  w.dispatchEvent(new w.Event('scroll'))
  w.document
    .querySelector('nav.steps a')
    .dispatchEvent(new w.MouseEvent('click', { bubbles: true }))
  const saved = w.history.state
  assert.equal(saved.y, 640)
  assert.equal(saved.open[0], true)
  const again = open(saved)
  t.after(() => again.window.close())
  assert.equal(again.window.scrollY, 640)
  assert.ok(again.window.document.querySelector('details').open)
})

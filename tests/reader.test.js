import { JSDOM } from 'jsdom'
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { readFileSync } from 'node:fs'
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
      assert.equal(d.querySelectorAll('nav.steps').length, 1)
      if (type === 'p') {
        assert.ok(d.querySelector('.chinese').textContent)
        assert.ok(d.querySelector('article > details + nav.steps + .reflection'))
        const [previous, next] = d.querySelectorAll('nav.steps a')
        assert.equal(previous.hash, i === 1 ? '#/contents' : '#/p/' + (i - 1))
        assert.equal(next.hash, i === count ? '#/contents' : '#/p/' + (i + 1))
      }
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
  assert.equal(d.querySelector('nav.steps'), null)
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
  const box = d.querySelector('textarea')
  assert.equal(box.closest('label'), null, 'the question is not a <label>, so it can hold links')
  const question = d.getElementById(box.getAttribute('aria-labelledby'))
  assert.equal(
    question.textContent,
    JSON.parse(readFileSync('app/data/sections.json', 'utf8'))[6].question,
  )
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
test('a save that waits keeps its own visit after a navigation, and a focused editor takes newer text', async (t) => {
  const open = (state, place) =>
    new JSDOM(portable(), {
      url: 'https://diamond.windupworkshop.com/#/p/2',
      runScripts: 'dangerously',
      beforeParse(w) {
        w.scrollTo = (_, y) => {
          w.scrollY = y
        }
        w.HTMLElement.prototype.scrollIntoView = () => {}
        w.HTMLCanvasElement.prototype.getContext = () => null
        if (state) w.history.replaceState(state, '')
        if (place) w.sessionStorage.setItem('diamond:place:' + state.visit, JSON.stringify(place))
      },
    })
  const first = open()
  t.after(() => first.window.close())
  const w = first.window
  const token = w.history.state.visit
  w.scrollTo(0, 640)
  w.dispatchEvent(new w.Event('scroll'))
  // No click: the reader leaves before the 300 ms save runs.
  w.history.pushState(null, '', '#/p/3')
  w.dispatchEvent(new w.Event('hashchange'))
  assert.equal(JSON.parse(w.sessionStorage.getItem('diamond:place:' + token)).y, 640)
  const note = w.document.querySelector('textarea')
  note.focus()
  note.value = 'mine'
  note.dispatchEvent(new w.Event('input'))
  w.localStorage.setItem('diamond:reflection:3', 'from the other window')
  w.dispatchEvent(new w.StorageEvent('storage', { key: 'diamond:reflection:3' }))
  assert.equal(note.value, 'from the other window')
  // A discarded tab: history.state has only the token; the place comes from sessionStorage.
  const again = open({ visit: token }, { y: 640, open: [] })
  t.after(() => again.window.close())
  assert.equal(again.window.scrollY, 640)
})

// A book in jsdom at url, with stubs a browser would have. setup(w) runs before the scripts.
function openBook(url, setup = () => {}) {
  return new JSDOM(portable(), {
    url,
    runScripts: 'dangerously',
    beforeParse(w) {
      w.scrollTo = (_, y) => {
        w.scrollY = y
      }
      w.HTMLElement.prototype.scrollIntoView = () => {}
      w.HTMLCanvasElement.prototype.getContext = () => null
      setup(w)
    },
  })
}
// Waits for a condition (Back and its render are asynchronous), up to two seconds.
const until = async (check) => {
  for (let i = 0; i < 200 && !check(); i++) await new Promise((resolve) => setTimeout(resolve, 10))
}
const goTo = (w, hash) => {
  w.history.pushState(null, '', hash)
  w.dispatchEvent(new w.Event('hashchange'))
}

test('journal lists draws, clears them, and downloads them', async (t) => {
  const blobs = []
  const dom = openBook('https://diamond.windupworkshop.com/#/journal', (w) => {
    w.localStorage.setItem(
      'diamond:draws',
      JSON.stringify([
        { n: 3, at: '2026-12-14T09:00:00Z' },
        { n: 10, at: '2026-12-15T09:00:00Z' },
      ]),
    )
    w.URL.createObjectURL = (blob) => (blobs.push(blob), 'blob:x')
    w.URL.revokeObjectURL = () => {}
  })
  t.after(() => dom.window.close())
  const w = dom.window,
    d = w.document
  assert.ok([...d.querySelectorAll('h2')].some((h) => h.textContent === 'My draws'))
  const rows = d.querySelectorAll('.draw-entry')
  assert.equal(rows.length, 2)
  assert.ok(rows[0].querySelector('a').href.endsWith('#/p/10'))
  assert.match(rows[0].textContent, /10/)
  assert.match(rows[0].textContent, /Let the heart arise/)
  const download = [...d.querySelectorAll('button')].find(
    (b) => b.textContent === 'Download journal',
  )
  assert.ok(download, 'draws alone can be downloaded')
  download.click()
  const words = await blobs[0].text()
  assert.match(words, /My draws/)
  assert.match(words, /\d{4}-\d\d-\d\d {2}10\. Let the heart arise/)
  const clear = () =>
    [...d.querySelectorAll('button')].find((b) => b.textContent === 'Clear draw history').click()
  w.confirm = () => false
  clear()
  assert.equal(d.querySelectorAll('.draw-entry').length, 2)
  w.confirm = () => true
  clear()
  assert.equal(d.querySelectorAll('.draw-entry').length, 0)
  // Another tab draws: the open Journal shows it.
  w.localStorage.setItem('diamond:draws', JSON.stringify([{ n: 1, at: '2026-12-15T11:00:00Z' }]))
  w.dispatchEvent(new w.StorageEvent('storage', { key: 'diamond:draws' }))
  assert.equal(d.querySelectorAll('.draw-entry').length, 1)
})

test('draw from the cover, record it, and come back to the result', async (t) => {
  const dom = openBook('https://diamond.windupworkshop.com/#/', (w) => {
    Object.defineProperty(w.crypto, 'getRandomValues', {
      value: (a) => {
        a[0] = 9
        return a
      },
    })
  })
  t.after(() => dom.window.close())
  const w = dom.window,
    d = w.document
  const linkTo = (text) =>
    [...d.querySelectorAll('main a')].find((a) => a.textContent.includes(text))
  assert.ok(linkTo('Begin reading').href.endsWith('#/p/1'))
  assert.ok(linkTo('Draw a section').href.endsWith('#/draw'))
  goTo(w, '#/draw')
  const draw = d.querySelector('button.draw-go')
  draw.click()
  draw.click()
  const draws = JSON.parse(w.localStorage.getItem('diamond:draws'))
  assert.equal(draws.length, 1)
  assert.equal(draws[0].n, 10)
  const main = d.querySelector('main')
  assert.match(main.textContent, /Section 10/)
  assert.match(main.textContent, /Let the heart arise/)
  assert.ok(linkTo('Read section 10').href.endsWith('#/p/10'))
  assert.equal(w.history.state.drawn, 10)
  goTo(w, '#/p/10')
  await new Promise((resolve) => {
    w.addEventListener('hashchange', resolve, { once: true })
    w.history.back()
  })
  assert.match(main.textContent, /Section 10/)
  assert.equal(
    JSON.parse(w.localStorage.getItem('diamond:draws')).length,
    1,
    'Back draws nothing new',
  )
  goTo(w, '#/')
  assert.match(d.querySelector('.recent').textContent, /10 · Let the heart arise/)
  goTo(w, '#/draw/how')
  assert.equal(d.querySelector('h1').textContent, 'How the draw works')
  assert.match(main.textContent, /one chance in thirty-two/)
  assert.match(main.textContent, /in order of seniority/)
  const sources = [...main.querySelectorAll('a.source')].map((a) => a.href)
  assert.ok(sources.includes('https://epitaka.org/en/book/Sp-iv/sal%C4%81kabhattakath%C4%81-450'))
})

test('a second tap during the animation draws nothing more', async (t) => {
  let finish
  const dom = openBook('https://diamond.windupworkshop.com/#/draw', (w) => {
    w.Element.prototype.animate = () => ({ finished: new Promise((resolve) => (finish = resolve)) })
  })
  t.after(() => dom.window.close())
  const w = dom.window,
    d = w.document
  const draw = d.querySelector('button.draw-go')
  draw.click()
  draw.click()
  assert.equal(JSON.parse(w.localStorage.getItem('diamond:draws')).length, 1)
  assert.equal(d.querySelector('.draw-result').textContent, '', 'no result while the ticket rises')
  finish()
  await new Promise((resolve) => setTimeout(resolve))
  assert.match(d.querySelector('.draw-result').textContent, /Section/)
  assert.ok(draw.hidden)
})

test('practices open by id or old number, and the short ones go one breath at a time', async (t) => {
  const dom = openBook('https://diamond.windupworkshop.com/#/practice')
  t.after(() => dom.window.close())
  const w = dom.window,
    d = w.document
  const h2s = [...d.querySelectorAll('main h2')].map((h) => h.textContent)
  assert.deepEqual(h2s, ['Short practices', 'Six bows'])
  const firstList = d.querySelector('main .list')
  assert.deepEqual(
    [...firstList.querySelectorAll('a')].map((a) => a.hash),
    ['#/practice/one-minute', '#/practice/remembrances', '#/practice/phone'],
  )
  assert.doesNotMatch(d.querySelector('main').textContent, /Six invitations/)
  for (const hash of ['#/practice/6', '#/practice/mirror']) {
    goTo(w, hash)
    assert.equal(d.querySelector('h1').textContent, 'Cleaning the mirror')
  }
  goTo(w, '#/history/8')
  assert.ok([...d.querySelectorAll('a')].some((a) => a.hash === '#/practice/mirror'))
  goTo(w, '#/practice/nothing')
  assert.equal(d.querySelector('h1').textContent, 'Page not found')
  goTo(w, '#/p/3')
  assert.equal(
    [...d.querySelectorAll('article a')].filter((a) => a.hash === '#/practice/one-minute').length,
    1,
    'section 3 links the one-minute practice once',
  )
  const margin = [...d.querySelectorAll('details a')].map((a) => a.hash)
  assert.ok(margin.includes('#/practice/here') && margin.includes('#/practice/one-minute'))
  goTo(w, '#/p/4')
  const last = [...d.querySelectorAll('article a')].find((a) => /one minute/.test(a.textContent))
  assert.equal(last.hash, '#/practice/one-minute')
  goTo(w, '#/all')
  assert.equal(
    [...d.querySelectorAll('main a')].filter((a) =>
      a.textContent.startsWith('Touch the earth · one minute'),
    ).length,
    0,
    'not repeated 32 times in the continuous reading',
  )
  goTo(w, '#/practice/remembrances')
  const shown = () => [...d.querySelectorAll('.breaths li')].filter((li) => !li.hidden)
  assert.equal(shown().length, 1)
  assert.match(shown()[0].textContent, /growing old/)
  const next = [...d.querySelectorAll('button')].find((b) => b.textContent === 'Next breath')
  for (let i = 2; i <= 7; i++) {
    next.click()
    assert.equal(shown().length, i)
  }
  assert.ok(next.hidden, 'no next breath after the seventh')
  assert.equal(w.history.state.breaths, 7)
  goTo(w, '#/p/32')
  await new Promise((resolve) => {
    w.addEventListener('hashchange', resolve, { once: true })
    w.history.back()
  })
  assert.equal(shown().length, 7, 'Back returns to every breath shown')
  assert.match(d.querySelector('main').textContent, /AN 5\.57/)
  assert.ok(
    [...d.querySelectorAll('a')].some(
      (a) => a.href === 'https://www.dhammatalks.org/suttas/AN/AN5_57.html',
    ),
  )
  goTo(w, '#/practice/one-minute')
  ;[...d.querySelectorAll('button')].find((b) => b.textContent === 'Show all').click()
  assert.equal(shown().length, 5)
  assert.ok(d.querySelector('article svg path').getAttribute('d').length > 20, 'a plate is drawn')
})

test('the draw page warns when storage is blocked; the cover forgets cleared draws', async (t) => {
  const dom = openBook('https://diamond.windupworkshop.com/#/')
  t.after(() => dom.window.close())
  const w = dom.window,
    d = w.document
  w.localStorage.setItem('diamond:draws', JSON.stringify([{ n: 5, at: '2026-12-15T09:00:00Z' }]))
  w.dispatchEvent(new w.StorageEvent('storage', { key: 'diamond:draws' }))
  const link = d.querySelector('.recent a')
  assert.match(link.textContent, /05/)
  link.focus()
  w.localStorage.setItem('diamond:draws', JSON.stringify([{ n: 6, at: '2026-12-15T10:00:00Z' }]))
  w.dispatchEvent(new w.StorageEvent('storage', { key: 'diamond:draws' }))
  assert.match(d.querySelector('.recent').textContent, /06/)
  assert.ok(d.querySelector('.intro a'), 'the rest of the cover stays')
  w.localStorage.clear()
  w.dispatchEvent(new w.StorageEvent('storage', { key: null }))
  assert.ok(d.querySelector('.recent').hidden)
  const blocked = () => {
    throw Error('blocked')
  }
  Object.defineProperty(w, 'localStorage', {
    get: () => ({ getItem: blocked, setItem: blocked, removeItem: blocked }),
  })
  goTo(w, '#/draw')
  d.querySelector('button.draw-go').click()
  assert.match(d.querySelector('main').textContent, /Storage unavailable/)
  assert.match(d.querySelector('.draw-result').textContent, /Section/)
})

test('a drawer is one history entry: open, go deeper, Back closes it all, links leave cleanly', async (t) => {
  const glossary = {
    huineng: {
      title: 'Huineng',
      kind: 'person',
      body: 'He sold firewood. He met [[Hongren|hongren]].',
      sources: [{ title: 'S', url: 'https://example.org/' }],
    },
    hongren: {
      title: 'Hongren',
      kind: 'person',
      body: 'A teacher at Huangmei.',
      sources: [{ title: 'S', url: 'https://example.org/' }],
    },
  }
  const dom = openBook('https://diamond.windupworkshop.com/#/p/1')
  t.after(() => dom.window.close())
  const w = dom.window,
    d = w.document
  // The reader reads the glossary when a term is tapped, so test entries can join the loaded book.
  w.diamondBook.glossary = { ...w.diamondBook.glossary, ...glossary }
  const back = () =>
    new Promise((resolve) => {
      w.addEventListener('popstate', () => setTimeout(resolve), { once: true })
      w.history.back()
    })
  // A term in the page (added here, as the real data gets its links later in this release).
  const term = d.createElement('button')
  term.className = 'term'
  term.dataset.term = 'huineng'
  d.querySelector('article p').append(term)
  term.focus()
  const tick = () => new Promise((resolve) => setTimeout(resolve))
  term.click()
  await tick()
  const dialog = () => d.querySelector('[role="dialog"]')
  assert.ok(dialog() && !dialog().closest('[hidden]'))
  assert.equal(dialog().querySelector('h2').textContent, 'Huineng')
  assert.equal(w.history.state.sheet, true)
  assert.equal(w.location.hash, '#/p/1')
  assert.ok(d.querySelector('main').inert, 'the page under the sheet is inert')
  dialog().querySelector('button.term[data-term="hongren"]').click()
  await tick()
  assert.equal(dialog().querySelector('h2').textContent, 'Hongren')
  const backButton = dialog().querySelector('button[aria-label="Back"]')
  assert.ok(!backButton.hidden)
  backButton.click()
  assert.equal(dialog().querySelector('h2').textContent, 'Huineng')
  assert.ok(backButton.hidden)
  await back()
  assert.ok(dialog().closest('[hidden]'), 'Back closes the whole sheet')
  assert.ok(!w.history.state?.sheet)
  assert.equal(d.activeElement, term, 'focus returns to the term')
  assert.ok(!d.querySelector('main').inert)
  // Escape closes too.
  term.click()
  await tick()
  d.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Escape' }))
  await new Promise((resolve) => setTimeout(resolve, 20))
  assert.ok(dialog().closest('[hidden]'))
  assert.ok(!w.history.state?.sheet)
  // A link that leaves the page: the sheet's entry goes first, so Back finds the page with no sheet.
  term.click()
  await tick()
  const leave = d.createElement('a')
  leave.href = '#/p/2'
  dialog().querySelector('.sheet-body').append(leave)
  await new Promise((resolve) => {
    w.addEventListener('hashchange', resolve, { once: true })
    leave.click()
  })
  assert.equal(w.location.hash, '#/p/2')
  assert.ok(dialog().closest('[hidden]'))
  await new Promise((resolve) => {
    w.addEventListener('hashchange', resolve, { once: true })
    w.history.back()
  })
  assert.equal(w.location.hash, '#/p/1')
  assert.ok(!w.history.state?.sheet)
})

test('a reload on a sheet entry steps back onto the page entry, with no sheet', async (t) => {
  const dom = openBook('https://diamond.windupworkshop.com/#/p/1', (w) => {
    w.history.replaceState({ visit: 'x' }, '')
    w.history.pushState({ visit: 'x', sheet: true }, '')
  })
  t.after(() => dom.window.close())
  const d = dom.window.document
  await new Promise((resolve) => dom.window.addEventListener('popstate', resolve, { once: true }))
  assert.equal(dom.window.history.state.sheet, undefined)
  assert.equal(dom.window.history.state.visit, 'x')
  assert.ok(
    !d.querySelector('[role="dialog"]') || d.querySelector('[role="dialog"]').closest('[hidden]'),
  )
})

test('Section 32 shows its words under the Chinese, longest first', async (t) => {
  const dom = openBook('https://diamond.windupworkshop.com/#/p/1')
  t.after(() => dom.window.close())
  const w = dom.window,
    d = w.document
  const entry = (zh, title) => ({
    title,
    kind: zh.length > 1 ? 'word' : 'character',
    zh,
    body: 'x',
    sources: [{ title: 'S', url: 'https://example.org/' }],
  })
  w.diamondBook.glossary = {
    lu: entry('露', '露 · dew'),
    menghuan: entry('夢幻泡影', '夢幻泡影 · dream, illusion, bubble, shadow'),
    cidi: entry('次第', '次第 · in order'),
  }
  goTo(w, '#/p/32')
  await new Promise((resolve) => setTimeout(resolve))
  const chips = [...d.querySelectorAll('.chips button.term')].map((b) => b.dataset.term)
  assert.deepEqual(chips, ['menghuan', 'lu'])
  assert.equal(d.querySelector('.chips .zh').lang, 'zh-Hant')
  assert.ok(!d.querySelector('.chinese button'), 'no buttons inside the Chinese')
})

test('the map page has a button for every place, groups close ones, and keeps its view through Back', async (t) => {
  const dom = openBook('https://diamond.windupworkshop.com/#/history')
  t.after(() => dom.window.close())
  const w = dom.window,
    d = w.document
  assert.ok(d.querySelector('a[href="#/map"]'))
  goTo(w, '#/map')
  const dots = [...d.querySelectorAll('.map-frame button.dot')]
  assert.ok(dots.length >= 5)
  for (const dot of dots) assert.ok(dot.getAttribute('aria-label'))
  // Śrāvastī and Jeta’s Grove share a button.
  assert.ok(
    dots.some(
      (dot) =>
        /Śrāvastī/.test(dot.getAttribute('aria-label')) &&
        /Jeta/.test(dot.getAttribute('aria-label')),
    ),
  )
  assert.ok(d.querySelectorAll('.route').length >= 3)
  assert.equal(d.querySelectorAll('svg.map line.route.unknown').length, 0) // the 868 stage has no known start
  const wide = [...d.querySelectorAll('.switch button')].find((b) => /Europe/.test(b.textContent))
  wide.click()
  const pressed = () =>
    [...d.querySelectorAll('.switch button')]
      .find((b) => /Europe/.test(b.textContent))
      .getAttribute('aria-pressed')
  assert.equal(pressed(), 'true')
  goTo(w, '#/about')
  w.history.back()
  await until(() => w.location.hash !== '#/about' && d.querySelector('.switch'))
  assert.equal(w.location.hash, '#/map')
  assert.equal(
    [...d.querySelectorAll('.switch button')]
      .find((b) => /Europe/.test(b.textContent))
      .getAttribute('aria-pressed'),
    'true',
  )
})

test('a place drawer shows a small map', async (t) => {
  const dom = openBook('https://diamond.windupworkshop.com/#/p/1')
  t.after(() => dom.window.close())
  const d = dom.window.document
  await new Promise((resolve) => setTimeout(resolve))
  d.querySelector('main button.term[data-term="shravasti"]').click()
  await new Promise((resolve) => setTimeout(resolve, 20))
  assert.ok(d.querySelector('.sheet .locator svg.map.small'))
})

test('a chapter shows what else was happening, and the timeline keeps its filter through Back', async (t) => {
  const dom = openBook('https://diamond.windupworkshop.com/#/history/5')
  t.after(() => dom.window.close())
  const w = dom.window,
    d = w.document
  const block = [...d.querySelectorAll('details summary')].find((s) =>
    /Elsewhere/.test(s.textContent),
  )
  assert.ok(block)
  assert.equal(block.parentElement.querySelectorAll('.lane').length, 4)
  goTo(w, '#/timeline')
  assert.ok(d.querySelectorAll('.century').length >= 8)
  assert.ok(d.querySelector('.pins a[href="#/history/5"]'))
  ;[...d.querySelectorAll('.switch button')].find((b) => b.textContent === 'China').click()
  assert.ok(d.querySelectorAll('.lane').length > 0)
  assert.ok([...d.querySelectorAll('.lane .label')].every((l) => l.textContent === 'China'))
  goTo(w, '#/about')
  w.history.back()
  await until(() => w.location.hash !== '#/about' && d.querySelector('.switch'))
  const china = [...d.querySelectorAll('.switch button')].find((b) => b.textContent === 'China')
  assert.equal(china.getAttribute('aria-pressed'), 'true')
})

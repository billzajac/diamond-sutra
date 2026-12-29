import { JSDOM } from 'jsdom'
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { readFileSync } from 'node:fs'
import { portable } from '../scripts/portable.mjs'
import { libraryEntries } from '../scripts/library-entries.mjs'

const SITE = 'https://diamond.windupworkshop.com/'
const KEY = 'diamond.journal.v1'
const html = portable()
// A book in jsdom at url, with stubs a browser would have. setup(w) runs before the scripts.
function openBook(url, setup = () => {}, options = {}) {
  return new JSDOM(html, {
    url,
    runScripts: 'dangerously',
    ...options,
    beforeParse(w) {
      w.scrollTo = (_, y) => {
        w.scrollY = y
      }
      w.HTMLElement.prototype.scrollIntoView = () => {}
      w.HTMLCanvasElement.prototype.getContext = () =>
        new Proxy(
          { createLinearGradient: () => ({ addColorStop() {} }), createRadialGradient: () => ({ addColorStop() {} }) },
          { get: (o, k) => o[k] || (() => {}) },
        )
      setup(w)
    },
  })
}
const goTo = (w, hash) => {
  w.history.pushState(null, '', hash)
  w.dispatchEvent(new w.Event('hashchange'))
}
const back = (w) =>
  new Promise((resolve) => {
    w.addEventListener('hashchange', resolve, { once: true })
    w.history.back()
  })
const tick = (ms = 0) => new Promise((resolve) => setTimeout(resolve, ms))
// Waits for a condition (Back and its render are asynchronous), up to two seconds.
const until = async (check) => {
  for (let i = 0; i < 200 && !check(); i++) await new Promise((resolve) => setTimeout(resolve, 10))
}
const button = (root, text) => [...root.querySelectorAll('button')].find((b) => b.textContent === text)
const journalOf = (w) => JSON.parse(w.localStorage.getItem(KEY))
const type = (w, box, text) => {
  box.value = text
  box.dispatchEvent(new w.Event('input'))
}
// A Storage-shaped object in memory (a file: page has no localStorage in jsdom).
function memoryStorage() {
  const m = new Map()
  return {
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => m.set(k, String(v)),
    removeItem: (k) => m.delete(k),
    get length() {
      return m.size
    },
    key: (i) => [...m.keys()][i] ?? null,
  }
}
// fetch calls, as "METHOD path"; every answer is { account: null }.
function recordFetch(w, calls, before = () => {}) {
  w.fetch = async (path, o = {}) => {
    before(path)
    calls.push((o.method || 'GET') + ' ' + path)
    return { ok: true, status: 200, json: async () => ({ account: null }) }
  }
}

test('read, navigate, write, save and return, with and without storage', async (t) => {
  const dom = openBook(SITE)
  t.after(() => dom.window.close())
  const w = dom.window,
    d = w.document
  assert.equal(d.querySelectorAll('.list a').length, 32)
  for (const [kind, count] of [
    ['p', 32],
    ['history', 12],
    ['practice', 6],
  ])
    for (let i = 1; i <= count; i++) {
      goTo(w, '#/' + kind + '/' + i)
      assert.ok(d.querySelector('article h1'))
      assert.ok(d.querySelectorAll('article p').length >= 1)
      assert.equal(d.querySelectorAll('nav.steps').length, 1)
      if (kind === 'p') {
        assert.ok(d.querySelector('details .chinese-slot'), 'the Chinese waits in its details')
        assert.equal(d.querySelectorAll('article a.mark[data-note]').length, 1, 'one margin phrase')
        assert.ok(d.querySelector('article > details + nav.steps + .reflection'), 'the box is in the article')
        const [previous, next] = d.querySelectorAll('nav.steps a')
        assert.equal(previous.hash, i === 1 ? '#/contents' : '#/p/' + (i - 1))
        assert.equal(next.hash, i === count ? '#/contents' : '#/p/' + (i + 1))
      }
    }
  goTo(w, '#/p/3')
  const note = d.querySelector('.reflection textarea')
  type(w, note, '<b>hello</b>')
  assert.equal(w.localStorage.getItem('diamond.draft.3'), '<b>hello</b>', 'a draft, kept in this browser')
  assert.equal(w.localStorage.getItem(KEY), null, 'not in the journal before Save')
  assert.match(d.querySelector('.reflection small').textContent, /Draft kept in this browser/)
  button(d.querySelector('.reflection'), 'Save').click()
  await tick()
  assert.equal(note.value, '')
  assert.equal(w.localStorage.getItem('diamond.draft.3'), null, 'the draft goes after Save')
  assert.deepEqual(
    journalOf(w).entries.map((e) => [e.unit, e.text]),
    [[3, '<b>hello</b>']],
  )
  assert.equal(d.querySelector('.reflection .entry').textContent, '<b>hello</b>')
  assert.match(d.querySelector('.reflection small').textContent, /Saved to your journal/)
  goTo(w, '#/journal')
  assert.equal(d.querySelector('.entry').textContent, '<b>hello</b>')
  assert.equal(d.querySelector('b'), null)
  assert.match(d.querySelector('.entry-link').textContent, /03 · Every last one of us/)
  goTo(w, '#/all')
  assert.equal(d.querySelectorAll('.chapter').length, 32)
  assert.equal(d.querySelector('nav.steps'), null)
  assert.equal(d.querySelector('textarea'), null, 'no boxes in the continuous reading')
  goTo(w, '#/p/3')
  assert.equal(d.title, '03 · Every last one of us · The Diamond Sutra')
  Object.defineProperty(w, 'localStorage', {
    get() {
      throw Error('blocked')
    },
  })
  goTo(w, '#/p/1')
  assert.match(d.querySelector('.reflection small').textContent, /unavailable/, 'told before typing')
  type(w, d.querySelector('.reflection textarea'), 'keep')
  button(d.querySelector('.reflection'), 'Save').click()
  await tick()
  assert.match(d.querySelector('.reflection small').textContent, /unavailable/)
  goTo(w, '#/journal')
  assert.deepEqual(
    [...d.querySelectorAll('.entry')].map((e) => e.textContent),
    ['keep', '<b>hello</b>'],
    'newest first, from memory',
  )
  assert.match(d.querySelector('main').textContent, /unavailable/)
  assert.match(d.querySelector('main').textContent, /Sync is off while this browser’s storage is unavailable/)
  assert.ok(button(d, 'Export') && button(d, 'Import'))
  goTo(w, '#/p/99')
  assert.equal(d.querySelector('h1').textContent, 'Page not found')
  goTo(w, '#/p/7/note')
  const margin = [...d.querySelectorAll('details')].find((x) => x.querySelector('summary').textContent === 'In the margin')
  assert.ok(margin.open, 'the note opens, not the Sanskrit above it')
  goTo(w, '#/p/7/question')
  assert.equal(d.activeElement.className, 'reflection')
  const box = d.querySelector('.reflection textarea')
  assert.equal(box.closest('label'), null, 'the question is not a <label>, so it can hold links')
  const question = d.getElementById(box.getAttribute('aria-labelledby'))
  assert.equal(
    question.textContent,
    JSON.parse(readFileSync('app/data/sections.json', 'utf8'))[6].question,
  )
  goTo(w, '#/all')
  const sections = d.querySelectorAll('details:not([data-name])')
  sections[2].open = true // the second section's Chinese: the summaries repeat, so the place counts
  w.scrollTo(0, 1234)
  w.dispatchEvent(new w.Event('scroll'))
  goTo(w, '#/p/2')
  await back(w)
  assert.deepEqual(
    [...d.querySelectorAll('details:not([data-name])')].slice(0, 4).map((x) => x.open),
    [false, false, true, false],
  )
  assert.equal(w.scrollY, 1234)
})

test('a reload or a discarded tab returns to the same place, also from a place saved as a list', async (t) => {
  const open = (state, place) =>
    openBook(SITE + '#/p/2', (w) => {
      if (state) w.history.replaceState(state, '')
      if (place) w.sessionStorage.setItem('diamond:place:' + state.visit, JSON.stringify(place))
    })
  const first = open()
  t.after(() => first.window.close())
  const w = first.window
  w.addEventListener('click', (event) => event.preventDefault())
  w.document.querySelector('details').open = true
  w.document.querySelector('main').dispatchEvent(new w.Event('toggle'))
  w.scrollTo(0, 640)
  w.dispatchEvent(new w.Event('scroll'))
  w.document.querySelector('nav.steps a').dispatchEvent(new w.MouseEvent('click', { bubbles: true }))
  const saved = w.history.state
  assert.equal(saved.y, 640)
  assert.equal(saved.open['0'], true)
  const again = open(saved)
  t.after(() => again.window.close())
  assert.equal(again.window.scrollY, 640)
  assert.ok(again.window.document.querySelector('details').open)
  // The version before kept the open state as a list, by place.
  const older = open({ visit: 'old' }, { y: 300, open: [false, true] })
  t.after(() => older.window.close())
  assert.equal(older.window.scrollY, 300)
  assert.deepEqual(
    [...older.window.document.querySelectorAll('details:not([data-name])')].map((x) => x.open),
    [false, true],
  )
})

test('a place save that waits keeps its own visit; a save in another tab shows without touching the box', async (t) => {
  const dom = openBook(SITE + '#/p/2')
  t.after(() => dom.window.close())
  const w = dom.window,
    d = w.document
  const token = w.history.state.visit
  w.scrollTo(0, 640)
  w.dispatchEvent(new w.Event('scroll'))
  goTo(w, '#/p/3') // no click: the reader leaves before the 300 ms save runs
  assert.equal(JSON.parse(w.sessionStorage.getItem('diamond:place:' + token)).y, 640)
  const note = d.querySelector('.reflection textarea')
  note.focus()
  type(w, note, 'mine')
  // Another tab saves an entry for this section.
  const other = { version: 1, app: 'diamond', lastExportAt: null, entries: [{ id: 'x1', unit: 3, text: 'from the other tab', createdAt: '2026-12-15T09:00:00.000Z', updatedAt: '2026-12-15T09:00:00.000Z' }], draws: [], tombstones: [] }
  w.localStorage.setItem(KEY, JSON.stringify(other))
  w.dispatchEvent(new w.StorageEvent('storage', { key: KEY }))
  assert.equal(d.querySelector('.reflection .entry').textContent, 'from the other tab')
  assert.equal(note.value, 'mine')
  assert.equal(d.activeElement, note)
})

test('a draft comes back after a reload; leaving the page keeps it', async (t) => {
  const first = openBook(SITE + '#/p/5')
  t.after(() => first.window.close())
  type(first.window, first.window.document.querySelector('.reflection textarea'), 'half a thought')
  goTo(first.window, '#/p/6')
  const draft = first.window.localStorage.getItem('diamond.draft.5')
  assert.equal(draft, 'half a thought')
  const again = openBook(SITE + '#/p/5', (w) => w.localStorage.setItem('diamond.draft.5', draft))
  t.after(() => again.window.close())
  assert.equal(again.window.document.querySelector('.reflection textarea').value, 'half a thought')
})

test('edit, cancel, delete; an edit of an entry removed elsewhere is saved as a new entry', async (t) => {
  const dom = openBook(SITE + '#/p/4', (w) => w.confirm = () => assert.fail('no browser confirm'))
  t.after(() => dom.window.close())
  const w = dom.window,
    d = w.document
  const box = () => d.querySelector('.reflection')
  for (const words of ['first', 'second']) {
    type(w, box().querySelector('textarea'), words)
    button(box(), 'Save').click()
    await tick()
  }
  assert.deepEqual(
    [...box().querySelectorAll('.entry')].map((e) => e.textContent),
    ['second', 'first'],
    'two entries, newest first',
  )
  button(box().querySelector('.entries'), 'Edit').click()
  const editor = box().querySelector('.entries textarea')
  assert.equal(editor.value, 'second')
  assert.equal(d.activeElement, editor)
  editor.value = 'second, again'
  button(box().querySelector('.entries'), 'Cancel').click()
  assert.equal(box().querySelector('.entry').textContent, 'second', 'Cancel keeps the text')
  button(box().querySelector('.entries'), 'Edit').click()
  box().querySelector('.entries textarea').value = 'second, edited'
  button(box().querySelector('.entries'), 'Save').click()
  await tick()
  assert.equal(box().querySelector('.entry').textContent, 'second, edited')
  // Another tab deletes the entry while this tab edits it.
  button(box().querySelector('.entries'), 'Edit').click()
  const j = journalOf(w)
  const edited = j.entries.find((e) => e.text === 'second, edited')
  j.entries = j.entries.filter((e) => e !== edited)
  j.tombstones.push({ id: edited.id, deletedAt: new Date(Date.now() + 1000).toISOString() })
  w.localStorage.setItem(KEY, JSON.stringify(j))
  w.dispatchEvent(new w.StorageEvent('storage', { key: KEY }))
  assert.ok(box().querySelector('.entries textarea'), 'an open editor is left alone')
  box().querySelector('.entries textarea').value = 'kept anyway'
  button(box().querySelector('.entries'), 'Save').click()
  await tick()
  const texts = journalOf(w).entries.map((e) => e.text)
  assert.deepEqual(texts.sort(), ['first', 'kept anyway'])
  assert.notEqual(journalOf(w).entries.find((e) => e.text === 'kept anyway').id, edited.id)
  // Delete asks once, in the page.
  const first = () => [...box().querySelectorAll('.entry-item')].find((li) => li.textContent.includes('first'))
  button(first(), 'Delete').click()
  assert.ok(first().querySelector('.confirm'))
  button(first(), 'Keep').click()
  assert.ok(first(), 'Keep keeps it')
  button(first(), 'Delete').click()
  button(first().querySelector('.confirm'), 'Delete').click()
  await tick()
  assert.equal(first(), undefined)
  const after = journalOf(w)
  assert.deepEqual(after.entries.map((e) => e.text), ['kept anyway'])
  assert.ok(after.tombstones.length >= 2)
})

test('a Save that storage refuses keeps the text and the draft', async (t) => {
  let full = false
  const dom = openBook(SITE + '#/p/8', (w) => {
    const set = w.Storage.prototype.setItem
    w.Storage.prototype.setItem = function (k, v) {
      if (full && k === KEY) throw new w.DOMException('full', 'QuotaExceededError')
      return set.call(this, k, v)
    }
  })
  t.after(() => dom.window.close())
  const w = dom.window,
    d = w.document
  type(w, d.querySelector('.reflection textarea'), 'do not lose me')
  full = true
  button(d.querySelector('.reflection'), 'Save').click()
  await tick()
  assert.equal(d.querySelector('.reflection textarea').value, 'do not lose me')
  assert.equal(w.localStorage.getItem('diamond.draft.8'), 'do not lose me')
  assert.match(d.getElementById('toast').textContent, /Could not save: QuotaExceededError/)
  assert.match(d.querySelector('.reflection small').textContent, /Not saved/)
})

test('the upgrade: old reflections and draws move in once, with a bad draw kept aside', async (t) => {
  const bad = { n: 9, at: 'yesterday' }
  const old = {
    'diamond:reflection:3': 'The cup and the hand',
    'diamond:reflection:10': 'Let it arise',
    'diamond:draws': JSON.stringify([{ n: 3, at: '2026-12-14T09:00:00Z' }, { n: 3, at: '2026-12-14T09:00:00Z' }, { n: 10, at: '2026-12-15T09:00:00Z' }, bad]),
  }
  const dom = openBook(SITE + '#/journal', (w) => {
    for (const [k, v] of Object.entries(old)) w.localStorage.setItem(k, v)
  })
  t.after(() => dom.window.close())
  const w = dom.window,
    d = w.document
  assert.deepEqual(
    [...d.querySelectorAll('.entry')].map((e) => e.textContent).sort(),
    ['Let it arise', 'The cup and the hand'],
  )
  assert.match(d.querySelector('.entries .when').textContent, /Before this journal/)
  assert.match(d.querySelector('.count').textContent, /2 entries · 3 draws/)
  assert.match(d.querySelector('details[data-name=draws] summary').textContent, /Draw history \(3\)/)
  assert.match(d.querySelector('.backup').textContent, /Not backed up yet\. 2 entries are only in this browser\. Turn on sync, or Export now\./)
  assert.equal(w.localStorage.getItem('diamond:reflection:3'), null)
  assert.deepEqual(JSON.parse(w.localStorage.getItem('diamond:draws')), [bad])
  goTo(w, '#/')
  assert.match(d.querySelector('.recent').textContent, /10 · /)
  // A reload with the same storage changes nothing.
  const stored = w.localStorage.getItem(KEY)
  const again = openBook(SITE + '#/journal', (w2) => {
    w2.localStorage.setItem(KEY, stored)
    w2.localStorage.setItem('diamond:draws', JSON.stringify([bad]))
  })
  t.after(() => again.window.close())
  assert.equal(again.window.localStorage.getItem(KEY), stored)
  // Delete an upgraded entry; an old tab then writes the same text again: it does not come back.
  const cup = [...again.window.document.querySelectorAll('.entry-item')].find((li) => li.textContent.includes('The cup'))
  button(cup, 'Delete').click()
  button(cup.querySelector('.confirm'), 'Delete').click()
  await tick()
  const third = openBook(SITE + '#/journal', (w3) => {
    w3.localStorage.setItem(KEY, again.window.localStorage.getItem(KEY))
    w3.localStorage.setItem('diamond:reflection:3', 'The cup and the hand')
  })
  t.after(() => third.window.close())
  assert.deepEqual(
    [...third.window.document.querySelectorAll('.entry')].map((e) => e.textContent),
    ['Let it arise'],
  )
  assert.equal(third.window.localStorage.getItem('diamond:reflection:3'), null)
})

test('an old tab that types makes one entry after it pauses', async (t) => {
  const dom = openBook(SITE + '#/p/2', () => {}, { pretendToBeVisual: true })
  t.after(() => dom.window.close())
  const w = dom.window,
    d = w.document
  for (const text of ['a', 'ab', 'abc']) {
    w.localStorage.setItem('diamond:reflection:12', text)
    w.dispatchEvent(new w.StorageEvent('storage', { key: 'diamond:reflection:12' }))
    await tick(100)
  }
  assert.equal(w.localStorage.getItem(KEY), null, 'nothing before the pause')
  await tick(2100)
  assert.deepEqual(
    journalOf(w).entries.map((e) => [e.unit, e.text]),
    [[12, 'abc']],
  )
  assert.equal(w.localStorage.getItem('diamond:reflection:12'), null)
  goTo(w, '#/p/12')
  assert.equal(d.querySelector('.reflection .entry').textContent, 'abc')
})

test('Journal page: Export, Import with Merge or Cancel, a bad file, and the backup line', async (t) => {
  const blobs = []
  const dom = openBook(SITE + '#/p/6', (w) => {
    w.URL.createObjectURL = (blob) => (blobs.push(blob), 'blob:x')
    w.URL.revokeObjectURL = () => {}
  })
  t.after(() => dom.window.close())
  const w = dom.window,
    d = w.document
  type(w, d.querySelector('.reflection textarea'), 'mine')
  button(d.querySelector('.reflection'), 'Save').click()
  await tick()
  goTo(w, '#/journal')
  assert.match(d.querySelector('.backup').textContent, /Not backed up yet\. 1 entry is only in this browser/)
  button(d, 'Export').click()
  await tick()
  const file = JSON.parse(await blobs[0].text())
  assert.equal(file.app, 'diamond')
  assert.deepEqual(file.entries.map((e) => e.text), ['mine'])
  assert.ok(Date.parse(file.lastExportAt))
  assert.ok(Date.parse(journalOf(w).lastExportAt), 'the export time is kept')
  assert.equal(d.querySelector('.backup'), null)
  assert.match(d.querySelector('main').textContent, /Last backup today\./)
  const pick = (text) => {
    const input = d.querySelector('input[type=file]')
    Object.defineProperty(input, 'files', { configurable: true, value: [new w.File([text], 'j.json')] })
    input.dispatchEvent(new w.Event('change'))
    return tick(20)
  }
  const other = { version: 1, app: 'diamond', entries: [{ id: 'f1', unit: 2, text: 'from a file', createdAt: '2026-12-01T09:00:00.000Z', updatedAt: '2026-12-01T09:00:00.000Z' }], draws: [{ id: 'fd', unit: 5, at: '2026-12-01T09:00:00.000Z', extra: 'dropped' }], tombstones: [] }
  await pick(JSON.stringify(other))
  assert.match(d.querySelector('.import-area .confirm').textContent, /This file has 1 entry and 1 draw\. Merge combines both journals/)
  button(d.querySelector('.import-area'), 'Cancel').click()
  assert.equal(journalOf(w).entries.length, 1, 'Cancel changes nothing')
  await pick(JSON.stringify(other))
  button(d.querySelector('.import-area'), 'Merge').click()
  await tick()
  assert.deepEqual(journalOf(w).entries.map((e) => e.text).sort(), ['from a file', 'mine'])
  assert.deepEqual(journalOf(w).draws, [{ id: 'fd', at: '2026-12-01T09:00:00.000Z', unit: 5 }], 'other draw fields go')
  assert.match(d.getElementById('toast').textContent, /Imported and merged/)
  await pick(JSON.stringify({ ...other, app: 'tao' }))
  assert.match(d.getElementById('toast').textContent, /another app \(tao\)/)
  await pick('not json')
  assert.match(d.getElementById('toast').textContent, /could not be read as a journal/)
  assert.equal(journalOf(w).entries.length, 2)
})

test('Journal page: draw history with Remove, and Back keeps it open by name', async (t) => {
  const dom = openBook(SITE + '#/draw', (w) => {
    let i = 0
    Object.defineProperty(w.crypto, 'getRandomValues', { value: (a) => ((a[0] = i++), a) })
  })
  t.after(() => dom.window.close())
  const w = dom.window,
    d = w.document
  for (let i = 0; i < 3; i++) {
    d.querySelector('button.draw-go').click()
    await tick()
    goTo(w, '#/draw')
  }
  goTo(w, '#/journal')
  const history = d.querySelector('details[data-name=draws]')
  assert.match(history.querySelector('summary').textContent, /Draw history \(3\)/)
  history.open = true
  d.querySelector('main').dispatchEvent(new w.Event('toggle'))
  const rows = () => d.querySelectorAll('.draw-entry')
  assert.ok(rows()[0].querySelector('a').href.endsWith('#/p/3'), 'newest first')
  button(rows()[0], 'Remove').click()
  assert.match(rows()[0].querySelector('.confirm').textContent, /Remove the draw of section 3/)
  button(rows()[0], 'Remove').click()
  await tick()
  assert.equal(rows().length, 2)
  assert.ok(d.querySelector('details[data-name=draws]').open, 'still open after the removal')
  assert.equal(journalOf(w).draws.length, 2)
  goTo(w, '#/p/1')
  await back(w)
  assert.ok(d.querySelector('details[data-name=draws]').open, 'open again after Back')
})

test('the kept journal can be restored, and an empty journal still offers Sync and Import', async (t) => {
  const kept = { version: 1, app: 'diamond', lastExportAt: null, entries: [{ id: 'k1', unit: 7, text: 'kept aside', createdAt: '2026-12-01T09:00:00.000Z', updatedAt: '2026-12-01T09:00:00.000Z' }], draws: [], tombstones: [] }
  const dom = openBook(SITE + '#/journal', (w) => w.localStorage.setItem('diamond.journal.snapshot', JSON.stringify(kept)))
  t.after(() => dom.window.close())
  const w = dom.window,
    d = w.document
  assert.ok(d.querySelector('.sync-box h2'), 'the Sync box')
  assert.ok(button(d, 'Import'))
  assert.match(d.querySelector('main').textContent, /Write under a question/)
  assert.match(d.querySelector('.sync-warn').textContent, /\(1 entry\)/)
  button(d, 'Restore it (merge)').click()
  await tick()
  assert.equal(d.querySelector('.entry').textContent, 'kept aside')
  assert.equal(w.localStorage.getItem('diamond.journal.snapshot'), null)
})

test('the offline copy from a file: no sync controls and no requests, even where passkeys exist', async (t) => {
  const calls = []
  const dom = openBook('file:///Users/me/The%20Diamond%20Sutra.html#/draw', (w) => {
    const local = memoryStorage()
    Object.defineProperty(w, 'localStorage', { configurable: true, get: () => local })
    w.PublicKeyCredential = function () {}
    Object.defineProperty(w, 'isSecureContext', { value: true })
    Object.defineProperty(w.navigator, 'credentials', { value: { create() {}, get() {} } })
    recordFetch(w, calls)
  })
  t.after(() => dom.window.close())
  const w = dom.window,
    d = w.document
  d.querySelector('button.draw-go').click()
  await tick()
  assert.match(d.querySelector('.draw-result').textContent, /Section/)
  assert.equal(d.querySelector('.sync-card'), null)
  // jsdom refuses pushState on a file: page; a plain hash change works.
  await new Promise((resolve) => {
    w.addEventListener('hashchange', resolve, { once: true })
    w.location.hash = '#/journal'
  })
  assert.equal(d.querySelector('.sync-box h2'), null)
  assert.equal(button(d, 'Turn on sync'), undefined)
  assert.match(d.querySelector('main').textContent, /Sync works on the website/)
  assert.ok(button(d, 'Export') && button(d, 'Import'))
  assert.match(d.querySelector('main').textContent, /1 draw/)
  await tick(10)
  assert.deepEqual(calls, [])
})

test('on the site, a browser with no sign of sync asks the server nothing', async (t) => {
  const calls = []
  const dom = openBook(SITE + '#/journal', (w) => recordFetch(w, calls))
  t.after(() => dom.window.close())
  dom.window.document.dispatchEvent(new dom.window.Event('visibilitychange'))
  dom.window.dispatchEvent(new dom.window.Event('online'))
  await tick(20)
  assert.deepEqual(calls, [])
})

test('with a sync record, the session check runs after the upgrade; a pending sign-out is finished first', async (t) => {
  const calls = []
  let upgradedFirst = null
  const dom = openBook(SITE + '#/journal', (w) => {
    w.localStorage.setItem('diamond.sync', JSON.stringify({ account: 'acc1', label: 'Diamond journal', at: null, error: null }))
    w.localStorage.setItem('diamond.sync.last', 'acc1')
    w.localStorage.setItem('diamond:reflection:2', 'old words')
    recordFetch(w, calls, () => {
      if (upgradedFirst === null) upgradedFirst = !!w.localStorage.getItem(KEY)
    })
  })
  t.after(() => dom.window.close())
  await tick(20)
  assert.equal(calls[0], 'GET /api/session')
  assert.equal(upgradedFirst, true)
  assert.equal(dom.window.localStorage.getItem('diamond.sync'), null, 'the server said: no session')
  const out = []
  const pending = openBook(SITE, (w) => {
    w.localStorage.setItem('diamond.sync', JSON.stringify({ account: 'acc1', label: 'x', at: null, error: null }))
    w.localStorage.setItem('diamond.sync.logout', '1')
    recordFetch(w, out)
  })
  t.after(() => pending.window.close())
  await tick(20)
  assert.deepEqual(out, ['POST /api/auth/logout'])
  assert.equal(pending.window.localStorage.getItem('diamond.sync'), null)
})

test('draw from the cover, record it in the journal, and come back to the result', async (t) => {
  const dom = openBook(SITE + '#/', (w) => {
    Object.defineProperty(w.crypto, 'getRandomValues', { value: (a) => ((a[0] = 9), a) })
  })
  t.after(() => dom.window.close())
  const w = dom.window,
    d = w.document
  const linkTo = (text) => [...d.querySelectorAll('main a')].find((a) => a.textContent.includes(text))
  assert.ok(linkTo('Begin reading').href.endsWith('#/p/1'))
  assert.ok(linkTo('Draw a section').href.endsWith('#/draw'))
  goTo(w, '#/draw')
  const draw = d.querySelector('button.draw-go')
  draw.click()
  draw.click()
  await tick()
  const draws = journalOf(w).draws
  assert.equal(draws.length, 1)
  assert.equal(draws[0].unit, 10)
  assert.deepEqual(Object.keys(draws[0]).sort(), ['at', 'id', 'unit'])
  const main = d.querySelector('main')
  assert.match(main.textContent, /Section 10/)
  assert.doesNotMatch(d.querySelector('.draw-result').textContent, /null/)
  assert.ok(linkTo('Read section 10').href.endsWith('#/p/10'))
  assert.equal(w.history.state.drawn, 10)
  goTo(w, '#/p/10')
  await back(w)
  assert.match(main.textContent, /Section 10/)
  assert.equal(journalOf(w).draws.length, 1, 'Back draws nothing new')
  goTo(w, '#/')
  assert.match(d.querySelector('.recent').textContent, /10 · Let the heart arise/)
  goTo(w, '#/draw/how')
  assert.equal(d.querySelector('h1').textContent, 'How the draw works')
  assert.match(main.textContent, /one chance in thirty-two/)
  const sources = [...main.querySelectorAll('a.source')].map((a) => a.href)
  assert.ok(sources.includes('https://epitaka.org/en/book/Sp-iv/sal%C4%81kabhattakath%C4%81-450'))
})

test('a second tap during the animation draws nothing more', async (t) => {
  let finish
  const dom = openBook(SITE + '#/draw', (w) => {
    w.Element.prototype.animate = () => ({ finished: new Promise((resolve) => (finish = resolve)) })
  })
  t.after(() => dom.window.close())
  const w = dom.window,
    d = w.document
  const draw = d.querySelector('button.draw-go')
  draw.click()
  draw.click()
  await tick()
  assert.equal(journalOf(w).draws.length, 1)
  assert.equal(d.querySelector('.draw-result').textContent, '', 'no result while the ticket rises')
  finish()
  await tick()
  assert.match(d.querySelector('.draw-result').textContent, /Section/)
  assert.ok(draw.hidden)
})

test('practices open by id or old number, and the short ones go one breath at a time', async (t) => {
  const dom = openBook(SITE + '#/practice')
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

test('the cover follows draws from other tabs; the draw page warns when storage is blocked', async (t) => {
  const dom = openBook(SITE + '#/')
  t.after(() => dom.window.close())
  const w = dom.window,
    d = w.document
  const withDraw = (unit, at) => JSON.stringify({ version: 1, app: 'diamond', lastExportAt: null, entries: [], draws: [{ id: 'd' + unit, at, unit }], tombstones: [] })
  w.localStorage.setItem(KEY, withDraw(5, '2026-12-15T09:00:00.000Z'))
  w.dispatchEvent(new w.StorageEvent('storage', { key: KEY }))
  const link = d.querySelector('.recent a')
  assert.match(link.textContent, /05/)
  link.focus()
  w.localStorage.setItem(KEY, withDraw(6, '2026-12-15T10:00:00.000Z'))
  w.dispatchEvent(new w.StorageEvent('storage', { key: KEY }))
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
  await tick()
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
    huangmei: {
      title: 'Huangmei',
      kind: 'place',
      body: 'A mountain.',
      sources: [{ title: 'S', url: 'https://example.org/' }],
    },
    hongren: {
      title: 'Hongren',
      kind: 'person',
      body: 'A teacher at [[Huangmei|huangmei]]. He taught [[Huineng|huineng]].',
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
  const crumbs = dialog().querySelector('nav.crumbs')
  assert.ok(!crumbs.hidden)
  assert.equal(crumbs.textContent, 'Huineng›Hongren')
  assert.equal(crumbs.querySelectorAll('ol > li').length, 2)
  assert.equal(crumbs.querySelector('ol').getAttribute('role'), 'list')
  assert.equal(crumbs.querySelector('[aria-current="location"]').textContent, 'Hongren')
  // Three steps: the middle crumb keeps the first step and closes the last.
  dialog().querySelector('.sheet-body button.term[data-term="huangmei"]').click()
  await tick()
  assert.equal(crumbs.textContent, 'Huineng›Hongren›Huangmei')
  crumbs.querySelectorAll('button.crumb')[1].click()
  assert.equal(dialog().querySelector('h2').textContent, 'Hongren')
  assert.equal(crumbs.textContent, 'Huineng›Hongren')
  assert.equal(d.activeElement, dialog().querySelector('h2'), 'focus goes to the title')
  crumbs.querySelector('button.crumb').click()
  assert.equal(dialog().querySelector('h2').textContent, 'Huineng')
  assert.ok(crumbs.hidden, 'one level needs no crumbs')
  dialog().querySelector('button.term[data-term="hongren"]').click()
  await tick()
  assert.equal(crumbs.textContent, 'Huineng›Hongren')
  // A drawer already in the trail: the sheet goes back to it and does not stack it again.
  dialog().querySelector('.sheet-body button.term[data-term="huineng"]').click()
  await tick()
  assert.equal(dialog().querySelector('h2').textContent, 'Huineng')
  assert.ok(crumbs.hidden)
  dialog().querySelector('button.term[data-term="hongren"]').click()
  await tick()
  backButton.click()
  assert.equal(dialog().querySelector('h2').textContent, 'Huineng')
  assert.ok(backButton.hidden)
  assert.ok(crumbs.hidden)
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
  // A link that leaves the page: the sheet's entry stays with its trail, so Back finds the page with the same
  // drawers open again (a back swipe on a phone).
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
  assert.equal(w.history.state?.sheet, true)
  await until(() => !dialog().closest('[hidden]'))
  assert.equal(dialog().querySelector('h2').textContent, 'Huineng', 'the drawer is open again')
  // Close: Back from the sheet's entry finds the page with no sheet.
  await back()
  assert.ok(dialog().closest('[hidden]'))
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

test('a reload on a kept trail opens its drawers again; a trail that cannot be built steps back', async (t) => {
  const trail = (key) => ({ id: 'k' + key, keys: [key], returns: [], scroll: 0, open: [], left: null })
  const good = openBook('https://diamond.windupworkshop.com/#/p/23', (w) => {
    w.history.replaceState({ visit: 'x' }, '')
    w.history.pushState({ visit: 'x', sheet: true, trail: trail('margin:23') }, '')
  })
  t.after(() => good.window.close())
  const open = (d) => d.querySelector('[role="dialog"]') && !d.querySelector('[role="dialog"]').closest('[hidden]')
  await until(() => open(good.window.document))
  assert.equal(good.window.document.querySelector('.sheet-kind').textContent, 'In the margin')
  const bad = openBook('https://diamond.windupworkshop.com/#/p/1', (w) => {
    w.history.replaceState({ visit: 'y' }, '')
    w.history.pushState({ visit: 'y', sheet: true, trail: trail('drawer:no-such-drawer') }, '')
  })
  t.after(() => bad.window.close())
  await new Promise((resolve) => bad.window.addEventListener('popstate', resolve, { once: true }))
  assert.equal(bad.window.history.state.sheet, undefined, 'stepped back onto the page entry')
  assert.ok(!bad.window.document.querySelector('[role="dialog"]') || bad.window.document.querySelector('[role="dialog"]').closest('[hidden]'))
})

test('a drawer opened on a kept entry that shows no sheet closes in one step', async (t) => {
  const dom = openBook('https://diamond.windupworkshop.com/#/p/1', (w) => {
    w.history.replaceState({ visit: 'z' }, '')
    w.history.pushState({ visit: 'z', sheet: true, trail: { id: 'q', keys: ['drawer:subhuti'] } }, '')
  })
  t.after(() => dom.window.close())
  const w = dom.window,
    d = w.document
  // The reader taps a drawer before the kept one opens: the new sheet takes the entry over.
  const term = d.querySelector('main button.term')
  term.click()
  await tick(20)
  assert.equal(w.history.state.sheet, true)
  assert.equal(w.history.state.sheet, true)
  d.querySelector('.sheet button[aria-label="Close"]').click()
  await until(() => d.querySelector('[role="dialog"]').closest('[hidden]'))
  assert.ok(!w.history.state?.sheet)
})

test('lowercase "section 10" in a chapter links too', async (t) => {
  const dom = openBook('https://diamond.windupworkshop.com/#/history/9')
  t.after(() => dom.window.close())
  await tick(20)
  const links = [...dom.window.document.querySelectorAll('main a.section-link')]
  assert.ok(links.some((a) => a.textContent === 'section 10' && a.getAttribute('href') === '#/p/10'))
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
  assert.equal(d.querySelector('.chinese-slot').childNodes.length, 0, 'the Chinese waits until its details opens')
})

test('the history: Begin is the path; the timeline and the map are side trips that lead back', async (t) => {
  const dom = openBook('https://diamond.windupworkshop.com/#/history')
  t.after(() => dom.window.close())
  const w = dom.window,
    d = w.document
  const opening = d.querySelector('.opening')
  assert.equal(opening.querySelectorAll('a.primary').length, 1, 'one main button: Begin')
  assert.equal(opening.querySelector('a.primary').getAttribute('href'), '#/history/1')
  const trips = () => [...d.querySelectorAll('nav.side-trips a.trip')].map((a) => a.getAttribute('href'))
  assert.deepEqual(trips(), ['#/timeline', '#/map'])
  assert.equal(d.querySelector('nav.side-trips').getAttribute('aria-labelledby'), 'side-trips-name')
  // No chapter read yet: a side trip leads to the beginning.
  goTo(w, '#/map')
  assert.equal(d.querySelector('nav.side-trips a.back').getAttribute('href'), '#/history/1')
  assert.equal(d.querySelector('.back-to-story a.primary').getAttribute('href'), '#/history/1')
  // Every chapter offers both side trips.
  goTo(w, '#/history/3')
  assert.deepEqual(trips(), ['#/timeline', '#/map'])
  // The reader leaves from far down, with Sources open.
  const sources = d.querySelector('article details')
  sources.open = true
  w.scrollY = 913
  w.dispatchEvent(new w.Event('scroll'))
  goTo(w, '#/timeline')
  assert.deepEqual(trips(), [], 'on a side trip: no chips')
  assert.equal(d.querySelector('nav.side-trips a.other').getAttribute('href'), '#/map')
  goTo(w, '#/map')
  const way = d.querySelector('.back-to-story a.primary')
  assert.equal(way.getAttribute('href'), '#/history/3')
  assert.match(way.textContent, /Chapter 3 · /)
  // The way back opens the chapter's own visit: the same place, Sources still open.
  w.scrollY = 0
  way.click()
  assert.equal(w.location.hash, '#/history/3')
  assert.equal(w.scrollY, 913)
  assert.ok(d.querySelector('article details').open)
  // A reader who comes back: the contents page continues where they were.
  goTo(w, '#/history')
  const go = d.querySelector('.opening a.primary')
  assert.match(go.textContent, /Continue · Chapter 3/)
  assert.equal(go.getAttribute('href'), '#/history/3')
  assert.equal(d.querySelector('.opening a.again').getAttribute('href'), '#/history/1')
  go.click()
  assert.equal(w.location.hash, '#/history/3')
  assert.equal(w.scrollY, 913, 'Continue opens the chapter at the place the reader left')
  assert.ok(d.querySelector('article details').open)
  // "Elsewhere at this time" opens the timeline at the chapter's own time (110–1 BCE: the 2nd century BCE).
  goTo(w, '#/history/3')
  const when = d.querySelector('details a[href^="#/timeline/"]')
  assert.equal(when.getAttribute('href'), '#/timeline/-2')
  goTo(w, '#/timeline/-2')
  const first = [...d.querySelectorAll('section.century')].find((c) => Number(c.dataset.century) >= -2)
  assert.equal(first.dataset.century, '-2')
  assert.equal(d.activeElement.closest('section.century'), first, 'focus is on that time')
  assert.equal(d.activeElement.tagName, 'H2')
  // A drawer opened here does not offer the timeline again: the page under it is the timeline.
  const term = d.querySelector('section.century button.term')
  term.click()
  await new Promise((resolve) => setTimeout(resolve))
  const sheet = d.querySelector('[role="dialog"]')
  assert.ok(!sheet.closest('[hidden]'))
  assert.ok(!sheet.querySelector('.appears a[href="#/timeline"]'))
  // Back closes the sheet (the hash stays, so wait for popstate).
  await new Promise((resolve) => {
    w.addEventListener('popstate', () => setTimeout(resolve), { once: true })
    w.history.back()
  })
  // A century with no events (chapters 6 and 7, from 600): the next century that has some, where they pin.
  goTo(w, '#/timeline/6')
  assert.equal(d.activeElement.closest('section.century')?.dataset.century, '7')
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

test('a drawer names its languages, and each opens a Language drawer', async (t) => {
  const dom = openBook('https://diamond.windupworkshop.com/#/p/2')
  t.after(() => dom.window.close())
  const d = dom.window.document
  await new Promise((resolve) => setTimeout(resolve))
  d.querySelector('main button.term[data-term="anuttara"]').click()
  await new Promise((resolve) => setTimeout(resolve, 20))
  const sa = d.querySelector('.sheet .forms button.term[data-term="sanskrit"]')
  assert.ok(sa, 'Sanskrit opens its drawer')
  sa.click()
  await new Promise((resolve) => setTimeout(resolve, 20))
  assert.equal(d.querySelector('.sheet-kind').textContent, 'Language')
  assert.ok(!d.querySelector('.sheet .forms button.term[data-term="sanskrit"]'), 'not inside its own drawer')
  const chip = [...d.querySelectorAll('.chips button.term')].find((b) => b.dataset.term === 'anuttara')
  assert.match(chip?.textContent ?? '', /unsurpassed complete awakening/, 'the chip says what it means')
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

test('review fixes: a retried Save adds one entry, and a neighbour row keeps an open edit', async (t) => {
  let full = false
  const dom = openBook(SITE + '#/p/8', (w) => {
    const set = w.Storage.prototype.setItem
    w.Storage.prototype.setItem = function (k, v) {
      if (full && k === KEY) throw new w.DOMException('full', 'QuotaExceededError')
      return set.call(this, k, v)
    }
  })
  t.after(() => dom.window.close())
  const w = dom.window,
    d = w.document
  const box = () => d.querySelector('.reflection')
  type(w, box().querySelector('textarea'), 'once only')
  full = true
  button(box(), 'Save').click()
  await tick()
  button(box(), 'Save').click()
  await tick()
  full = false
  button(box(), 'Save').click()
  await tick()
  assert.deepEqual(journalOf(w).entries.map((e) => e.text), ['once only'], 'three taps, one entry')
  // An empty Save says why nothing happened.
  button(box(), 'Save').click()
  assert.match(box().querySelector('.save-row small').textContent, /Write something first/)
  type(w, box().querySelector('textarea'), 'another')
  button(box(), 'Save').click()
  await tick()
  const row = (text) => [...box().querySelectorAll('.entry-item')].find((li) => li.textContent.includes(text))
  button(row('once only'), 'Edit').click()
  const editor = box().querySelector('.entries textarea')
  editor.value = 'half typed'
  button(row('another'), 'Delete').click()
  button(row('another'), 'Keep').click()
  assert.equal(box().querySelector('.entries textarea'), editor, 'Keep on another row leaves the editor open')
  assert.equal(editor.value, 'half typed')
  // A new reflection saved meanwhile waits for the editor to close.
  type(w, box().querySelector(':scope > textarea'), 'third')
  button(box().querySelector('.save-row'), 'Save').click()
  await tick()
  assert.equal(box().querySelector('.entries textarea'), editor, 'Save in the box leaves the editor open')
  button(box().querySelector('.entries'), 'Cancel').click()
  assert.equal(box().querySelectorAll('.entry-item').length, 3, 'closing the editor shows the new entry')
  assert.equal(d.activeElement?.dataset.focus?.startsWith('edit:'), true, 'focus goes back to Edit')
})

test('review fixes: a stale row, a wipe with an open edit, the upgrade after an export, an empty import', async (t) => {
  const exported = '2026-12-10T00:00:00.000Z'
  const dom = openBook(SITE + '#/journal', (w) => {
    w.localStorage.setItem(
      KEY,
      JSON.stringify({
        version: 1,
        app: 'diamond',
        lastExportAt: exported,
        entries: [
          { id: 'a', unit: 1, text: 'alpha', createdAt: '2026-12-01T00:00:00.000Z', updatedAt: '2026-12-01T00:00:00.000Z' },
          { id: 'b', unit: 2, text: 'beta', createdAt: '2026-12-02T00:00:00.000Z', updatedAt: '2026-12-02T00:00:00.000Z' },
        ],
        draws: [],
        tombstones: [],
      }),
    )
    w.localStorage.setItem('diamond:reflection:4', 'from the old version')
  })
  t.after(() => dom.window.close())
  const w = dom.window,
    d = w.document
  await tick()
  assert.match(
    d.querySelector('.backup').textContent,
    /Not backed up yet\. 3 entries are only in this browser/,
    'upgraded text is in no export',
  )
  const row = (text) => [...d.querySelectorAll('.entry-item')].find((li) => li.textContent.includes(text))
  button(row('alpha'), 'Edit').click()
  const editor = d.querySelector('.entries textarea')
  editor.value = 'alpha, typing'
  // Another tab removes beta; the page waits while the editor is open, so beta's row is stale.
  const j = journalOf(w)
  j.entries = j.entries.filter((e) => e.id !== 'b')
  j.tombstones.push({ id: 'b', deletedAt: new Date(Date.now() + 1000).toISOString() })
  w.localStorage.setItem(KEY, JSON.stringify(j))
  w.dispatchEvent(new w.StorageEvent('storage', { key: KEY }))
  assert.ok(row('beta'), 'the page waits while an editor is open')
  button(row('beta'), 'Edit').click()
  assert.equal(row('beta'), undefined, 'a stale row goes instead of opening')
  assert.match(d.getElementById('toast').textContent, /not in this journal any more/)
  assert.equal(d.querySelector('.entries textarea'), editor, 'the open editor stays')
  // "Remove it from this browser" in another tab: the open editor keeps its text.
  w.localStorage.setItem('diamond.sync.wiped', String(Date.now()))
  w.dispatchEvent(new w.StorageEvent('storage', { key: 'diamond.sync.wiped' }))
  await tick()
  assert.equal(d.querySelector('.entries textarea')?.value, 'alpha, typing')
  button(d.querySelector('.entries'), 'Cancel').click()
  // A file with nothing in it offers only Cancel.
  const input = d.querySelector('input[type=file]')
  Object.defineProperty(input, 'files', {
    configurable: true,
    value: [new w.File([JSON.stringify({ version: 1, app: 'diamond', entries: [] })], 'e.json')],
  })
  input.dispatchEvent(new w.Event('change'))
  await tick(20)
  const confirm = d.querySelector('.import-area .confirm')
  assert.match(confirm.textContent, /This file holds no entries or draws/)
  assert.equal(button(confirm, 'Merge'), undefined)
  confirm.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Escape' }))
  assert.equal(d.querySelector('.import-area .confirm'), null, 'Escape cancels')
})

test('review round 2: an edit opens the current text; a retry after leaving adds no copy; a wipe restarts an empty box; deletions import', async (t) => {
  let full = false
  const dom = openBook(SITE + '#/p/8', (w) => {
    const set = w.Storage.prototype.setItem
    w.Storage.prototype.setItem = function (k, v) {
      if (full && k === KEY) throw new w.DOMException('full', 'QuotaExceededError')
      return set.call(this, k, v)
    }
  })
  t.after(() => dom.window.close())
  const w = dom.window,
    d = w.document
  const note = () => d.querySelector('.reflection > textarea')
  type(w, note(), 'only once')
  full = true
  button(d.querySelector('.save-row'), 'Save').click()
  await tick()
  goTo(w, '#/p/9')
  goTo(w, '#/p/8')
  full = false
  button(d.querySelector('.save-row'), 'Save').click()
  await tick()
  assert.deepEqual(journalOf(w).entries.map((e) => e.text), ['only once'], 'leaving and coming back adds no copy')
  // Another tab changes the text; this page has an editor open elsewhere, so the row is drawn with the old text.
  type(w, note(), 'second')
  button(d.querySelector('.save-row'), 'Save').click()
  await tick()
  const row = (text) => [...d.querySelectorAll('.reflection .entry-item')].find((li) => li.textContent.includes(text))
  button(row('second'), 'Edit').click()
  const j = journalOf(w)
  j.entries.find((e) => e.text === 'only once').text = 'changed elsewhere'
  j.entries.find((e) => e.text === 'changed elsewhere').updatedAt = new Date(Date.now() + 1000).toISOString()
  w.localStorage.setItem(KEY, JSON.stringify(j))
  w.dispatchEvent(new w.StorageEvent('storage', { key: KEY }))
  button(row('only once'), 'Edit').click()
  const editors = [...d.querySelectorAll('.reflection .entries textarea')].map((x) => x.value)
  assert.ok(editors.includes('changed elsewhere'), 'Edit opens the text as it is now')
  for (const c of [...d.querySelectorAll('.reflection .entries button')].filter((b) => b.textContent === 'Cancel')) c.click()
  // A removal in another tab while an editor holds text: the page stays, and the empty box keeps drafts again.
  button(row('second'), 'Edit').click()
  d.querySelector('.reflection .entries textarea').value = 'typing'
  w.localStorage.setItem('diamond.sync.wiped', String(Date.now()))
  w.dispatchEvent(new w.StorageEvent('storage', { key: 'diamond.sync.wiped' }))
  await tick()
  type(w, note(), 'after the removal')
  await tick(1200)
  assert.equal(w.localStorage.getItem('diamond.draft.8'), 'after the removal', 'a new draft writer')
  // A file of deletions only can be imported.
  goTo(w, '#/journal')
  const input = d.querySelector('input[type=file]')
  Object.defineProperty(input, 'files', {
    configurable: true,
    value: [new w.File([JSON.stringify({ version: 1, app: 'diamond', entries: [], draws: [], tombstones: [{ id: 'x', deletedAt: '2026-12-01T00:00:00.000Z' }] })], 'd.json')],
  })
  input.dispatchEvent(new w.Event('change'))
  await tick(20)
  assert.match(d.querySelector('.import-area .confirm').textContent, /1 deletion/)
  assert.ok(button(d.querySelector('.import-area'), 'Merge'))
})

test('the Chinese reads in columns; a character, a margin phrase and an English word each open a drawer', async (t) => {
  const dom = openBook(SITE + '#/p/13')
  t.after(() => dom.window.close())
  const w = dom.window,
    d = w.document
  const sheetTitle = () => d.querySelector('.sheet h2')?.textContent || ''
  const zhDetails = d.querySelector('.chinese-slot').closest('details')
  assert.equal(d.querySelector('.chinese-slot').childNodes.length, 0, 'no column before the details opens')
  zhDetails.open = true
  await until(() => d.querySelector('.column'))
  const column = d.querySelector('.column')
  const book = JSON.parse(readFileSync('app/data/sections.json'))
  const zh = book[12].zh
  assert.equal(column.querySelectorAll('button.han').length, [...zh].filter((c) => /\p{Script=Han}/u.test(c)).length)
  assert.equal(column.getAttribute('lang'), 'zh-Hant')
  assert.ok(column.textContent.includes('︒'), 'stops in their vertical form')
  assert.ok(column.classList.contains('lines'), 'each clause starts a column')
  for (const cell of column.querySelectorAll('.zh-cell'))
    assert.ok(cell.querySelector('button.han'), 'a cell holds a character, so no column starts with a mark')
  // 般 in 般若 reads bō here, and the drawer offers that reading first.
  const at = [...zh].indexOf('般')
  const ban = column.querySelector(`button.han[data-at="${at}"]`)
  assert.equal(ban.textContent, '般')
  ban.click()
  await until(() => sheetTitle().startsWith('般'))
  assert.ok(sheetTitle().startsWith('般  bō'), sheetTitle())
  assert.match(d.querySelector('.sheet .here').textContent, /Here it reads bō, in 般若/)
  assert.ok(d.querySelector('.sheet .say-btn'), 'a play button')
  assert.ok(d.querySelector('.sheet .appears button.term[data-term="banruo"]'), 'its word drawer')
  d.querySelector('.sheet button[aria-label="Close"]').click()
  await until(() => !d.querySelector('.sheet-root:not([hidden])'))
  // One Tab stop for the characters; the arrow keys move in reading order, by character and by clause.
  const hans = [...column.querySelectorAll('button.han')]
  assert.deepEqual(hans.filter((b) => b.tabIndex === 0).length, 1)
  hans[0].focus()
  hans[0].dispatchEvent(new w.KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }))
  assert.equal(d.activeElement, hans[1])
  assert.equal(hans[1].tabIndex, 0)
  assert.equal(hans[0].tabIndex, -1)
  hans[1].dispatchEvent(new w.KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }))
  assert.equal(d.activeElement.textContent, '須', 'the next clause: 爾時， then 須菩提')
  assert.ok(d.querySelector('.column-text').textContent === zh, 'the whole text for screen readers')
  // A layout button keeps focus when pressed.
  const printed = d.querySelector('.column-layout button[data-layout="printed"]')
  printed.focus()
  printed.click()
  assert.equal(d.activeElement, printed)
  assert.equal(printed.getAttribute('aria-pressed'), 'true')
  assert.ok(!column.classList.contains('lines'))
  d.querySelector('.column-layout button[data-layout="lines"]').click()
  // The margin phrase opens the note in the sheet.
  assert.equal(d.querySelector('a.mark').getAttribute('aria-label'), book[12].noteAt + ', margin note')
  const mark = d.querySelector('a.mark[data-note="13"]')
  assert.equal(mark.hash, '#/p/13/note', 'without the sheet, the link opens the note')
  assert.equal(mark.textContent, book[12].noteAt)
  mark.click()
  await until(() => sheetTitle().startsWith('Section 13'))
  assert.match(d.querySelector('.sheet-body').textContent, /金剛/)
  d.querySelector('.sheet button[aria-label="Close"]').click()
  await until(() => !d.querySelector('.sheet-root:not([hidden])'))
  // The drawers' English words are underlined once the glossary is here; the stored words do not change.
  await until(() => d.querySelector('article button.term[data-term="tathagata"]'))
  assert.equal(d.querySelectorAll('article > p button.term[data-term="tathagata"]').length, 1, 'once in the English')
  const plain = [...d.querySelectorAll('article > p[data-n]')].map((p) => p.textContent).join('\n\n')
  assert.equal(plain.replace(/\u2009/g, ''), book[12].en.replace(/\[\[([^|\]]+)\|[^\]]+\]\]/g, '$1'))
})

// js/core/trail.js finds an element again only when it is shown; jsdom lays nothing out.
const shown = (w) => {
  w.Element.prototype.getClientRects = () => [{}]
}

test('going back through drawers blinks the link that led on, and Close blinks the word that opened them', async (t) => {
  const dom = openBook('https://diamond.windupworkshop.com/#/p/2', shown)
  t.after(() => dom.window.close())
  const w = dom.window,
    d = w.document
  await tick()
  const word = d.querySelector('main button.term[data-term="anuttara"]')
  word.click()
  await tick(20)
  d.querySelector('.sheet .forms button.term[data-term="sanskrit"]').click()
  await tick(20)
  assert.equal(d.querySelector('.sheet-kind').textContent, 'Language')
  assert.ok(d.querySelector('.sheet .crumb.here').classList.contains('trail-blink'), 'the new step blinks')
  d.querySelector('.sheet button[aria-label="Back"]').click()
  const led = d.querySelector('.sheet .forms button.term[data-term="sanskrit"]')
  assert.ok(led.classList.contains('trail-blink'), 'the link that led on blinks')
  assert.equal(d.activeElement, led)
  d.querySelector('.sheet button[aria-label="Close"]').click()
  await until(() => d.querySelector('[role="dialog"]').closest('[hidden]'))
  assert.ok(word.classList.contains('trail-blink'), 'the word that opened the sheet blinks')
  assert.equal(d.activeElement, word)
})

test('Back to a page blinks the link the reader left it by', async (t) => {
  const dom = openBook('https://diamond.windupworkshop.com/#/p/2', shown)
  t.after(() => dom.window.close())
  const w = dom.window,
    d = w.document
  w.addEventListener('click', (event) => event.preventDefault())
  await tick()
  const next = d.querySelector('nav.steps a')
  next.dispatchEvent(new w.MouseEvent('click', { bubbles: true }))
  goTo(w, next.getAttribute('href'))
  await back(w)
  await until(() => d.querySelector('main .trail-blink'))
  const blinking = d.querySelector('main .trail-blink')
  assert.equal(blinking?.getAttribute('href'), next.getAttribute('href'))
  assert.equal(d.activeElement, blinking)
})

test('another voice speaks in a card, not a drawer, and says who it was', async (t) => {
  const dom = openBook('https://diamond.windupworkshop.com/#/p/23')
  t.after(() => dom.window.close())
  const d = dom.window.document
  await tick()
  const card = d.querySelector('main aside.voice')
  assert.ok(card, 'the margin holds the card')
  assert.equal(card.querySelector('.voice-name').textContent, 'Alan Watts')
  assert.ok(card.querySelectorAll('svg.voice-art path').length >= 3, 'the bamboo is drawn')
  assert.match(card.textContent, /Here is a tall bamboo; there is a short one!/)
  const who = card.querySelector('details.voice-who')
  assert.match(who.querySelector('summary').textContent, /Who was Alan Watts\?/)
  assert.deepEqual(
    [...who.querySelectorAll('.voice-also a')].map((a) => a.getAttribute('href')),
    ['#/p/3/note', '#/p/10/note', '#/p/22/note'],
  )
  assert.ok(!d.querySelector('button.term[data-term="alan-watts"]'))
})

test('back to a drawer opens its More again, so the link inside it blinks', async (t) => {
  const dom = openBook('https://diamond.windupworkshop.com/#/p/1', shown)
  t.after(() => dom.window.close())
  const d = dom.window.document
  await tick()
  d.querySelector('main button.term[data-term="shravasti"]').click()
  await tick(20)
  const more = [...d.querySelectorAll('.sheet details')].find((x) => x.querySelector('summary').textContent === 'More')
  more.open = true
  more.querySelector('button.term[data-term="xuanzang"]').click()
  await tick(20)
  d.querySelector('.sheet button[aria-label="Back"]').click()
  const again = [...d.querySelectorAll('.sheet details')].find((x) => x.querySelector('summary').textContent === 'More')
  assert.ok(again.open, 'More is open again')
  const led = again.querySelector('button.term[data-term="xuanzang"]')
  assert.ok(led.classList.contains('trail-blink'))
  assert.equal(d.activeElement, led)
})

test('Read the Sanskrit opens under the Chinese, with its source, and comes back open', async (t) => {
  const dom = openBook('https://diamond.windupworkshop.com/#/p/26')
  t.after(() => dom.window.close())
  const w = dom.window,
    d = w.document
  await tick()
  const [zh, sa] = d.querySelectorAll('main details')
  assert.equal(zh.querySelector('summary').textContent, 'Read the Chinese')
  assert.equal(sa.querySelector('summary').textContent, 'Read the Sanskrit')
  sa.open = true
  sa.dispatchEvent(new w.Event('toggle'))
  await until(() => sa.querySelector('p.sanskrit'))
  const text = sa.querySelector('p.sanskrit')
  assert.equal(text.lang, 'sa-Latn')
  assert.match(text.textContent, /ye māṃ rūpeṇa cādrākṣur/, 'the verse of Section 26')
  assert.ok(!/vaidya|@/.test(text.textContent), 'no page marks')
  assert.ok(sa.querySelector('a[href="https://creativecommons.org/licenses/by-nc-sa/4.0/"]'))
  w.dispatchEvent(new w.Event('scroll'))
  goTo(w, '#/p/27')
  await back(w)
  const again = d.querySelectorAll('main details')[1]
  assert.ok(again.open && again.querySelector('p.sanskrit'), 'open, and filled before the place comes back')
})

test('the way from the Sanskrit to About lands on its own part', async (t) => {
  const dom = openBook('https://diamond.windupworkshop.com/#/about/sanskrit')
  t.after(() => dom.window.close())
  const d = dom.window.document
  await tick()
  assert.equal(d.activeElement.textContent, 'The Sanskrit and the Chinese')
})

test('a section named in a note is a link, and Back from it brings the note and its drawers again', async (t) => {
  const dom = openBook('https://diamond.windupworkshop.com/#/p/23', shown)
  t.after(() => dom.window.close())
  const w = dom.window,
    d = w.document
  await tick()
  d.querySelector('main a.mark').click()
  await until(() => d.querySelector('.sheet aside.voice'))
  const who = d.querySelector('.sheet .voice-who')
  who.open = true
  const link = [...who.querySelectorAll('.voice-also a')].find((a) => a.textContent === 'Section 3')
  await new Promise((resolve) => {
    w.addEventListener('hashchange', resolve, { once: true })
    link.click()
  })
  assert.equal(w.location.hash, '#/p/3/note')
  await back(w)
  await until(() => !d.querySelector('[role="dialog"]').closest('[hidden]'))
  assert.equal(d.querySelector('.sheet-kind').textContent, 'In the margin')
  assert.match(d.querySelector('.sheet h2').textContent, /Section 23/)
  assert.ok(d.querySelector('.sheet .voice-who').open, 'the open part is open again')
  const again = [...d.querySelectorAll('.sheet .voice-also a')].find((a) => a.textContent === 'Section 3')
  assert.ok(again.classList.contains('trail-blink'), 'the link left by blinks')
})

test('Section numbers in text become links to their sections', async (t) => {
  const dom = openBook('https://diamond.windupworkshop.com/#/about')
  t.after(() => dom.window.close())
  const d = dom.window.document
  await tick()
  const link = [...d.querySelectorAll('main a.section-link')].find((a) => a.textContent === 'Section 26')
  assert.equal(link?.getAttribute('href'), '#/p/26')
})

test('section numbers joined by a hyphen, a dash or "through" link each number', async (t) => {
  const dom = openBook('https://diamond.windupworkshop.com/#/p/1')
  t.after(() => dom.window.close())
  const w = dom.window,
    d = w.document
  await tick(20)
  w.diamondBook.glossary = {
    ...w.diamondBook.glossary,
    ranges: { title: 'Ranges', kind: 'idea', body: 'See Sections 12-15, Section 20 through 22 and sections 7—9. Section 1, 20 years later.', sources: [{ title: 'S', url: 'https://example.org/' }] },
  }
  const term = d.createElement('button')
  term.className = 'term'
  term.dataset.term = 'ranges'
  d.querySelector('article p').append(term)
  term.click()
  await tick(20)
  const links = [...d.querySelectorAll('.sheet-body a.section-link')].map((a) => [a.textContent, a.getAttribute('href')])
  assert.deepEqual(links, [
    ['Sections 12', '#/p/12'], ['15', '#/p/15'], ['Section 20', '#/p/20'], ['22', '#/p/22'], ['sections 7', '#/p/7'], ['9', '#/p/9'],
    ['Section 1', '#/p/1'],
  ], 'a list needs "Sections": the 20 of "20 years" stays plain')
  assert.equal(d.querySelector('.sheet-body p').textContent, 'See Sections 12-15, Section 20 through 22 and sections 7—9. Section 1, 20 years later.')
})

test('a kept character drawer opens again from its key', async (t) => {
  const key = ['char', '如', '1', '0', '', ''].map(encodeURIComponent).join(':')
  const dom = openBook('https://diamond.windupworkshop.com/#/p/1', (w) => {
    w.history.replaceState({ visit: 'c' }, '')
    w.history.pushState({ visit: 'c', sheet: true, trail: { id: 'c1', keys: [key], returns: [], scroll: 0, open: [], left: null } }, '')
  })
  t.after(() => dom.window.close())
  const d = dom.window.document
  await until(() => d.querySelector('[role="dialog"]') && !d.querySelector('[role="dialog"]').closest('[hidden]'))
  assert.match(d.querySelector('.sheet h2').textContent, /如/)
})

test('a place keeps the block at the top of the screen; a page change does not give the old visit the new page\'s block', async (t) => {
  const ANCHORS = 'h1, h2, h3, p, li, summary, figcaption'
  // A layout for jsdom: each block of the page 100 px below the one before, 50 px tall; `extra` pushes them all down.
  let extra = 0
  const dom = openBook('https://diamond.windupworkshop.com/#/p/1', (w) => {
    w.innerHeight = 800
    w.HTMLElement.prototype.getBoundingClientRect = function () {
      const blocks = [...w.document.querySelectorAll('main ' + ANCHORS.split(', ').join(', main '))]
      const i = blocks.indexOf(this)
      if (i < 0) return { top: 0, bottom: 0, height: 0, left: 0, right: 0, width: 0 }
      const top = extra + i * 100 - (w.scrollY || 0)
      return { top, bottom: top + 50, height: 50, left: 0, right: 100, width: 100 }
    }
  })
  t.after(() => dom.window.close())
  const w = dom.window,
    d = w.document
  await tick(20)
  const blocks = () => [...d.querySelectorAll('main ' + ANCHORS.split(', ').join(', main '))]
  const at = blocks()[4]
  w.scrollTo(0, 410)
  w.dispatchEvent(new w.Event('scroll'))
  await tick(350)
  const token = w.history.state.visit
  const saved = () => JSON.parse(w.sessionStorage.getItem(Object.keys(w.sessionStorage).find((k) => k.includes(token))))
  assert.equal(saved().anchor.text, at.textContent.trim().slice(0, 80))
  assert.equal(saved().anchor.top, -10)
  // Leave for another page: the old visit keeps its own block.
  await new Promise((resolve) => {
    w.addEventListener('hashchange', resolve, { once: true })
    w.location.hash = '#/p/2'
  })
  await tick(350)
  assert.equal(saved().anchor.text, at.textContent.trim().slice(0, 80), 'not the new page\'s block')
  // Something above grows by 600 px while away: Back finds the block, not the old y.
  extra = 600
  await back(w)
  await tick(20)
  assert.equal(w.scrollY, 1010)
})

test('a kept character drawer: a run with a colon keeps its key, and its character in the column is marked', async (t) => {
  const key = ['char', '如', '', '', '如:是', '0'].map(encodeURIComponent).join(':')
  const dom = openBook('https://diamond.windupworkshop.com/#/p/1', (w) => {
    w.history.replaceState({ visit: 'c' }, '')
    w.history.pushState({ visit: 'c', sheet: true, trail: { id: 'c2', keys: [key], returns: [], scroll: 0, open: [], left: null } }, '')
  })
  t.after(() => dom.window.close())
  const w = dom.window,
    d = w.document
  await until(() => d.querySelector('[role="dialog"]') && !d.querySelector('[role="dialog"]').closest('[hidden]'))
  // The drawer built again gives the same key: what the page keeps on leaving.
  w.dispatchEvent(new w.Event('pagehide'))
  assert.equal(w.history.state.trail.keys[0], key)

  const col = ['char', '如', '1', '0', '', ''].map(encodeURIComponent).join(':')
  const page = openBook('https://diamond.windupworkshop.com/#/p/1', (w2) => {
    w2.history.replaceState({ visit: 'm', y: 0, open: { 0: true } }, '')
    w2.history.pushState({ visit: 'm', y: 0, open: { 0: true }, sheet: true, trail: { id: 'c3', keys: [col], returns: [], scroll: 0, open: [], left: null } }, '')
  })
  t.after(() => page.window.close())
  const p = page.window.document
  await until(() => p.querySelector('[role="dialog"]') && !p.querySelector('[role="dialog"]').closest('[hidden]'))
  assert.ok(p.querySelector('button.han[data-n="1"][data-at="0"]')?.classList.contains('open'), 'the character is marked')
})

test('the Four lines page links every line to its section, and a section with the pattern links back', async (t) => {
  const dom = openBook(SITE + '#/four-lines')
  t.after(() => dom.window.close())
  const w = dom.window,
    d = w.document
  assert.equal(d.querySelector('h1').textContent, 'Four lines')
  assert.equal(d.querySelector('main .verse').children.length, 4)
  const links = [...d.querySelectorAll('main a.instance')]
  assert.ok(links.length >= 30)
  assert.ok(links.every((a) => /^#\/p\/\d+\/line-[a-z-]+$/.test(a.hash)))
  assert.equal(d.querySelector('header nav a[aria-current]')?.hash, '#/four-lines')
  goTo(w, '#/p/13')
  assert.ok([...d.querySelectorAll('main a')].some((a) => a.hash === '#/four-lines'))
  goTo(w, '#/p/1')
  assert.ok(![...d.querySelectorAll('main a')].some((a) => a.hash === '#/four-lines'))
})

test('every address the Library links to opens its own text', async (t) => {
  const dom = openBook(SITE)
  t.after(() => dom.window.close())
  const w = dom.window,
    d = w.document
  for (const { type, title, body, href } of libraryEntries()) {
    goTo(w, href)
    const h1 = d.querySelector('h1').textContent
    if (type === 'four-lines') {
      assert.equal(h1, 'Four lines')
      if (href !== '#/four-lines') assert.equal(d.activeElement.textContent, title, href + ' focuses its heading')
    } else if (type === 'timeline') {
      assert.equal(h1, 'Timeline')
      assert.ok(d.activeElement.matches('li.event') && d.activeElement.textContent.includes(body), href)
    } else if (type === 'route') {
      assert.equal(h1, 'Where the sutra went')
      assert.equal(d.activeElement.textContent, title, href)
    } else if (type === 'about' && href.startsWith('#/about/')) {
      assert.equal(d.activeElement.textContent, title, href)
    } else if (type === 'voice') {
      assert.equal(d.activeElement.textContent, title, href)
      assert.ok(d.activeElement.closest('details').open, href)
    } else assert.equal(h1, title, href)
    if (type === 'route') for (const words of body.split('\n').filter((line) => line && !line.includes(' → '))) assert.ok(d.querySelector('main').textContent.includes(words), href)
    if (type === 'art') assert.ok(d.querySelector('.drawer-page').textContent.includes(body.split('\n\n').at(-2)), href)
    if (type === 'differs') assert.ok(d.activeElement.matches('details[open] > summary, details[open] .differs'), href)
    if (type === 'drawer') assert.ok(d.querySelector('.drawer-page p[data-block]'), href)
  }
  goTo(w, '#/drawer/nothing')
  assert.equal(d.querySelector('h1').textContent, 'Page not found')
  goTo(w, '#/four-lines/nothing')
  assert.equal(d.querySelector('h1').textContent, 'Four lines')
  for (const gone of ['#/art', '#/art/nothing']) {
    goTo(w, gone)
    assert.equal(d.querySelector('h1').textContent, 'Page not found', gone)
  }
  goTo(w, '#/timeline/9/nothing')
  assert.match(d.activeElement.textContent, /^9th century/, 'an event that is gone: its century')
})

test('a drawer page online waits for its files, and says so when they do not load', async (t) => {
  for (const works of [true, false]) {
    const files = {}
    const dom = openBook(SITE + '#/drawer/kucha', (w) => {
      // The site, not the offline copy: the files a page loads on first use are fetched.
      let book
      Object.defineProperty(w, 'diamondBook', {
        configurable: true,
        get: () => book,
        set: (v) => {
          book = { ...v, offline: false }
          for (const name of ['glossary', 'timeline', 'routes', 'art', 'map', 'four-lines']) {
            files[name] = v[name]
            delete book[name]
          }
        },
      })
      w.fetch = async (path) => {
        const name = /([\w-]+)\.json$/.exec(path)?.[1]
        return { ok: works, status: works ? 200 : 503, json: async () => files[name] }
      }
    })
    t.after(() => dom.window.close())
    const d = dom.window.document
    await until(() => d.querySelector('main h1'))
    assert.equal(d.querySelector('main h1').textContent, works ? 'Kucha' : 'This page did not load')
    if (works) {
      assert.ok(d.querySelector('.drawer-page .locator svg'), 'the map is here with the page')
      assert.ok([...d.querySelectorAll('.drawer-page details')].find((x) => x.textContent.startsWith('More')).open)
    } else assert.ok([...d.querySelectorAll('main a')].some((a) => a.hash === '#/contents'))
  }
})

test('a part of Four lines, opened from the Library: Back keeps the reader’s place, and a drawer does not link back here', async (t) => {
  const dom = openBook(SITE + '#/four-lines/a-ship-of-planks')
  t.after(() => dom.window.close())
  const w = dom.window,
    d = w.document
  assert.equal(d.activeElement.textContent, 'A ship of planks')
  d.querySelector('main button.term[data-term="emptiness"]').click()
  await until(() => d.querySelector('.sheet .appears'))
  assert.ok(![...d.querySelectorAll('.sheet .appears a')].some((a) => a.hash.startsWith('#/four-lines')))
  w.history.back()
  await until(() => d.querySelector('.sheet-root').hidden)
  w.scrollY = 4321
  w.dispatchEvent(new w.Event('scroll'))
  goTo(w, '#/drawer/kucha')
  assert.equal(w.scrollY, 0)
  await back(w)
  await until(() => w.scrollY === 4321)
  assert.equal(w.scrollY, 4321)
  assert.notEqual(d.activeElement.textContent, 'A ship of planks', 'Back does not jump to the heading again')
})

test('a line tapped on the Four lines page is marked in its section, across drawer words', async (t) => {
  const dom = openBook(SITE + '#/four-lines')
  t.after(() => dom.window.close())
  const w = dom.window,
    d = w.document
  const rows = [...d.querySelectorAll('main a.instance')].map((a) => [a.hash, a.querySelector('.line').textContent])
  for (const [hash, line] of rows) {
    goTo(w, hash)
    const marked = [...d.querySelectorAll('main .here-line')]
    assert.ok(marked.length, hash + ' marks its line')
    const words = marked.map((x) => x.textContent).join('')
    assert.equal(words[0].toUpperCase() + words.slice(1), line, hash)
    assert.equal(d.activeElement, marked[0].closest('p'), hash + ' focuses its paragraph')
  }
  // A line the page does not list: the section opens, and nothing is marked.
  goTo(w, '#/p/13/line-nothing')
  assert.equal(d.querySelector('h1').textContent.length > 0, true)
  assert.equal(d.querySelectorAll('main .here-line').length, 0)
})

test('Four lines: place links, the note on the two texts, Try it, and the scene as text', async (t) => {
  const dom = openBook(SITE + '#/four-lines')
  t.after(() => dom.window.close())
  const w = dom.window,
    d = w.document
  // Each listed thing in "The pattern" links to its line; the differences link to their notes.
  const hashes = [...d.querySelectorAll('main a.section-link')].map((a) => a.hash)
  assert.ok(hashes.includes('#/p/13/line-world'))
  assert.ok(hashes.includes('#/p/17/sanskrit'))
  assert.ok(hashes.includes('#/practice/before'))
  // tenocyate opens the 是名 drawer.
  assert.ok([...d.querySelectorAll('main button.term')].some((b) => b.dataset.term === 'shiming' && b.textContent === 'tenocyate'))
  // Try it: the lines take the reader's word, or a ready one.
  const input = d.querySelector('#try-word')
  input.value = 'my hand'
  input.dispatchEvent(new w.Event('input'))
  const verse = d.querySelector('.try-verse')
  assert.equal(verse.children[1].textContent, 'It is not my hand.')
  d.querySelector('.try-ready').click()
  assert.equal(verse.children[0].textContent, 'I call it a cup.')
  // The scene without a canvas: its lines, their words, the slider's stops and the list of names work as text.
  const lines = [...d.querySelectorAll('.where-line')]
  assert.equal(lines.length, 4)
  lines[3].click()
  assert.equal(lines[3].getAttribute('aria-pressed'), 'true')
  const say = d.querySelector('.where-say')
  assert.ok(say.querySelector('a.section-link[href="#/practice/remembrances"]'), 'the words link to the meditation')
  const slider = d.querySelector('.where-slider')
  slider.value = slider.max
  slider.dispatchEvent(new w.Event('input'))
  assert.equal(lines[1].getAttribute('aria-pressed'), 'true', 'going back shows the second line')
  assert.equal(slider.getAttribute('aria-valuetext'), 'The beginning')
  assert.match(d.querySelector('.where-when .where-live').textContent, /^The beginning · /)
  lines[2].click()
  assert.equal(slider.value, '0', 'a line comes back to now')
  assert.equal(slider.getAttribute('aria-valuetext'), 'Now')
  assert.ok(d.querySelectorAll('.where-all .where-group').length === 4)
  assert.match(d.querySelector('.where-all').textContent, /tea \(sipped\)/)
  // The ship: a plank at a time, all at once, the second ship, and inside a plank.
  const card = d.querySelector('.ship-card')
  const tap = (words) => [...card.querySelectorAll('button')].find((b) => b.textContent === words && !b.hidden).click()
  assert.equal(card.querySelectorAll('.plank').length, 12)
  tap('Replace a plank')
  assert.match(card.querySelector('.ship-count').textContent, /^1 of 12/)
  tap('Replace them all')
  assert.equal(card.querySelectorAll('.plank.new').length, 12)
  tap('Build a ship from the old planks')
  assert.equal(card.querySelectorAll('.ship-boat').length, 2)
  tap('Look inside a plank')
  assert.equal(card.querySelectorAll('.ship-word').length, 7)
  tap('Start again')
  assert.equal(card.querySelectorAll('.plank.new').length, 0)
  // Inside a plank and back: the ship is as it was. A button that hides itself hands the focus on.
  tap('Replace a plank')
  const look = [...card.querySelectorAll('button')].find((b) => b.textContent === 'Look inside a plank')
  look.focus()
  look.click()
  assert.ok(look.hidden && d.activeElement && d.activeElement !== look && card.contains(d.activeElement), 'the focus stays in the ship')
  tap('Back to the ship')
  assert.equal(card.querySelectorAll('.plank.new').length, 1)
  // The note on the two texts: open at the top of "Read the Sanskrit".
  goTo(w, '#/p/17/sanskrit')
  const box = d.querySelector('details[data-name="sanskrit-17"]')
  assert.ok(box.open)
  const note = box.querySelector('.differs')
  assert.ok(note && note.querySelector('.zh-quote[lang="zh-Hant"]') && note.querySelector('.sanskrit[lang="sa-Latn"]'))
  assert.equal(d.activeElement, note)
})

test('the drawn scene: every colour it sets is a colour, and a run back to now says "Now" once', async (t) => {
  const styles = []
  const frames = []
  const watchers = []
  const dom = openBook(SITE + '#/four-lines', (w) => {
    class Watch {
      constructor(fn) {
        this.fn = fn
        watchers.push(this)
      }
      observe() {}
      disconnect() {}
    }
    w.IntersectionObserver = Watch
    w.ResizeObserver = Watch
    w.requestAnimationFrame = (fn) => frames.push(fn)
    Object.defineProperty(w.document, 'hidden', { get: () => false })
    for (const k of ['clientWidth', 'clientHeight']) Object.defineProperty(w.HTMLCanvasElement.prototype, k, { get: () => 320 })
    // A context that keeps every colour the scene sets, and measures text a little.
    w.HTMLCanvasElement.prototype.getContext = () => {
      const rec = { createLinearGradient: () => ({ addColorStop() {} }), createRadialGradient: () => ({ addColorStop() {} }), measureText: (t) => ({ width: t.length * 7 }) }
      return new Proxy(rec, {
        get: (o, k) => (k in o ? o[k] : () => {}),
        set: (o, k, v) => {
          if (k === 'fillStyle' || k === 'strokeStyle') styles.push(v)
          o[k] = v
          return true
        },
      })
    }
  })
  t.after(() => dom.window.close())
  const w = dom.window,
    d = w.document
  for (const x of watchers) x.fn([{ isIntersecting: true }])
  let clock = 0
  const run = (n) => {
    for (let i = 0; i < n; i++) {
      const now = frames.splice(0)
      clock += 50
      for (const f of now) f(clock)
    }
  }
  const lines = [...d.querySelectorAll('.where-line')]
  for (const i of [1, 3, 0]) {
    lines[i].click()
    run(40)
  }
  const slider = d.querySelector('.where-slider')
  slider.value = 60
  slider.dispatchEvent(new w.Event('input'))
  run(60)
  assert.ok(styles.length > 100, 'the scene draws')
  assert.ok(styles.every((v) => (typeof v === 'string' && v.length > 0) || typeof v === 'object'), 'every colour is set')
  // From the beginning back to now: the stop's words change once, to "Now".
  const when = d.querySelector('.where-when .where-live')
  const told = []
  new w.MutationObserver(() => told.push(when.textContent)).observe(when, { childList: true, subtree: true, characterData: true })
  lines[2].click()
  run(80)
  await new Promise((r) => setTimeout(r, 0))
  assert.equal(slider.value, '0')
  assert.equal(told.length, 1)
  assert.match(told[0], /^Now/)
})

test('the scene keeps its observers while its page shows, and lets them go when the page changes', async (t) => {
  const made = []
  const dom = openBook(SITE + '#/four-lines', (w) => {
    class Watch {
      constructor() {
        this.on = new Set()
        made.push(this)
      }
      observe(x) {
        this.on.add(x)
      }
      disconnect() {
        this.on.clear()
      }
    }
    w.IntersectionObserver = Watch
    w.ResizeObserver = Watch
  })
  t.after(() => dom.window.close())
  const w = dom.window,
    d = w.document
  const canvas = d.querySelector('.where-canvas')
  assert.ok(canvas && !canvas.hidden, 'the scene is drawn')
  const watching = () => made.filter((m) => m.on.has(canvas)).length
  assert.equal(watching(), 2, 'both observers watch the scene')
  goTo(w, '#/p/1')
  assert.equal(watching(), 0, 'both let it go')
})

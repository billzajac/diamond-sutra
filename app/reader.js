import { landscape } from './landscape.js'
import { plate } from './plates.js'
import { basket, drawTicket } from './draw.js'
import { PLACE, parseMarkup, plainText } from './markup.js'
import { openSheet, reopenSheet, sheetOpen } from './sheet.js'
import { centuryOf, centuryText, yearText } from './time.js'
import { drawMap, mapSpot, viewFor } from './map.js'
import {
  STORAGE_WARNING,
  startJournal,
  state,
  storageBlocked,
  storeRead,
  storeSave,
  syncOffered,
  syncUi,
} from './store.js'
import { journalPage, reflectionBox } from './journal-view.js'
import { journalStore } from './identity.js'
import { SYNC_EVENT } from './js/core/sync.js'
import { fill } from './js/core/ui.js'
import { zhColumn } from './js/core/column.js'
import { blink, configureTrail, findRecord, focusQuiet, onScreen, recordOf } from './js/core/trail.js'
import { charDrawer, hereReadings } from './chars.js'
import { termMatcher } from './terms.js'
import { VOICES, VOICE_ART } from './voices.js'
import { FOUR_LINES, lineOf, partSlug } from './four-lines.js'
import { stopScenes, whereScene } from './where.js'
import { shipWidget } from './ship.js'

const main = document.querySelector('main')
document.querySelector('.skip').onclick = (event) => {
  event.preventDefault()
  main.focus()
}
const el = (tag, cls, ...children) => {
  const node = document.createElement(tag)
  if (cls) node.className = cls
  node.append(...children)
  return node
}
const link = (url, label, cls = '') => Object.assign(el('a', cls, label), { href: url })
const route = (path, label, cls) => link('#/' + path, label, cls)
const numbered = (n) => String(n).padStart(2, '0')
const label = (text) => el('div', 'label', text)
const heading = (tag, title) => el(tag, '', title)
// Han characters inside English text get their own language, for screen readers and font choice.
const han = (p) =>
  p
    .split(/(\p{Script=Han}+)/u)
    .map((t, i) => (i % 2 ? Object.assign(el('span', '', t), { lang: 'zh-Hant' }) : t))
// Han characters in the reader's own text (not inside another button) are buttons: each opens its character drawer.
// Each knows its run of characters (般若 in "bōrě for 般若"), so its drawer can give the reading the sutra uses.
const hanTap = (p) =>
  p.split(/(\p{Script=Han}+)/u).flatMap((t, i) =>
    i % 2
      ? [...t].map((c, k) => {
          const b = Object.assign(el('button', 'han', c), { type: 'button', lang: 'zh-Hant' })
          b.dataset.char = c
          b.dataset.run = t
          b.dataset.i = k
          b.setAttribute('aria-haspopup', 'dialog')
          return b
        })
      : [t],
  )
// "Section 22" or "Sections 12, 15 and 32" in a note, a drawer or a chapter: each number links to its section.
// The words stay as they are (the plain-text hash does not change).
// "Section" takes a range only ("Section 20 through 22"); a list needs "Sections", so "Section 1, 20 years later"
// links 1 alone.
const SECTION_REFS =
  /\bSections \d{1,2}(?:(?:, and |, or |, | and | or | to | through |[–—-])\d{1,2})*\b|\bSection \d{1,2}(?:(?: to | through |[–—-])\d{1,2})?\b/gi
function sectionLinks(s) {
  const out = []
  let last = 0
  for (const m of s.matchAll(SECTION_REFS)) {
    out.push(s.slice(last, m.index))
    // The first link holds the word too ("Section 22"), so it is easy to tap; the others are their numbers.
    const parts = m[0].split(/(\d+)/)
    parts.splice(0, 2, parts[0] + parts[1])
    for (const part of parts) {
      const n = Number(part.match(/\d+$/)?.[0])
      out.push(/\d$/.test(part) && books.p[n - 1] ? route('p/' + n, part, 'section-link') : part)
    }
    last = m.index + m[0].length
  }
  out.push(s.slice(last))
  return out.filter((x) => x !== '')
}
// A drawer link is a button that names its glossary entry; an id the glossary lacks shows as plain words.
// `at` is { n, noteAt } for a section's English: the phrase noteAt opens that section's margin note.
const inline = (s, at = null) => {
  const anchor = at?.noteAt ? s.indexOf(at.noteAt) : -1
  if (anchor >= 0) {
    // A link, not a button: a long phrase wraps like the words around it. Without the sheet it opens the note's page.
    const mark = Object.assign(el('a', 'mark', ...han(at.noteAt)), { href: '#/p/' + at.n + '/note' })
    mark.setAttribute('aria-haspopup', 'dialog')
    mark.setAttribute('aria-label', at.noteAt + ', margin note')
    mark.dataset.note = at.n
    return [...inline(s.slice(0, anchor)), mark, ...inline(s.slice(anchor + at.noteAt.length))]
  }
  return parseMarkup(s).flatMap((part) => {
    if (typeof part === 'string') return sectionLinks(part).flatMap((x) => (typeof x === 'string' ? hanTap(x) : [x]))
    // A link to a place in the book ("[[a world|p/13/line-world]]", "[[the meditation|practice/before]]").
    if (PLACE.test(part.id)) return [route(part.id, part.text, 'section-link')]
    // Before the glossary loads, every link is a button; settleTerms() turns unknown ones back into words.
    if (books.glossary && !Object.hasOwn(books.glossary, part.id)) return han(part.text)
    const term = el('button', 'term', ...han(part.text))
    term.type = 'button'
    term.setAttribute('aria-haspopup', 'dialog')
    term.dataset.term = part.id
    return [term]
  })
}
// A verse line: a line that wraps indents its rest (a hanging indent), so a wrap never looks like a new line.
// An opening quote mark hangs in the margin, so the words of every line start at one edge.
function verseLine(line, scope) {
  const quote = /^[“‘"]/.test(line) ? el('span', 'hang', line[0]) : null
  return el('span', 'line', ...(quote ? [quote] : []), ...inline(quote ? line.slice(1) : line, scope))
}
// Paragraphs. `scope` is { n } for a section's own text (with noteAt for its English): the drawers' English words
// are matched there by the section's Chinese. Each call is one block: a drawer is underlined once in it.
let blocks = 0
const text = (body, scope = null) => {
  const block = String(++blocks)
  return body.split('\n\n').map((p) => {
    const node = p.includes('\n')
      ? el('p', 'verse', ...p.split('\n').map((line) => verseLine(line, scope?.noteAt ? scope : null)))
      : el('p', '', ...inline(p, scope?.noteAt ? scope : null))
    node.dataset.block = block
    if (scope?.n) node.dataset.n = scope.n
    return node
  })
}
const named = (node, name) => {
  node.setAttribute('aria-label', name)
  return node
}
const details = (name, ...body) => el('details', '', el('summary', '', name), ...body)
const button = (title, action) => Object.assign(el('button', '', title), { onclick: action })
// A practice has a stable id in its address; sections and chapters use their number.
const hrefOf = (type, i) => type + '/' + (type === 'practice' ? books.practice[i - 1].id : i)
// The 1-based place of a practice, from an id or an old number; 0 when there is none.
function practiceAt(ref) {
  if (/^[1-9]\d*$/.test(ref)) return books.practice[ref - 1] ? Number(ref) : 0
  return books.practice.findIndex((p) => p.id === ref) + 1
}
function list(items, type) {
  const grid = el('div', 'list')
  for (const s of items) {
    const i = books[type].indexOf(s) + 1
    const a = route(hrefOf(type, i), s.title)
    if (!s.group) a.prepend(el('span', 'number', numbered(i)))
    grid.append(a)
  }
  return grid
}
const books = globalThis.diamondBook || {}
const types = {
  p: 'The Diamond Sutra',
  practice: 'Touching the earth',
  history: 'A history of the sutra',
}
const index = (type) => (type === 'p' ? 'contents' : type)
const part = (type) => ({ p: 'Section', history: 'Chapter', practice: 'Meditation' })[type]
function home() {
  const last = Number(storeRead('diamond:last'))
  const resume = books.p[last - 1]
  const hero = el(
    'section',
    'hero',
    landscape(),
    el(
      'div',
      'cover',
      Object.assign(label('金 剛 般 若 波 羅 蜜 經'), { lang: 'zh-Hant' }),
      heading('h1', 'The Diamond Sutra'),
      el('p', 'tagline', 'Where do I end?'),
      el(
        'div',
        'actions',
        route(
          'p/' + (resume ? last : 1),
          resume ? 'Continue · ' + numbered(last) + '  →' : 'Begin reading  →',
          'primary',
        ),
        route('draw', 'Draw a section', 'secondary'),
      ),
    ),
  )
  const intro = el(
    'div',
    'intro',
    heading('h2', 'The dialogue'),
    route('all', 'Read continuously  →'),
  )
  return [hero, recentDraws(), intro, list(books.p, 'p')]
}
// The cover's last three draws, newest first; always a node, so another tab's change can replace it in place.
function recentDraws() {
  const recent = state.journal.draws
    .filter((d) => books.p[d.unit - 1])
    .slice(-3)
    .reverse()
  const box = el('div', 'recent')
  if (recent.length)
    box.append(
      heading('h2', 'Recent draws'),
      ...recent.map((d) =>
        route('p/' + d.unit, numbered(d.unit) + ' · ' + books.p[d.unit - 1].title + '  →'),
      ),
    )
  else box.hidden = true
  return box
}
function contents(type) {
  const data = books[type]
  const blurb = {
    p: 'A conversation between the Buddha and Subhūti in thirty-two sections.',
    practice:
      'Short practices, and six bows inspired by Thích Nhất Hạnh. Bow to the earth, sit with both feet on the floor, or rest a hand on your knee. Pause anywhere. Leave out anything you like.',
    history:
      'From a bowl in Śrāvastī to a cave at Dunhuang. A book travels through the hands of people who hear it, argue with it and give it away.',
  }
  const short = data.filter((s) => s.group === 'short')
  const rest = data.filter((s) => s.group !== 'short')
  return [
    el(
      'section',
      'opening',
      label(
        type === 'practice'
          ? data.filter((x) => x.group === 'short').length + ' short practices · 6 bows'
          : data.length + ' ' + part(type) + 's',
      ),
      heading('h1', types[type]),
      ...text(blurb[type]),
      type === 'p'
        ? route('all', 'Read continuously  →', 'primary')
        : type === 'history' && lastChapter()
          ? el(
              'div',
              'continue',
              wayBack('primary', (n) => 'Continue · Chapter ' + n + '  →'),
              // A reader further on, or finished, can start over.
              ...(lastChapter().n > 1 ? [route('history/1', 'Begin again at Chapter 1', 'again')] : []),
            )
          : route(hrefOf(type, data.indexOf(short[0] || data[0]) + 1), 'Begin  →', 'primary'),
      ...(type === 'history' ? [sideTrips()] : []),
    ),
    ...(short.length
      ? [heading('h2', 'Short practices'), list(short, type), heading('h2', 'Six bows')]
      : []),
    list(rest, type),
  ]
}
// "Words in this section": glossary characters and words whose Chinese occurs in this section's Chinese.
// Longer words come first (次第 before 第). The Chinese keeps its words exactly: each character is a button.
// The glossary loads on first use (a page with drawer links or Chinese), never with the cover.
// The data files after the first three load on first use, never with the cover: one fetch each, and a failed
// fetch is tried again at the next call.
const dataLoads = {}
function loadData(name) {
  if (books[name]) return Promise.resolve(books[name])
  // The offline copy carries every file it has: there is nothing to fetch.
  if (books.offline) return Promise.reject(Error('offline: no ' + name))
  dataLoads[name] ||= fetch('/data/' + name + '.json')
    .then((res) => {
      if (!res.ok) throw Error(res.status)
      return res.json()
    })
    .then((data) => {
      backlinks = undefined // "Appears in" is built again with the new file
      failedExtras.delete(name)
      return (books[name] = data)
    })
    .catch((error) => {
      delete dataLoads[name]
      throw error
    })
  return dataLoads[name]
}
let termWanted = null // the drawer link tapped last, until its glossary arrives
const loadGlossary = () => loadData('glossary')
const knownTerm = (id) => Boolean(books.glossary && Object.hasOwn(books.glossary, id))
// Once the glossary is here: links to unknown ids become plain words, each section gets its chips, the drawers'
// English words are underlined, and the characters the drawers explain take the accent colour.
function settleTerms() {
  for (const term of main.querySelectorAll('button.term'))
    if (!knownTerm(term.dataset.term)) term.replaceWith(...term.childNodes)
  for (const slot of main.querySelectorAll('.chips-slot'))
    slot.replaceWith(...chips(books.p[slot.dataset.n - 1]))
  underline(main)
  markGlossed(main)
}
// The drawers' English words in the paragraphs under `root` (an element or a list of nodes) become drawer links:
// the first mention of each drawer in a block (one text(): a section's English, its note, a chapter). The words
// do not change: only their buttons are added. `skip` is the drawer being shown, which does not link to itself.
let findTerms = null
function underline(root, skip = null) {
  if (!books.glossary) return
  findTerms ||= termMatcher(books.glossary)
  const paras = (Array.isArray(root) ? root : [root]).flatMap((r) =>
    r.matches?.('p[data-block]') ? [r] : [...(r.querySelectorAll?.('p[data-block]') || [])],
  )
  const seen = new Map() // block → the drawers named in it
  for (const p of paras) {
    const block = p.dataset.block
    if (!seen.has(block)) {
      const named = new Set()
      const phrases = [] // the words of the links already there: a word inside one of them is not linked again
      for (const q of paras)
        if (q.dataset.block === block)
          for (const t of q.querySelectorAll('button.term')) {
            named.add(t.dataset.term)
            phrases.push(t.textContent)
          }
      seen.set(block, { named, phrases })
    }
    if (p.dataset.terms) continue // already done
    p.dataset.terms = 'done'
    const zh = p.dataset.n ? books.p[p.dataset.n - 1].zh : null
    const walk = document.createTreeWalker(p, NodeFilter.SHOW_TEXT)
    const nodes = []
    while (walk.nextNode()) if (!walk.currentNode.parentElement.closest('button, a')) nodes.push(walk.currentNode)
    for (const node of nodes) {
      const { named, phrases } = seen.get(block)
      const parts = findTerms(node.data, { zh, seen: named, skip, inside: phrases })
      if (parts.length > 1 || typeof parts[0] !== 'string')
        node.replaceWith(...parts.map((x) => (typeof x === 'string' ? x : termButton(x.id, x.text))))
    }
  }
}
// Where a section's chips go once the glossary has loaded.
function chipsSlot(n) {
  const slot = el('div', 'chips-slot')
  slot.hidden = true
  slot.dataset.n = n
  return slot
}
function chips(s) {
  const found = Object.entries(books.glossary || {})
    .filter(([, g]) => ['character', 'word'].includes(g.kind) && g.zh && s.zh.includes(g.zh))
    .sort((a, b) => b[1].zh.length - a[1].zh.length)
  if (!found.length) return []
  return [
    el(
      'div',
      'chips',
      label('Words in this section'),
      ...found.map(([id, g]) => {
        const chip = termButton(id, Object.assign(el('span', 'zh', g.zh), { lang: 'zh-Hant' }))
        chip.className = 'term chip'
        const gloss = g.title.split(' · ')[1]
        if (gloss) chip.append(' ' + gloss)
        return chip
      }),
    ),
  ]
}
// What "In the margin" holds: the note, a Sanskrit parallel for some sections, and the section's practices.
// The details at the end and the sheet opened from the phrase in the text show the same nodes.
const PARALLELS = {
  3: 'The Sanskrit here uses saṃjñā for the notion of a living being. The same word can mean perception. I wonder when noticing you turns into deciding who you are.',
  10: 'The Sanskrit gives us cittam, heart or mind, and apratiṣṭhitam, without a resting place. I hear both halves in the Chinese. The heart can arise. It doesn’t have to move in.',
}
// Another voice in the margin: a card with a small line drawing, the words, and who they were.
const SVG = 'http://www.w3.org/2000/svg'
function voiceArt(name) {
  const svg = document.createElementNS(SVG, 'svg')
  svg.setAttribute('viewBox', '0 0 64 64')
  svg.setAttribute('class', 'voice-art')
  svg.setAttribute('aria-hidden', 'true')
  for (const d of VOICE_ART[name] || []) {
    const path = document.createElementNS(SVG, 'path')
    path.setAttribute('d', d)
    path.setAttribute('pathLength', '1') // the stroke draws itself in (book.css)
    svg.append(path)
  }
  return svg
}
let voiceIds = 0
function voiceCard(s) {
  const who = VOICES[s.voice.by]
  const elsewhere = books.p.filter((x) => x.voice?.by === s.voice.by && x.n !== s.n)
  const about = details(
    'Who was ' + who.name + '?',
    ...text(who.about),
    ...(elsewhere.length
      ? [
          el(
            'p',
            'voice-also',
            who.he + ' speaks in the margin of ',
            ...elsewhere.flatMap((x, i) => [
              i ? (i === elsewhere.length - 1 ? ' and ' : ', ') : '',
              route('p/' + x.n + '/note', 'Section ' + x.n),
            ]),
            '.',
          ),
        ]
      : []),
    ...who.sources.map((v) => link(v.url, v.title + ' ↗', 'source')),
  )
  about.dataset.name = 'voice-' + s.n
  about.className = 'voice-who'
  const card = el(
    'aside',
    'voice voice-' + s.voice.art,
    el(
      'div',
      'voice-head',
      voiceArt(s.voice.art),
      el(
        'div',
        '',
        el('div', 'label', 'Another voice'),
        Object.assign(el('p', 'voice-name', who.name), { id: 'voice-name-' + ++voiceIds }),
        el('p', 'voice-book', who.dates + ' · ' + who.book),
      ),
    ),
    // The note's scope: a character or word drawer matches here as in the note.
    ...text(s.voice.text, { n: s.n }),
    about,
  )
  card.setAttribute('aria-labelledby', 'voice-name-' + voiceIds) // unique: the page and the sheet both hold a card
  return card
}
function margin(s) {
  const practices = books.practice.filter((b) => b.n === s.n)
  return [
    ...text(s.note, { n: s.n }),
    ...(s.voice ? [voiceCard(s)] : []),
    ...(PARALLELS[s.n]
      ? [
          ...text(PARALLELS[s.n]),
          link(
            'https://gretil.sub.uni-goettingen.de/gretil/corpustei/transformations/html/sa_vajracchedikA-prajJApAramitA.htm',
            'Compare the Sanskrit at GRETIL ↗',
            'source',
          ),
        ]
      : []),
    ...(practices.length
      ? [
          label('Touching the earth'),
          ...practices.map((b) =>
            route(hrefOf('practice', books.practice.indexOf(b) + 1), b.title + '  →'),
          ),
        ]
      : []),
  ]
}
function marginView(n) {
  const view = () => {
    const s = books.p[n - 1]
    const nodes = margin(s)
    underline(nodes)
    return { kind: 'In the margin', title: 'Section ' + n + ' · ' + s.title, nodes }
  }
  view.key = 'margin:' + n
  return view
}
// A character's drawer. A character in a section's column knows its place there, so the drawer gives the reading
// the sutra uses at that place (sources/readings.json) and plays it first.
const hereCache = new Map() // section → its places' readings
function charView(button) {
  const c = button.dataset.char
  const n = Number(button.dataset.n)
  const view = () => {
    let here
    if (n) {
      if (!hereCache.has(n)) hereCache.set(n, hereReadings(books.p[n - 1].zh, books.readings))
      here = hereCache.get(n).get(Number(button.dataset.at))
    } else if (button.dataset.run) {
      here = hereReadings(button.dataset.run, books.readings).get(Number(button.dataset.i))
    }
    // The drawers that hold this character: character and word drawers first, then the shortest.
    const drawers = Object.entries(books.glossary || {})
      .filter(([, g]) => g.zh?.includes(c))
      .sort(
        ([, a], [, b]) =>
          ['character', 'word'].includes(b.kind) - ['character', 'word'].includes(a.kind) ||
          a.zh.length - b.zh.length,
      )
      .slice(0, 6)
      .map(([id, g]) => termButton(id, el('span', '', ...han(g.title))))
    return charDrawer(c, books.lexicon[c], here, drawers)
  }
  // Everything the drawer needs, so a kept trail can build it again (viewOf).
  view.key = ['char', c, button.dataset.n, button.dataset.at, button.dataset.run, button.dataset.i]
    .map((x) => encodeURIComponent(x ?? ''))
    .join(':')
  return view
}
// The Sanskrit of a section (data/sanskrit.json, P. L. Vaidya's edition at GRETIL), loaded when "Read the Sanskrit"
// first opens. Its 32 sections are the edition's; they follow the Chinese divisions closely.
function sanskritBlock(n) {
  const slot = el('div', 'sanskrit-slot')
  slot.dataset.n = n
  const block = details('Read the Sanskrit', ...differs(books.p[n - 1]), slot)
  block.dataset.name = 'sanskrit-' + n
  return block
}
// A section's `differs`: where Kumārajīva's Chinese and this Sanskrit say different things, each in its own words
// with an English, at the top of "Read the Sanskrit" ("#/p/N/sanskrit" opens it there). It is in sections.json,
// so it shows before the Sanskrit loads.
// A label that a screen reader lists among the headings, with the label's look.
const heading3 = (node) => {
  node.setAttribute('role', 'heading')
  node.setAttribute('aria-level', '3')
  return node
}
function differs(s) {
  const d = s?.differs
  if (!d) return []
  // A Chinese mark of punctuation stays on the line of the character before it.
  const keep = (words) =>
    words
      .split(/(\p{Script=Han}[、，。！？：；]+)/u)
      .flatMap((t, i) => (i % 2 ? [el('span', 'nowrap', ...hanTap(t))] : hanTap(t)))
  const quote = (cls, words, lang) => Object.assign(el('p', cls, ...(lang === 'zh-Hant' ? keep(words) : [words])), { lang })
  const box = el(
    'div',
    'differs',
    heading3(label('Where the Chinese and the Sanskrit differ')),
    ...text(d.body),
    label('The Chinese'),
    quote('zh-quote', d.zh, 'zh-Hant'),
    ...text(d.zhEn),
    label('The Sanskrit'),
    quote('sanskrit', d.sa, 'sa-Latn'),
    ...text(d.saEn),
    ...(d.after ? text(d.after) : []),
  )
  return [box]
}
function fillSanskrit(block) {
  const slot = block.querySelector('.sanskrit-slot:not([data-state])')
  if (!slot) return
  const show = () => {
    const sa = books.sanskrit
    const n = Number(slot.dataset.n)
    const lines = (t) => Object.assign(el('p', 'sanskrit', t), { lang: 'sa-Latn' })
    slot.dataset.state = 'shown'
    slot.replaceChildren(
      ...(n === 1 ? [lines(sa.title)] : []),
      lines(sa.sections[n - 1]),
      ...(n === books.p.length ? [lines(sa.end)] : []),
      el(
        'p',
        'sanskrit-source',
        'P. L. Vaidya’s edition (1961), entered by the Digital Sanskrit Buddhist Canon Input Project, via GRETIL. ' +
          sa.source.changes +
          ' ',
        link(sa.source.licenseUrl, sa.source.license + ' ↗'),
      ),
      link(sa.source.url, 'The Sanskrit at GRETIL ↗', 'source'),
      route('about/sanskrit', 'Why the Chinese and the Sanskrit differ  →'),
    )
  }
  if (books.sanskrit) return show()
  const failed = () => {
    // Closing and opening it again tries again (the toggle listener clears the state).
    slot.dataset.state = 'failed'
    slot.replaceChildren(el('p', 'sanskrit-source', 'The Sanskrit didn’t load. Check the connection, then close this and open it again.'))
  }
  // A place restored after the wait for the Sanskrit failed: no second request now.
  if (failedExtras.has('sanskrit') && block.dataset.restoring) return failed()
  slot.dataset.state = 'loading'
  slot.replaceChildren(el('p', 'sanskrit-source', 'Opening the Sanskrit…'))
  loadData('sanskrit').then(() => {
    if (!slot.isConnected) return
    show()
    // A place restored while the Sanskrit was still missing: if the reader has not moved, go to the place again.
    if (restored && scrollY === restored.at) restoreAgain()
  }, () => slot.isConnected && failed())
}
const columns = new WeakMap() // a built slot → its column (its sideways place)
// The Chinese of a section as columns (js/core/column.js), built when "Read the Chinese" first opens: #/all
// holds every section, and most readers never open most of them. Each character is a button for its drawer.
function chineseSlot(n) {
  const slot = el('div', 'chinese-slot')
  slot.dataset.n = n
  return slot
}
function fillChinese(details) {
  const slot = details.querySelector('.chinese-slot:empty')
  if (!slot) return
  const s = books.p[slot.dataset.n - 1]
  const column = zhColumn(s.zh, {
    char: (cell) => {
      const b = Object.assign(el('button', 'han', cell.c), { type: 'button' })
      b.dataset.char = cell.c
      b.dataset.at = cell.at
      b.dataset.n = s.n
      b.setAttribute('aria-haspopup', 'dialog')
      return b
    },
    layoutKey: 'diamond:column',
    label: 'Section ' + s.n + ' in Chinese, read from top to bottom, right to left',
  })
  slot.append(column.view)
  columns.set(slot, column)
  if (books.glossary) markGlossed(slot)
}
// Characters that a character or word drawer explains show in the accent colour. A slot not yet built is skipped.
function markGlossed(root) {
  const slots = root.matches?.('.chinese-slot') ? [root] : root.querySelectorAll?.('.chinese-slot') || []
  for (const slot of slots) {
    if (!slot.firstChild) continue
    const zh = [...books.p[slot.dataset.n - 1].zh]
    const covered = new Set()
    for (const g of Object.values(books.glossary))
      if (['character', 'word'].includes(g.kind) && g.zh)
        for (const form of g.zh.split(' · ')) {
          const word = [...form]
          for (let i = 0; i + word.length <= zh.length; i++)
            if (word.every((c, k) => zh[i + k] === c)) word.forEach((_, k) => covered.add(i + k))
        }
    for (const b of slot.querySelectorAll('button.han'))
      b.classList.toggle('glossed', covered.has(Number(b.dataset.at)))
  }
}
function reading(s, continuous = false) {
  const question = () => {
    const node = el('p', 'question', ...inline(s.question))
    node.dataset.block = String(++blocks)
    node.dataset.n = s.n
    return node
  }
  return [
    ...text(s.en, { n: s.n, noteAt: s.noteAt }),
    details(
      'Read the Chinese',
      chineseSlot(s.n),
      // With the glossary here already, the chips go in now, before the place is restored.
      ...(books.glossary ? chips(s) : [chipsSlot(s.n)]),
      route('about', 'About the source  →'),
    ),
    sanskritBlock(s.n),
    details('In the margin', ...margin(s)),
    ...(continuous
      ? [route('p/' + s.n, 'Reflect on section ' + s.n + '  →', 'quiet')]
      : [
          reflectionBox(s, label('A question to sit with'), question()),
          ...(FOUR_LINES.test(s.zh) ? [route('four-lines', 'Four lines · X is not X  →', 'quiet')] : []),
          ...(books.practice.some((b) => b.n === s.n && b.id === 'one-minute')
            ? []
            : [route('practice/one-minute', 'Touch the earth · one minute  →', 'quiet')]),
        ]),
  ]
}
// Steps shown one breath at a time, or all at once.
function breaths(steps) {
  // How many are shown is part of the reader's place: Back and reload return to it.
  const kept = Number(history.state?.breaths)
  let shown = Math.min(Math.max(Number.isInteger(kept) ? kept : 1, 1), steps.length)
  const lines = steps.map((line, i) =>
    Object.assign(el('li', '', ...inline(line)), { hidden: i >= shown }),
  )
  const list = el('ol', 'breaths', ...lines)
  list.setAttribute('aria-live', 'polite')
  // Each new breath is announced while focus stays on "Next breath". When the buttons go, focus moves to
  // the first line just shown, with the live region off so nothing is read twice.
  const reveal = (upTo) => {
    const first = lines[shown]
    const last = upTo === lines.length
    if (last) list.removeAttribute('aria-live')
    for (const line of lines.slice(shown, upTo)) line.hidden = false
    shown = upTo
    keep({ ...history.state, breaths: shown })
    if (!last) return
    const focused = [next, all].includes(document.activeElement)
    next.hidden = all.hidden = true
    first.tabIndex = -1
    if (focused) first.focus({ preventScroll: true })
  }
  const next = button('Next breath', () => reveal(shown + 1))
  const all = button('Show all', () => reveal(lines.length))
  all.className = 'quiet'
  next.hidden = all.hidden = shown === lines.length
  return [list, el('div', 'actions', next, all)]
}
function page(type, n) {
  const data = books[type],
    s = data[n - 1]
  const where = s.group === 'short' ? 'A short practice' : part(type) + ' ' + numbered(n)
  const body = el(
    'article',
    'page',
    route(index(type), types[type] + '  /  ' + where, 'label'),
    heading('h1', s.title),
  )
  if (type === 'history') storeSave('diamond:history:last', String(n))
  if (type === 'p') {
    storeSave('diamond:last', String(n))
    body.append(...reading(s))
  } else {
    body.append(
      plate(type, n, s.plate),
      ...(type === 'history' ? (s.art || []).flatMap(figure) : []),
      ...(s.body ? text(s.body) : []),
    )
    if (s.steps) body.append(...breaths(s.steps))
    if (s.note) body.append(...text(s.note))
    if (type === 'practice' && s.sources)
      body.append(...s.sources.map((v) => link(v.url, v.title + ' ↗', 'source')))
    if (type === 'history') {
      body.append(
        details('Sources', ...s.sources.map((v) => link(v.url, v.title + ' ↗', 'source'))),
      )
      // After Sources: a block that may arrive later never shifts which <details> a return opens.
      if (books.timeline && s.era) body.append(elsewhere(s.era, n))
      if (n === 8)
        body.append(route('practice/mirror', 'Practice · Cleaning the mirror  →', 'source'))
    } else
      body.append(
        route('p/' + s.n, 'Read section ' + s.n + ' · ' + books.p[s.n - 1].title + '  →', 'source'),
      )
  }
  // Previous and Next stay inside a group: the short practices, or the numbered pages.
  const siblings = data.filter((x) => x.group === s.group)
  const at = siblings.indexOf(s)
  const [before, after] = [siblings[at - 1], siblings[at + 1]].map((x) =>
    x ? data.indexOf(x) + 1 : 0,
  )
  const pages = named(
    el(
      'nav',
      'steps',
      before ? route(hrefOf(type, before), '←  Previous') : route(index(type), '←  Contents'),
      after
        ? route(hrefOf(type, after), 'Next  →', 'primary')
        : route(index(type), 'Contents  ↑', 'primary'),
    ),
    'Pages',
  )
  body.insertBefore(pages, body.querySelector('.reflection'))
  if (type === 'history') body.append(sideTrips())
  return [body]
}
function continuous() {
  const book = el('div', 'page', heading('h1', types.p))
  for (const s of books.p)
    book.append(
      el(
        'section',
        'chapter',
        label('Section ' + numbered(s.n)),
        heading('h2', s.title),
        ...reading(s, true),
      ),
    )
  book.append(route('practice', 'Touching the earth  →', 'primary'))
  return [book]
}
function journal() {
  return [journalPage({ sections: books.p, route })]
}
function drawPage() {
  // Focus moves to the result heading, which announces it; no live region, so it is read once.
  const result = el('div', 'draw-result')
  const show = (n, fresh = true) => {
    const s = books.p[n - 1]
    const title = heading('h2', s.title)
    title.tabIndex = -1
    fill(
      result,
      ...(storageBlocked() ? [el('p', '', STORAGE_WARNING)] : []),
      label('Section ' + numbered(n)),
      title,
      el('p', 'first-line', plainText(s.en.split('\n\n')[0])),
      el(
        'div',
        'actions',
        route('p/' + n, 'Read section ' + n + '  →', 'primary'),
        Object.assign(
          button('Draw again', () => {
            keep({ ...history.state, drawn: undefined })
            render()
            main.querySelector('.draw-figure')?.scrollIntoView?.({ block: 'start' })
            main.querySelector('.draw-go')?.focus({ preventScroll: true })
          }),
          { className: 'quiet' },
        ),
      ),
      // Sync is offered after a draw, until the reader turns it on or taps Not now.
      syncOffered() ? syncUi.syncCard() : null,
    )
    // The button that had focus is gone: the reader goes on from the result.
    if (!fresh || !title.isConnected) return
    title.focus({ preventScroll: true })
    const still = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    result.scrollIntoView?.({ block: 'start', behavior: still ? 'auto' : 'smooth' })
  }
  const shown = books.p[history.state?.drawn - 1] ? history.state.drawn : 0
  const figure = basket({
    shown,
    onDraw() {
      const n = drawTicket()
      state.change((j) => {
        journalStore.recordDraw(j, { unit: n })
      })
      keep({ ...history.state, drawn: n })
      return n
    },
    done: show,
  })
  if (shown) show(shown, false)
  return [
    el(
      'article',
      'page draw',
      label('Salākā · a meal ticket'),
      heading('h1', 'Draw a section'),
      ...text(
        'Like the meal tickets an early monastery stirred in a basket and handed out. Each of the thirty-two sections has the same chance.',
      ),
      figure,
      result,
      route('draw/how', 'How the draw works', 'source'),
    ),
  ]
}
function drawHow() {
  return [
    el(
      'article',
      'page',
      route('draw', 'Draw a section', 'label'),
      heading('h1', 'How the draw works'),
      ...text(
        'In the monasteries of early India, lay supporters sometimes offered a meal to a few monks rather than to all of them. The commentary on the monastic rules, the Samantapāsādikā, tells how such meals were shared out. Each ticket, a stick of heartwood or a slip of bamboo or palm leaf, named a household’s meal. A distributor put all the tickets in a basket or a fold of his robe and stirred them again and again, from the bottom to the top. Then he handed them out in order of seniority, from the eldest monk down. No monk chose which household would feed him.\n\nThe draw here borrows that picture: the stirred basket, and a ticket nobody chose. Nothing says anyone chose teachings this way. The thirty-two sections are later reading aids.\n\nThere’s a gentle irony I like. In Section 1 the Buddha goes for food from house to house in order, 次第. A meal by ticket and a meal in order: two ways of not choosing who feeds you.\n\nYour browser picks the section with its secure random numbers, before the basket moves. Each section has exactly one chance in thirty-two. The tickets go back after every draw.',
      ),
      link(
        'https://www.wisdomlib.org/buddhism/book/vinaya-3-the-cullavagga/d/doc370293.html',
        'Vinaya, Cullavagga 6.21: meals by ticket ↗',
        'source',
      ),
      link(
        'https://epitaka.org/en/book/Sp-iv/sal%C4%81kabhattakath%C4%81-450',
        'Samantapāsādikā: the account of meal tickets ↗',
        'source',
      ),
      route('draw', 'Draw a section  →', 'primary'),
    ),
  ]
}
const KINDS = {
  person: 'Person',
  place: 'Place',
  idea: 'Idea',
  word: 'Word',
  character: 'Chinese character',
  deity: 'Gods and beings',
  story: 'Story',
  text: 'Text',
  event: 'Event',
  art: 'Art',
  language: 'Language',
}
// Where each drawer is linked from: sections, chapters, practices and other drawers. Built once, on first use.
let backlinks
function appearsIn(id) {
  if (!backlinks) {
    backlinks = new Map()
    const add = (field, place) => {
      for (const part of parseMarkup(field || '')) {
        if (typeof part === 'string') continue
        const list = backlinks.get(part.id) || []
        if (!list.some((x) => x.key === place.key && x.name === place.name)) list.push(place)
        backlinks.set(part.id, list)
      }
    }
    for (const s of books.p)
      for (const field of [s.en, s.note, s.voice?.text, s.question])
        add(field, { key: 'p/' + s.n, name: 'Section ' + s.n + ' · ' + s.title })
    books.history.forEach((h, i) =>
      add(h.body, { key: 'history/' + (i + 1), name: 'Chapter ' + (i + 1) + ' · ' + h.title }),
    )
    books.practice.forEach((p, i) => {
      for (const field of [p.body, p.note, ...(p.steps || [])])
        add(field, { key: hrefOf('practice', i + 1), name: p.title })
    })
    for (const [term, g] of Object.entries(books.glossary || {}))
      for (const field of [g.body, g.more]) add(field, { key: 'term:' + term, name: g.title, term })
    // The Four lines page, once its file has loaded (a new file builds this list again).
    for (const part of books['four-lines']?.parts || [])
      for (const x of [part, ...(part.sub || [])]) add(x.body, { key: 'four-lines', name: 'Four lines' })
    // Timeline events and map routes name their drawers by id, not with markup.
    const point = (id, place) => add('[[x|' + id + ']]', place)
    for (const e of books.timeline || [])
      if (e.id)
        point(e.id, { key: 'timeline', name: 'Timeline · ' + yearText(e.from, e.to, e.approx) })
    for (const r of books.routes || [])
      for (const id of [r.who, ...r.stages.flatMap((st) => [st.from, st.to])])
        if (id) point(id, { key: 'map', name: 'Map · ' + r.title })
  }
  return (backlinks.get(id) || []).filter((place) => place.term !== id)
}
function termButton(id, name) {
  const term = el('button', 'term', name)
  term.type = 'button'
  term.setAttribute('aria-haspopup', 'dialog')
  term.dataset.term = id
  return term
}
// A drawer: what the glossary knows about one person, place, idea, being, story or character.
function drawerView(id) {
  const view = () => {
    const g = books.glossary[id]
    const forms = []
    // A character's title already starts with it.
    if (g.zh && !g.title.startsWith(g.zh))
      forms.push(Object.assign(el('span', 'zh', g.zh), { lang: 'zh-Hant' }))
    // The language's name opens its own drawer (what Sanskrit and Pāli are), except inside that drawer.
    const tongue = (key, name) =>
      key !== id && books.glossary[key] ? termButton(key, name) : name
    if (g.sa)
      forms.push(el('span', '', tongue('sanskrit', 'Sanskrit'), ' ', Object.assign(el('span', 'foreign', g.sa), { lang: 'sa-Latn' })))
    if (g.pi)
      forms.push(el('span', '', tongue('pali', 'Pāli'), ' ', Object.assign(el('span', 'foreign', g.pi), { lang: 'pi-Latn' })))
    // The page under the sheet is where the reader already is: it is left out.
    // The timeline at a century is still the timeline, and Four lines at a part is still Four lines.
    const [kind, at] = location.hash.slice(2).split('/')
    const here = ['timeline', 'map', 'four-lines'].includes(kind) ? kind : [kind, at].filter(Boolean).join('/')
    const places = appearsIn(id).filter((place) => place.key !== here)
    const nodes = [
        ...(forms.length ? [el('p', 'forms', ...forms)] : []),
        ...(g.dates ? [el('p', 'dates', g.dates)] : []),
        ...text(g.body),
        ...(g.art?.length ? figure(g.art[0]) : []),
        ...(g.place ? [locator(id)] : []),
        ...(g.more ? [details('More', ...text(g.more))] : []),
        ...(places.length
          ? [
              el(
                'div',
                'appears',
                label('Appears in'),
                ...places.map((place) =>
                  place.term
                    ? termButton(place.term, el('span', '', ...han(place.name)))
                    : route(place.key, place.name + '  →'),
                ),
              ),
            ]
          : []),
        details('Sources', ...g.sources.map((v) => link(v.url, v.title + ' ↗', 'source'))),
    ]
    underline(nodes, id)
    return { kind: KINDS[g.kind] || 'Note', title: el('span', '', ...han(g.title)), nodes }
  }
  view.key = 'drawer:' + id // the sheet goes back to an open drawer and does not stack it again
  return view
}
// A drawer as a page of its own ("#/drawer/ID"), so another site can link to it. The Library does.
function drawerPage(id) {
  const { kind, title, nodes } = drawerView(id)()
  // "More" is open: the words the Library found can be in it.
  const more = nodes.find((node) => node.matches?.('details') && node.querySelector('summary').textContent === 'More')
  if (more) more.open = true
  return [
    el(
      'article',
      'page drawer-page',
      label(kind),
      el('h1', '', title),
      ...nodes,
      route('contents', 'Read the sutra  →', 'primary'),
    ),
  ]
}
// A work of art: the image takes its space before it loads (width and height), so the page keeps its place.
// The offline copy has no images: the caption and the link to the image stay.
function artImage(a, lazy) {
  const img = el('img')
  img.src = a.file
  img.alt = a.alt
  img.width = a.w
  img.height = a.h
  img.decoding = 'async'
  if (lazy) img.loading = 'lazy'
  return img
}
const artCredit = (a) => [a.creator, a.date].filter(Boolean).join(', ')
function artView(id) {
  return () => {
    const a = books.art[id]
    return {
      kind: 'Art',
      title: a.title,
      nodes: [
        // The words below describe the image, so the image itself is not read twice.
        ...(books.offline ? [] : [Object.assign(artImage(a, false), { alt: '' })]),
        el('p', '', a.alt),
        ...(a.story
          ? [
              el('p', 'art-story', a.story),
              link(a.storySource.url, a.storySource.title + '  ↗', 'source'),
            ]
          : []),
        el('p', 'dates', artCredit(a) + (a.collection ? ' · ' + a.collection : '')),
        el('p', 'dates', a.license),
        link(a.source, 'The image and its record  ↗', 'source'),
      ],
    }
  }
}
function figure(id) {
  const a = books.art?.[id]
  if (!a) return []
  const more = button('About this image', () => {
    noteLeft(more)
    remember()
    store()
    openSheet(artView(id), more)
  })
  more.className = 'quiet about-art'
  more.setAttribute('aria-haspopup', 'dialog')
  const caption = el('figcaption', '', el('span', 'art-title', a.title), ' · ' + artCredit(a))
  return [
    el(
      'figure',
      'art',
      // A tiny story: why this image sits here. It is part of the caption, so it is read with the image.
      ...(books.offline ? [] : [artImage(a, true)]),
      // The figcaption comes last, so the button or link goes inside it.
      el(
        'figcaption',
        '',
        ...caption.childNodes,
        // The story is a block of its own; without one, a line break puts the button on its own line.
        ...(a.story ? [el('span', 'art-story', a.story)] : [el('br')]),
        books.offline ? link(a.source, 'See the image  ↗', 'source') : more,
      ),
    ),
  ]
}
const LANES = [
  ['india', 'India'],
  ['china', 'China'],
  ['asia', 'Asia'],
  ['world', 'The wider world'],
]
// One event: its years, its sentence, and its drawer or chapter when it has one.
function eventItem(e, here = 0) {
  return el(
    'li',
    'event',
    el('span', 'when', yearText(e.from, e.to, e.approx)),
    ' ' + e.text,
    ...(e.id && knownTerm(e.id)
      ? [
          el(
            'span',
            'event-more',
            'More: ',
            termButton(e.id, el('span', '', ...han(plainText(books.glossary[e.id].title)))),
          ),
        ]
      : []),
    ...(e.chapter && e.chapter !== here
      ? [' ', route('history/' + e.chapter, 'Chapter ' + e.chapter + '  →', 'inline-source')]
      : []),
  )
}
const during = ([from, to]) =>
  books.timeline.filter((e) => e.from <= to && (e.to ?? e.from) >= from)
// What else was happening in the chapter's years, lane by lane.
function elsewhere(era, chapter) {
  const events = during(era)
  return details(
    'Elsewhere at this time · ' + yearText(era[0], era[1]),
    ...LANES.flatMap(([lane, name]) => {
      const here = events.filter((e) => e.region === lane)
      return here.length
        ? [
            el(
              'div',
              'lane',
              label(name),
              el('ul', 'events', ...here.map((e) => eventItem(e, chapter))),
            ),
          ]
        : []
    }),
    // The side trip at the chapter's end opens the whole timeline; this opens it at the chapter's own time.
    route('timeline/' + centuryOf(era[0]), 'This time in the timeline  →', 'source'),
  )
}
// The chapters are the history's path; the timeline and the map are side trips from it. A side trip opens
// from the contents and from every chapter, and its way back opens the chapter read last at the same place:
// the chapter's own visit comes back, with its scroll and its open <details>.
let lastChapterVisit = null // { n, token }: the history chapter on screen last, in this tab
let nextVisit = null // { hash, token }: a visit for the next render to open, when pushState was refused
const chapterVisitKey = 'diamond:history:visit'
function noteChapterVisit(n, token) {
  lastChapterVisit = { n, token }
  try {
    sessionStorage.setItem(chapterVisitKey, JSON.stringify(lastChapterVisit))
  } catch {}
}
// This tab's chapter first (memory, then sessionStorage); then the one stored from an earlier day.
function lastChapter() {
  let at = lastChapterVisit
  if (!at)
    try {
      at = JSON.parse(sessionStorage.getItem(chapterVisitKey))
    } catch {}
  if (at && books.history[at.n - 1]) return at
  const n = Number(storeRead('diamond:history:last'))
  return books.history[n - 1] ? { n } : null
}
function wayBack(cls, words) {
  const at = lastChapter()
  if (!at) return route('history/1', 'Begin the history  →', cls)
  const a = route('history/' + at.n, words(at.n, books.history[at.n - 1].title), cls)
  if (at.token)
    a.onclick = (event) => {
      if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey) return
      event.preventDefault()
      // The page being left keeps its place first; the page-wide click handler must not save the chapter instead.
      event.stopPropagation()
      noteLeft(a)
      remember()
      store()
      try {
        history.pushState({ visit: at.token }, '', a.getAttribute('href'))
      } catch {
        // No new history entry: the hash changes, and the next render still opens the chapter's visit.
        nextVisit = { hash: a.getAttribute('href'), token: at.token }
        location.hash = a.getAttribute('href')
        return
      }
      render()
    }
  return a
}
function sideTrips(here) {
  // On a side trip: the way back first, and the other trip as a quiet link (the h1 says where the reader is).
  if (here) {
    const other = here === 'timeline' ? route('map', 'Map  →', 'other') : route('timeline', 'Timeline  →', 'other')
    return named(
      el('nav', 'side-trips on-trip', wayBack('back', (n) => '←  Back to Chapter ' + n), other),
      'The way back',
    )
  }
  const name = label('Side trips, any time')
  name.id = 'side-trips-name'
  const trip = (path, title, words) => {
    const a = route(path, '', 'trip')
    a.replaceChildren(el('span', '', title), el('small', '', words))
    return a
  }
  const nav = el(
    'nav',
    'side-trips',
    name,
    trip('timeline', 'Timeline', 'the world around it'),
    trip('map', 'Map', 'where it went'),
  )
  nav.setAttribute('aria-labelledby', name.id)
  return nav
}
// At the end of a side trip: the way back onto the path.
function backToStory() {
  return named(
    el(
      'nav',
      'steps back-to-story',
      wayBack('primary', (n, title) => '←  Chapter ' + n + ' · ' + title),
    ),
    'Back to the history',
  )
}
function timelinePage() {
  const lane = LANES.some(([l]) => l === history.state?.lane) ? history.state.lane : 'all'
  const choose = (value, text) => {
    const b = button(text, () => {
      keep({ ...history.state, lane: value })
      render()
      main.querySelector('.switch [aria-pressed="true"]')?.focus({ preventScroll: true })
    })
    b.setAttribute('aria-pressed', String(value === lane))
    return b
  }
  const shown = books.timeline.filter((e) => lane === 'all' || e.region === lane)
  const centuries = [...new Set(shown.map((e) => centuryOf(e.from)))]
  const chapters = books.history.map((h, i) => ({ n: i + 1, h })).filter((c) => c.h.era)
  return [
    el(
      'article',
      'page wide-page timeline',
      route('history', 'A history of the sutra  /  Timeline', 'label'),
      heading('h1', 'Timeline'),
      sideTrips('timeline'),
      el(
        'p',
        '',
        'What was happening in India, China, the rest of Asia and the wider world while the sutra was heard, copied, printed and found. Dates before the modern era are often debated; “c.” marks a range scholars give.',
      ),
      switchGroup('Show', choose('all', 'All'), ...LANES.map(([l, name]) => choose(l, name))),
      ...centuries.map((c) => {
        const here = shown.filter((e) => centuryOf(e.from) === c)
        // A chapter pins to the first century on the page that its years reach.
        const pins = chapters.filter(
          (ch) =>
            centuries.find((k) => k >= centuryOf(ch.h.era[0]) && k <= centuryOf(ch.h.era[1])) === c,
        )
        const section = el('section', 'century', heading('h2', centuryText(c)))
        section.dataset.century = c
        section.append(
          ...(pins.length
            ? [
                el(
                  'p',
                  'pins',
                  ...pins.map((ch) =>
                    route('history/' + ch.n, 'Chapter ' + ch.n + ' · ' + ch.h.title + '  →'),
                  ),
                ),
              ]
            : []),
          el(
            'div',
            'lanes',
            ...LANES.filter(([l]) => lane === 'all' || l === lane).map(([l, name]) => {
              const items = here.filter((e) => e.region === l)
              return el(
                'div',
                'lane' + (items.length ? '' : ' empty'),
                label(name),
                el('ul', 'events', ...items.map(eventItem)),
              )
            }),
          ),
        )
        return section
      }),
      backToStory(),
    ),
  ]
}
// Places from the drawers, as the map draws them.
const placeOfTerm = (id) =>
  books.glossary[id]?.place && {
    id,
    name: plainText(books.glossary[id].title),
    ...books.glossary[id].place,
  }
const allPlaces = () =>
  Object.keys(books.glossary)
    .filter((id) => books.glossary[id].place)
    .map(placeOfTerm)
// A small map in a place's drawer: where it is, at a glance. The words above it say the same.
function locator(id) {
  const box = el('div', 'locator')
  const fill = () => {
    const at = placeOfTerm(id)
    box.append(drawMap(books.map, viewFor(books.map, [at]), { places: [at], small: true }))
  }
  if (books.map) fill()
  else loadData('map').then(fill, () => box.remove())
  return box
}
// A row of toggle buttons with a name for screen readers.
function switchGroup(name, ...buttons) {
  const group = el('div', 'switch', ...buttons)
  group.setAttribute('role', 'group')
  group.setAttribute('aria-label', name)
  return group
}
// A map label: the name before any comma or bracket ("Cave 17", "Jeta’s Grove").
const shortName = (name) => name.split(/[,(]/)[0].trim()
// Labels go right of their dot, or left, above or below: the first side that is clear of the labels before it.
function untangle(frame) {
  const placed = []
  const clear = (r) =>
    placed.every(
      (p) =>
        r.right + 3 < p.left ||
        r.left > p.right + 3 ||
        r.bottom + 2 < p.top ||
        r.top > p.bottom + 2,
    )
  const box = frame.getBoundingClientRect()
  for (const tag of frame.querySelectorAll('.dot-name')) {
    const dot = tag.parentElement
    // With no clear side the label stays hidden: the button keeps its name, and the list below names every place.
    let side
    for (side of ['', 'left', 'above', 'below', 'hide']) {
      dot.classList.remove('left', 'above', 'below', 'hide')
      if (side) dot.classList.add(side)
      if (side === 'hide') break
      const r = tag.getBoundingClientRect()
      if (
        clear(r) &&
        r.left >= box.left &&
        r.right <= box.right &&
        r.top >= box.top &&
        r.bottom <= box.bottom
      )
        break
    }
    if (side !== 'hide') placed.push(tag.getBoundingClientRect())
  }
}
let untangleOnResize = false
function mapPage() {
  const name = history.state?.view === 'world' ? 'world' : 'asia'
  const view = books.map.views[name]
  const [w0, e0, s0, n0] = view.window
  const inView = (p) => !!p && p.lon >= w0 && p.lon <= e0 && p.lat >= s0 && p.lat <= n0
  const places = allPlaces().filter(inView)
  const at = (id) => placeOfTerm(id)
  const lines = books.routes.map((r) => ({
    id: r.id,
    stages: r.stages
      .filter((st) => st.from && st.to && inView(at(st.from)) && inView(at(st.to)))
      .map((st) => ({ from: at(st.from), to: at(st.to), certainty: st.certainty })),
  }))
  // Places closer than 24 px at the map's width share one button. Route stops come first, so each journey
  // keeps its own dots; then plain names before numbered ones ("Dunhuang", not "Cave 17"), then shorter.
  const stops = new Set(books.routes.flatMap((r) => r.stages.flatMap((st) => [st.from, st.to])))
  // Places the sutra itself names (Śrāvastī, Jeta’s Grove) rank with the route stops.
  for (const s of books.p) for (const part of parseMarkup(s.en)) if (part.id) stops.add(part.id)
  const rank = (p) => [stops.has(p.id) ? 0 : 1, /\d/.test(p.name) ? 1 : 0, p.name.length]
  const before = (a, b) => {
    const [x, y] = [rank(a), rank(b)]
    return x[0] - y[0] || x[1] - y[1] || x[2] - y[2]
  }
  const room = 24 / Math.max(main.clientWidth || 0, 280)
  const groups = []
  for (const p of [...places].sort(before)) {
    const [x, y] = mapSpot(books.map, name, p.lon, p.lat)
    const near = groups.find(
      (g) => Math.hypot((g.x - x) / 100, ((g.y - y) / 100) * (view.height / view.width)) < room,
    )
    if (near) near.places.push(p)
    else groups.push({ x, y, places: [p] })
  }
  // One dot per button, drawn where the button is: the place its label names.
  const frame = el(
    'div',
    'map-frame',
    drawMap(books.map, name, {
      places: groups.map((g) => g.places[0]),
      routes: lines,
      labels: false,
    }),
  )
  for (const g of groups) {
    const names = g.places.map((p) => p.name).join(', ')
    const more = g.places.length > 1 ? ' +' + (g.places.length - 1) : ''
    const tag = el('span', 'dot-name', shortName(g.places[0].name) + more)
    tag.setAttribute('aria-hidden', 'true')
    const dot = el('button', g.places.length > 1 ? 'dot' : 'term dot', tag)
    dot.type = 'button'
    // The spoken name starts with the label a sighted reader sees, so voice control can use it.
    dot.setAttribute(
      'aria-label',
      names.startsWith(tag.textContent) ? names : tag.textContent + ': ' + names,
    )
    dot.setAttribute('aria-haspopup', 'dialog')
    dot.style.setProperty('--x', g.x + '%')
    dot.style.setProperty('--y', g.y + '%')
    if (g.places.length === 1) dot.dataset.term = g.places[0].id
    else
      dot.onclick = () => {
        noteLeft(dot)
        remember()
        store()
        openSheet(placesView(g.places), dot)
      }
    frame.append(dot)
  }
  ;(globalThis.requestAnimationFrame || setTimeout)(() => frame.isConnected && untangle(frame))
  if (!untangleOnResize) {
    untangleOnResize = true
    // A new width can join or split groups: the map page draws itself again (its place is kept).
    let lastWidth = main.clientWidth
    addEventListener('resize', () => {
      if (main.clientWidth === lastWidth) return
      lastWidth = main.clientWidth
      if (main.querySelector('.map-frame')) render()
    })
  }
  const choose = (value, text) => {
    const b = button(text, () => {
      keep({ ...history.state, view: value })
      render()
      main.querySelector('.switch [aria-pressed="true"]')?.focus({ preventScroll: true })
    })
    b.setAttribute('aria-pressed', String(value === name))
    return b
  }
  const stage = (st) => {
    const ends = [st.from, st.to].map((id) => (id ? at(id).name : 'not known'))
    return el(
      'li',
      '',
      el('strong', '', ends.join(' → ')),
      ' · ' + yearText(st.year[0], st.year[1], st.approx) + ' · ',
      { known: 'known', likely: 'likely', unknown: 'not known' }[st.certainty],
      el('br'),
      st.text + ' ',
      link(st.source.url, st.source.title + ' ↗', 'source inline-source'),
    )
  }
  return [
    el(
      'article',
      'page wide-page',
      route('history', 'A history of the sutra  /  Map', 'label'),
      heading('h1', 'Where the sutra went'),
      sideTrips('map'),
      switchGroup('Map view', choose('asia', 'Asia'), choose('world', 'Asia and Europe')),
      frame,
      el(
        'p',
        'legend',
        lines.some((l) => l.stages.some((st) => st.certainty !== 'known'))
          ? 'Tap a place for its drawer. Solid lines are journeys the sources tell; dashed lines are likely or not known.'
          : 'Tap a place for its drawer. The lines are journeys the sources tell.',
      ),
      ...books.routes.map((r) =>
        el(
          'section',
          'route',
          heading('h2', r.title),
          ...(r.who ? [termButton(r.who, plainText(books.glossary[r.who].title))] : []),
          el('ol', 'stages', ...r.stages.map(stage)),
        ),
      ),
      el(
        'div',
        'appears',
        label('Every place'),
        ...allPlaces()
          .sort((a, b) => a.name.localeCompare(b.name))
          .map((p) => termButton(p.id, p.name)),
      ),
      backToStory(),
      el(
        'p',
        'source',
        'Map: Natural Earth (public domain). Coastlines and rivers of today; no borders.',
      ),
    ),
  ]
}
function about() {
  return [
    el(
      'article',
      'page',
      label('About this translation'),
      heading('h1', 'A word about the words'),
      ...text(
        'I love the way Thích Nhất Hạnh reads the Diamond Sutra. I especially love the invitation to look for my continuations in people I may have met only once.\n\nThe English here is a new reading of Kumārajīva’s Chinese translation. AI helped write this edition. It hasn’t had an independent scholarly review. The Chinese follows the received text on Chinese Wikisource, with spacing normalized. The thirty-two divisions are later reading aids. The English titles are ours.',
      ),
      link(
        'https://zh.wikisource.org/wiki/金剛般若波羅蜜經_(鳩摩羅什)',
        'Read the Chinese source ↗',
        'source',
      ),
      Object.assign(heading('h2', 'The Sanskrit and the Chinese'), { id: 'sanskrit', tabIndex: -1 }),
      ...text(
        'The Chinese is itself a translation. The sutra was composed in India, and it survives in a Buddhist form of [[Sanskrit|sanskrit]]. Some scholars think the earliest copies may have been in another Indian language. Its Sanskrit name is Vajracchedikā Prajñāpāramitā, the perfection of wisdom that cuts like a diamond. No one knows how long before 401 it was composed. Guesses start in the first or second century.\n\n[[Kumārajīva|kumarajiva]]’s team made this Chinese in 401 or 402. As far as we know, that is older than any Sanskrit copy that survives. The Sanskrit copies we have are later manuscripts and fragments: some found near Khotan on the [[Silk Road|silk-road]], one among the [[Gilgit|gilgit]] manuscripts, first found in 1931, and one said to come from Bamiyan in Afghanistan, now in the Schøyen Collection. So the oldest witness to the sutra’s words is a translation.\n\nOthers translated it again from Sanskrit, among them Bodhiruci in 509, Paramārtha around 560, Dharmagupta around 605, Xuanzang in 648, and Yijing in 703. There are Tibetan translations and Central Asian versions too. Kumārajīva’s Chinese is the one most people chanted. It is the text of the printed scroll of 868, and the one Chan grew up with.\n\nOpen “Read the Sanskrit” under the Chinese to see the Sanskrit of each section. It comes from a modern edition, P. L. Vaidya’s (1961), so it doesn’t always say what Kumārajīva’s Chinese says. The manuscripts have no divisions. The edition uses the Chinese thirty-two, and the wording inside them often differs. I love finding the differences. In Section 26 the Sanskrit gives two verses, and Kumārajīva’s Chinese has only the first.',
      ),
      route('history/5', 'A room full of translators  →', 'source'),
      link('https://en.wikipedia.org/wiki/Diamond_Sutra', 'Wikipedia · Diamond Sutra ↗', 'source'),
      link(
        'https://gretil.sub.uni-goettingen.de/gretil/corpustei/transformations/html/sa_vajracchedikA-prajJApAramitA.htm',
        'The Sanskrit at GRETIL (CC BY-NC-SA 4.0) ↗',
        'source',
      ),
      heading('h2', 'Reading here'),
      ...text(
        'I’ve kept the repetitions. Sometimes I need to hear a question several times. Sometimes it takes me that long to notice that the answer has changed.\n\nOpen “In the margin” for a personal reading. The reflections, questions and meditations are ours. The historical chapters link to their sources.',
      ),
      route('history/12', 'Thích Nhất Hạnh and this practice  →', 'source'),
      ...text(
        'A phrase marked ✎ in the English opens that section’s margin note. Tap any Chinese character for its reading, its sound and its meanings. The readings and meanings come from the Unicode Unihan database. Where the sutra uses a Buddhist reading, such as bōrě for 般若, the reading follows Wiktionary. The Mandarin recordings are by Chen Wang (audio-cmn), under CC BY-SA. Where no recording fits, your device’s voice reads the character.',
      ),
      link('https://github.com/hugolpz/audio-cmn', 'The recordings (CC BY-SA) ↗', 'source'),
      link('https://www.unicode.org/charts/unihan.html', 'Unihan ↗', 'source'),
      ...text(
        'Your journal lives in this browser. If you turn on sync on the Journal page, a copy is also kept on our server, so that your other devices can get it. That copy is not end-to-end encrypted. “Delete synced copy” removes it from the server, and database backups expire within 30 days. Without sync, nothing you write leaves this browser.',
      ),
      route('journal', 'My journal  →', 'source'),
      route('contents', 'Read the sutra  →', 'primary'),
    ),
  ]
}
// "Four lines": the sutra's pattern (X is not X. That is called X.), every place it appears, and ways of reading it,
// with the readers' dissent. The content is data/four-lines.json; each listed line links to its section.
function fourLines() {
  const data = books['four-lines']
  const sources = (list = []) => list.map(([href, name]) => link(href, name, 'source'))
  const instance = ({ n, id, line }) => {
    const a = route('p/' + n + '/line-' + id, '', 'instance')
    // A line can start inside its sentence: it shows with a capital, and its words stay those of the section.
    // The hidden colon gives screen readers a pause between "Section 8" and the line.
    a.append(
      el('span', 'where', 'Section ' + n),
      el('span', 'sr', ': '),
      el('span', 'line', line[0].toUpperCase() + line.slice(1)),
    )
    return el('li', '', a)
  }
  // Each group is closed at first, so the readings below stay near; its name keeps it open on Back and reload.
  let groups = 0 // a name for each group on the page, across parts
  const group = (g) => {
    const box = details(g.h + ' · ' + g.items.length, ...text(g.body), el('ul', 'instances', ...g.items.map(instance)))
    box.dataset.name = 'four-lines-' + groups++
    return box
  }
  // A part's own piece to play with: the four lines with the reader's word, the scene "Where do I end?", or the ship.
  const play = (x) => [
    ...(x.tryIt ? [tryIt(x.tryIt)] : []),
    ...(x.scene ? [whereScene(x.scene, (words) => inline(words))] : []),
    ...(x.ship ? [shipWidget(x.ship)] : []),
  ]
  // Each heading has an address of its own (the Library links to it): "#/four-lines/a-ship-of-planks".
  const partHeading = (tag, h) => {
    const node = heading(tag, h)
    node.dataset.part = partSlug(h)
    return node
  }
  const sub = (x) => [partHeading('h3', x.h), ...text(x.body), ...play(x), ...sources(x.sources)]
  return [
    el(
      'article',
      'page four-lines',
      label('The heart of the sutra'),
      heading('h1', data.title),
      ...text(data.verse),
      ...data.parts.flatMap((part) => [
        ...(part.h ? [partHeading('h2', part.h)] : []),
        ...(part.body ? text(part.body) : []),
        ...play(part),
        ...sources(part.sources),
        ...(part.groups || []).map(group),
        ...(part.sub || []).flatMap(sub),
      ]),
      route('journal', 'My journal  →', 'source'),
      route('contents', 'Read the sutra  →', 'primary'),
    ),
  ]
}
// "Try it": the four lines with a word of the reader's own, filled in as they type, or from a few ready words.
// The lines sit above the box, so a phone's keyboard does not cover them. Nothing is kept.
function tryIt(t) {
  const input = Object.assign(el('input', ''), {
    type: 'text',
    id: 'try-word',
    placeholder: t.placeholder,
    maxLength: 40,
    autocomplete: 'off',
    spellcheck: false,
  })
  input.setAttribute('autocapitalize', 'none')
  const verse = el('p', 'verse try-verse')
  verse.setAttribute('aria-live', 'polite')
  const fill = () => {
    const x = input.value.trim() || t.placeholder
    verse.replaceChildren(...t.lines.map((line) => el('span', 'line', line.replaceAll('{x}', () => x))))
  }
  input.addEventListener('input', fill)
  fill()
  const ready = (t.words || []).map((word) =>
    button(word, () => {
      input.value = word
      fill()
    }),
  )
  for (const b of ready) b.className = 'try-ready'
  return el(
    'div',
    'try',
    verse,
    Object.assign(el('label', '', t.prompt), { htmlFor: 'try-word' }),
    input,
    ...(ready.length ? [el('div', 'try-words', ...ready)] : []),
  )
}
// Keep the reader’s place for each visit, including separate visits to the same section.
history.scrollRestoration = 'manual'
const visits = new Map()
let visit
// The place is also kept in sessionStorage under the visit's token, and in history.state, so a reload or a tab the
// phone discarded opens at the same place. A save that waits writes under its own visit's token, so it stays right
// when the reader has gone Back or on in the meantime.
let pending
let restoring = false
let shownToken = null // the visit on screen before this render
let restored = null // { at, y, place }: where this page was scrolled to, the place it was meant to reach, its record
// Browsers limit replaceState calls (WebKit: 100 in 10 s) and throw past that; the place in memory still holds.
function keep(state) {
  try {
    history.replaceState(state, '')
  } catch {}
}
const placeKey = (token) => 'diamond:place:' + token
function placeOf(token) {
  try {
    const place = JSON.parse(sessionStorage.getItem(placeKey(token)))
    if (Number.isFinite(place?.y)) return place
  } catch {}
  const kept = history.state
  return kept?.visit === token && Number.isFinite(kept.y) ? kept : null
}
function store() {
  clearTimeout(pending)
  pending = undefined
  if (!visit || restoring) return
  // Right after a page change the old visit is stored once more: the screen shows the new page then.
  if (visit.page === main.firstChild) visit.anchor = anchorOf()
  const place = { y: visit.y, open: visit.open, cols: visit.cols, left: visit.left, anchor: visit.anchor }
  try {
    sessionStorage.setItem(placeKey(visit.token), JSON.stringify(place))
  } catch {}
  if (history.state?.visit === visit.token) keep({ ...history.state, ...place })
}
// The block at the top of the screen, by the start of its text, and how far down the screen it was. A return goes
// back to it, so a place survives a change above it (a new block, an underline that wraps a line, the font).
const ANCHORS = 'h1, h2, h3, p, li, summary, figcaption'
function anchorOf() {
  for (const node of main.querySelectorAll(ANCHORS)) {
    const box = node.getBoundingClientRect()
    if (box.bottom <= 0 || !box.height) continue
    if (box.top >= window.innerHeight) return null
    const text = node.textContent.trim().slice(0, 80)
    if (text) return { text, top: Math.round(box.top) }
  }
  return null
}
// Where a saved place is now: its anchor block, the one with that text nearest the old place, else the old y.
function placeY(place) {
  const a = place.anchor
  if (!a?.text) return place.y
  let best = null
  for (const node of main.querySelectorAll(ANCHORS)) {
    if (!node.textContent.trim().startsWith(a.text)) continue
    const box = node.getBoundingClientRect()
    if (!box.height) continue
    const y = scrollY + box.top - a.top
    if (best === null || Math.abs(y - place.y) < Math.abs(best - place.y)) best = y
  }
  return best === null ? place.y : Math.max(0, Math.round(best))
}
// Something above the place changed its height after the restore (the Sanskrit came, the underlines wrapped):
// go to the place again, found by its anchor.
function restoreAgain() {
  const y = restored.place ? placeY(restored.place) : restored.y
  if (y === scrollY) return
  window.scrollTo(0, y)
  restored = { ...restored, at: scrollY, y }
}
// Each <details> by a stable name: its data-name, "more" for the Sync box's More, else its place among the
// unnamed ones (the Journal page's number of <details> changes; the sections' ones do not).
function detailsNamed() {
  let i = 0
  return Array.from(main.querySelectorAll('details'), (d) => [
    d.dataset.name || (d.classList.contains('more') ? 'more' : String(i++)),
    d,
  ])
}
function remember() {
  if (!visit || restoring || sheetOpen()) return
  visit.y = window.scrollY
  // Read on by more than half a screen: the link left by is no longer where the reader is.
  if (visit.left && Math.abs(visit.y - visit.left.y) > window.innerHeight / 2) visit.left = null
  visit.open = Object.fromEntries(detailsNamed().map(([name, d]) => [name, d.open]))
  // How far each built column was scrolled from its right edge, where reading starts.
  visit.cols = Object.fromEntries(
    [...main.querySelectorAll('.chinese-slot')]
      .filter((slot) => columns.has(slot))
      .map((slot) => [slot.dataset.n, Math.round(columns.get(slot).fromRight())]),
  )
  if (pending === undefined) pending = setTimeout(store, 300)
}
// The link, word or character the reader left this page by (or opened a drawer from). Back to the page finds it
// again, and it blinks when it is on screen (js/core/trail.js, as in the Tao reader). Anything outside the page
// (the header's links) leaves no mark.
// The record keeps the scroll at the time: once the reader has read on, it is dropped (remember()).
configureTrail({ view: 'main', bar: 'header' })
// Close places on the map share one button, and its drawer lists them. Its key keeps their ids.
function placesView(places) {
  const view = () => ({
    kind: 'Places',
    title: places.map((p) => p.name).join(', '),
    nodes: [el('div', 'appears', ...places.map((p) => termButton(p.id, p.name)))],
  })
  view.key = 'places:' + places.map((p) => p.id).join(',')
  return view
}
// A drawer built again from its key (a trail kept in a sheet's history entry), or null.
function viewOf(key) {
  // Each part is URI-encoded, so a run that holds ":" splits right (older keys have no "%", and decode as they are).
  const [kind, a = '', b = '', c = '', d = '', e = ''] = key.split(':').map((part) => {
    try {
      return decodeURIComponent(part)
    } catch {
      return part
    }
  })
  if (kind === 'margin') return books.p[a - 1] ? marginView(Number(a)) : null
  if (kind === 'drawer') return knownTerm(a) ? drawerView(a) : null
  if (kind === 'places') {
    const all = new Map(allPlaces().map((p) => [p.id, p]))
    const places = a.split(',').map((id) => all.get(id))
    return places.length && places.every(Boolean) ? placesView(places) : null
  }
  if (kind === 'char' && books.lexicon && books.readings)
    return charView({ dataset: { char: a, n: b || undefined, at: c || undefined, run: d || undefined, i: e || undefined } })
  return null
}
// Back to a sheet's history entry that keeps a trail: once the page is shown, its drawers open again.
let reopening = null
function reopenTrail() {
  const state = history.state
  const trail = state?.sheet && state.trail
  // A saved place (store) rewrites the entry while drawers load, so the trail is known by its id.
  if (!Array.isArray(trail?.keys) || sheetOpen() || reopening === trail.id) return
  reopening = trail.id
  const page = main.firstChild
  const chars = trail.keys.some((k) => k.startsWith('char:'))
  Promise.allSettled([
    loadGlossary(),
    ...(trail.keys.some((k) => /^(drawer|places):/.test(k))
      ? ['timeline', 'routes', 'art', 'map', 'four-lines'].map(loadData)
      : []),
    ...(chars ? [loadData('lexicon'), loadData('readings')] : []),
  ]).then(() => {
    if (reopening === trail.id) reopening = null
    if (history.state?.trail?.id !== trail.id || main.firstChild !== page || sheetOpen()) return
    if (books.glossary) settleTerms()
    const views = []
    // A drawer that cannot be built (its data did not come) ends the trail there.
    for (const key of trail.keys) {
      const view = viewOf(key)
      try {
        if (!view) break
        view()
      } catch {
        break
      }
      views.push(view)
    }
    // Nothing to rebuild: the entry is a plain sheet entry with no sheet, so step back over it, as on a reload.
    if (!views.length) {
      const { trail: _, ...rest } = history.state
      try {
        history.replaceState(rest, '')
      } catch {}
      return history.back()
    }
    const opener = visit?.left ? findRecord(main, visit.left) : null
    // A character drawer opened from the column: its character is marked again, as on a tap. Found by its place
    // in the key (section and index), so it is marked even when the record of the link left by was dropped.
    if (trail.keys[0].startsWith('char:')) {
      const [, , n, at] = trail.keys[0].split(':').map((part) => {
        try {
          return decodeURIComponent(part)
        } catch {
          return part
        }
      })
      const char =
        (/^\d+$/.test(n) && /^\d+$/.test(at) && main.querySelector(`button.han[data-n="${n}"][data-at="${at}"]`)) ||
        (opener?.matches?.('button.han') ? opener : null)
      if (char) {
        for (const old of document.querySelectorAll('button.han.open')) old.classList.remove('open')
        char.classList.add('open')
      }
    }
    reopenSheet(views, trail, opener)
  })
}
function noteLeft(node) {
  if (!visit) return
  visit.left = node && main.contains(node) ? { ...recordOf(main, node), y: scrollY } : null
}
// Whole on the screen, and inside the column it sits in (a column scrolls sideways).
function inView(node) {
  const r = node.getBoundingClientRect()
  const box = node.closest('.column-wrap')?.getBoundingClientRect()
  const fits = (b) => r.top >= b.top && r.bottom <= b.bottom && r.left >= b.left && r.right <= b.right
  return (
    fits({ top: 0, left: 0, bottom: window.innerHeight, right: window.innerWidth }) && (!box || fits(box))
  )
}
let lateBlink = null // { rec, page }: a record to try again once the glossary's words are buttons
function blinkLeft(rec) {
  if (!rec) return
  const page = main.firstChild
  // After this turn, once the page has its place.
  setTimeout(() => {
    // A kept sheet opens over the page: its own link blinks instead.
    if (main.firstChild !== page || sheetOpen() || history.state?.trail) return
    const node = findRecord(main, rec)
    if (!node) {
      if (!books.glossary) lateBlink = { rec, page }
      return
    }
    if (!inView(node)) return
    blink(node)
    focusQuiet(node)
  })
}
const plainClick = (event) =>
  !event.button && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey
window.addEventListener('scroll', remember, { passive: true })
main.addEventListener('toggle', remember, true)
document.addEventListener('click', (event) => {
  const a = event.target.closest('a')
  if (a && !sheetOpen()) {
    // A link opened in another tab or window leaves this page as it is. A link in the sheet (its handler
    // took the click) keeps the mark of what opened the sheet.
    if (plainClick(event) && !event.defaultPrevented) noteLeft(a)
    remember()
    store()
  }
})
window.addEventListener('pagehide', store)
// Back or Forward onto a sheet's entry on the page already shown (no render follows): its drawers open again.
// When the page changes too, render() opens them once the page is in place.
let shownHash = null
window.addEventListener('popstate', () =>
  setTimeout(() => {
    if (shownHash === location.hash) reopenTrail()
  }),
)
// Back means the reader moved on: a drawer still loading does not open after it.
window.addEventListener('popstate', () => {
  termWanted = null
})
// A section opened from the Four lines page at one of its lines ("#/p/N/line-ID"): the line comes into view, and its
// words blink, then keep a soft mark. On arrival only: Back, Forward and a reload return to the reader's place. Each piece of text in it gets its own span, so the
// mark crosses drawer words and the margin mark; the words do not change. A line the page cannot find: its section
// opens at the top.
function showLine(n, id) {
  const line = lineOf(books['four-lines'], n, id)
  const first = main.querySelector('article p[data-n]')
  if (!line || !first) return window.scrollTo(0, 0)
  for (const p of main.querySelectorAll('p[data-block="' + first.dataset.block + '"]')) {
    const walker = document.createTreeWalker(p, NodeFilter.SHOW_TEXT)
    const nodes = []
    while (walker.nextNode()) nodes.push(walker.currentNode)
    const at = nodes.map((t) => t.data).join('').indexOf(line)
    if (at < 0) continue
    let start = 0
    const spans = []
    for (const t of nodes) {
      const from = Math.max(at - start, 0)
      const to = Math.min(at + line.length - start, t.data.length)
      start += t.data.length
      if (from >= to) continue
      const piece = t.splitText(from)
      piece.splitText(to - from)
      const span = el('span', 'here-line')
      piece.replaceWith(span)
      span.append(piece)
      spans.push(span)
    }
    p.tabIndex = -1
    p.focus({ preventScroll: true })
    const top = () => {
      const bar = document.querySelector('header')?.getBoundingClientRect().bottom || 0
      window.scrollTo(0, scrollY + spans[0].getBoundingClientRect().top - Math.max(bar + 16, innerHeight * 0.28))
    }
    top()
    // A font that arrives later changes the height above: go to the line again then, if the reader has not moved.
    if (document.fonts && document.fonts.status !== 'loaded') {
      const page = main.firstChild
      const y = scrollY
      document.fonts.ready.then(() => main.firstChild === page && scrollY === y && top())
    }
    return
  }
  window.scrollTo(0, 0)
}
// The files a page needs before it can show and restore its place in one go. `required` files are the page's own
// content; the others are extras (lanes, art), and the page shows without them when they do not load.
function needs(type, id, target) {
  // A section opened at one of its lines: the page's list names the line; the drawers' words settle first.
  if (type === 'p' && target === 'sanskrit') return { extras: ['sanskrit'] }
  if (type === 'history' && id) return { extras: ['timeline', 'art', 'glossary'] }
  if (type === 'timeline') return { required: ['timeline'], extras: ['glossary'] }
  if (type === 'map') return { required: ['map', 'routes', 'glossary'] }
  if (type === 'four-lines') return { required: ['four-lines'], extras: ['glossary'] }
  // The others are for "Appears in", the image and the small map: all here before the place is restored.
  if (type === 'drawer') return { required: ['glossary'], extras: ['timeline', 'routes', 'art', 'map', 'four-lines'] }
  // A section whose place comes back with "Read the Sanskrit" open: the Sanskrit first, so the place is right.
  // A section opened at one of its lines: the page's list names the line; the drawers' words settle first.
  const line = type === 'p' && /^line-[a-z-]+$/.test(target || '') ? ['four-lines', 'glossary'] : []
  if (type === 'p' || type === 'all') {
    const token = history.state?.visit
    const open = token && (visits.get(token) || placeOf(token))?.open
    if (open && Object.entries(open).some(([name, on]) => on && name.startsWith('sanskrit-')))
      return { extras: [...line, 'sanskrit'] }
  }
  if (line.length) return { extras: line }
  return {}
}
let waitedFor = '' // the hash whose data was waited for once, so a failed load does not wait again
const failedExtras = new Set() // extras that did not load: a filter tap does not wait for them again
function render() {
  const [type, id, target] = location.hash.slice(2).split('/')
  const n = Number(id)
  const { required = [], extras = [] } = needs(type, id, target)
  const missing = [...required, ...extras.filter((name) => !failedExtras.has(name))].filter(
    (name) => !books[name],
  )
  if (missing.length && !books.offline && waitedFor !== location.hash) {
    const hash = (waitedFor = location.hash)
    // The page on screen waits too: nothing on it can be tapped until the next one is ready.
    main.inert = true
    main.setAttribute('aria-busy', 'true')
    Promise.allSettled(missing.map(loadData)).then(() => {
      for (const name of extras) if (!books[name]) failedExtras.add(name)
      // Only the newest wait for this page renders it.
      if (location.hash === hash && waitedFor === hash) render()
    })
    return
  }
  waitedFor = ''
  main.inert = false
  main.removeAttribute('aria-busy')
  if (required.some((name) => !books[name])) {
    // The page before keeps its place: it is saved now, and nothing on this short page writes over it.
    remember()
    store()
    visit = undefined
    stopScenes()
    main.replaceChildren(
      el(
        'div',
        'opening',
        heading('h1', 'This page did not load'),
        el('p', '', 'Check the connection and try again.'),
        button('Try again', () => render()),
        ['map', 'timeline'].includes(type)
          ? wayBack('', (n) => 'Return to Chapter ' + n)
          : ['four-lines', 'drawer'].includes(type)
          ? route('contents', 'Return to the sutra')
          : route('history', 'Return to the history'),
      ),
    )
    main.focus({ preventScroll: true })
    return
  }
  const pages = {
    '': home,
    contents: () => contents('p'),
    journal,
    all: continuous,
    about,
    draw: () => (id === 'how' ? drawHow() : drawPage()),
    map: mapPage,
    timeline: timelinePage,
    'four-lines': fourLines,
  }
  // The scenes on the page before stop now, before this page builds its own.
  stopScenes()
  const group = Object.hasOwn(types, type)
  let nodes
  if (group && !id) nodes = contents(type)
  else if (
    group &&
    (type === 'practice' ? practiceAt(id) : Number.isInteger(n) && books[type][n - 1])
  )
    nodes = page(type, type === 'practice' ? practiceAt(id) : n)
  else if (type === 'drawer' && knownTerm(id)) nodes = drawerPage(id)
  else if (Object.hasOwn(pages, type)) nodes = pages[type]()
  else
    nodes = [el('div', 'opening', heading('h1', 'Page not found'), route('', 'Return to the book'))]
  main.replaceChildren(...nodes)
  restored = null
  if (books.glossary) settleTerms()
  // Any page but the cover: its paragraphs may hold the drawers' English words.
  else if (main.querySelector('button.term, .chips-slot') || (type && main.querySelector('p[data-block]'))) {
    const shown = main.firstChild
    loadGlossary().then(
      () => {
        if (main.firstChild !== shown) return
        const y = scrollY
        // The underlines can wrap lines above the reader (a button does not break across lines): keep the first
        // paragraph in view where it was.
        const top = [...main.querySelectorAll('p')].find((p) => p.getBoundingClientRect().bottom > 0)
        const before = top?.getBoundingClientRect().top
        settleTerms()
        // The chips came after the place was restored. If the reader has not moved, go to the place again.
        if (restored && y === restored.at) restoreAgain()
        else if (top && scrollY === y && top.getBoundingClientRect().top !== before)
          window.scrollTo(0, y + top.getBoundingClientRect().top - before)
        // The word left by may be one of the buttons that just came.
        if (lateBlink?.page === shown) blinkLeft(lateBlink.rec)
        lateBlink = null
      },
      () => {},
    )
  }
  const h1 = main.querySelector('h1').textContent
  document.title =
    (type === 'p' && nodes[0].tagName === 'ARTICLE' ? numbered(n) + ' · ' : '') +
    h1 +
    ' · ' +
    (h1 === 'The Diamond Sutra' ? 'Where do I end?' : 'The Diamond Sutra')
  for (const a of document.querySelectorAll('header nav a')) {
    const part =
      '#/' +
      (['p', 'all', ''].includes(type)
        ? 'contents'
        : ['map', 'timeline'].includes(type)
          ? 'history'
          : type)
    if (a.hash !== part) a.removeAttribute('aria-current')
    else a.setAttribute('aria-current', location.hash === part ? 'page' : 'true')
  }
  store()
  let token = history.state?.visit
  if (!token && nextVisit?.hash === location.hash) {
    token = nextVisit.token
    keep({ visit: token })
  }
  nextVisit = null
  if (!token) {
    token = location.hash + '-' + Date.now().toString(36) + '-' + (visits.size + 1)
    keep({ visit: token })
  }
  const was = shownToken
  shownToken = token
  const inMemory = visits.get(token)
  const saved = inMemory ? null : placeOf(token)
  const previous =
    inMemory ||
    (saved && { token, y: saved.y, open: saved.open || {}, cols: saved.cols || {}, left: saved.left, anchor: saved.anchor })
  visit = previous || { token, y: 0, open: {} }
  visit.page = main.firstChild // its anchor is read only while this page shows (store)
  visits.set(token, visit)
  if (type === 'history' && books.history[n - 1]) noteChapterVisit(n, token)
  main.focus({ preventScroll: true })
  if (previous) {
    // A place saved by the version before names were used holds a list.
    for (const [name, d] of detailsNamed()) {
      d.open = !!previous.open[name]
      if (d.open) {
        // now, so the place below it is right; the toggle event comes too late
        fillChinese(d)
        d.dataset.restoring = '1'
        fillSanskrit(d)
        delete d.dataset.restoring
      }
    }
    for (const slot of main.querySelectorAll('.chinese-slot'))
      if (columns.has(slot) && previous.cols?.[slot.dataset.n] > 0) columns.get(slot).goTo(previous.cols[slot.dataset.n])
    const y = placeY(previous)
    window.scrollTo(0, y)
    restored = { at: scrollY, y, place: previous }
    // A return, not this page drawn again (a filter, a draw).
    if (token !== was) blinkLeft(previous.left)
    // After a reload the font may arrive later and change the height: scroll again then, and save nothing before.
    if (!inMemory && document.fonts && document.fonts.status !== 'loaded') {
      restoring = true
      const page = main.firstChild
      document.fonts.ready.then(() => {
        restoring = false
        if (main.firstChild === page) {
          const y = placeY(previous)
          window.scrollTo(0, y)
          restored = { at: scrollY, y, place: previous }
        }
      })
    }
  } else if (
    type === 'p' &&
    ['note', 'question'].includes(target) &&
    main.querySelector('article')
  ) {
    const note = [...main.querySelectorAll('details')].find(
      (d) => d.querySelector('summary').textContent === 'In the margin',
    )
    if (target === 'note') note.open = true
    const focus =
      target === 'note' ? note.querySelector('summary') : main.querySelector('.reflection')
    if (target === 'question') focus.tabIndex = -1
    focus.focus({ preventScroll: true })
    focus.scrollIntoView({ block: 'start' })
  } else if (type === 'p' && target === 'sanskrit' && main.querySelector('article')) {
    // "Where the Chinese and the Sanskrit differ" (or the Sanskrit itself), opened and at the top.
    const box = main.querySelector('details[data-name="sanskrit-' + n + '"]')
    box.open = true
    // Marked as a restore: when the wait for the Sanskrit failed, it says so and does not ask again at once.
    box.dataset.restoring = '1'
    fillSanskrit(box)
    delete box.dataset.restoring
    const at = box.querySelector('.differs') || box
    at.tabIndex = -1
    at.focus({ preventScroll: true })
    at.scrollIntoView({ block: 'start' })
    // A font that arrives later changes the height above: go there again then, if the reader has not moved.
    if (document.fonts && document.fonts.status !== 'loaded') {
      const page = main.firstChild
      const y = scrollY
      document.fonts.ready.then(() => main.firstChild === page && scrollY === y && at.scrollIntoView({ block: 'start' }))
    }
  } else if (type === 'p' && /^line-[a-z-]+$/.test(target) && main.querySelector('article')) {
    showLine(n, target.slice(5))
  } else if (type === 'about' && id === 'sanskrit') {
    // "Why the Chinese and the Sanskrit differ": the part about them, not the top of the page.
    const part = main.querySelector('#sanskrit')
    if (part) {
      part.focus({ preventScroll: true })
      part.scrollIntoView({ block: 'start' })
    }
  } else if (type === 'four-lines' && id) {
    // One part of the page, from the Library. A part that is gone: the top of the page.
    const part = [...main.querySelectorAll('[data-part]')].find((h) => h.dataset.part === id)
    if (part) {
      part.tabIndex = -1
      part.focus({ preventScroll: true })
      part.scrollIntoView({ block: 'start' })
      // A font that arrives later changes the height above: go there again then, if the reader has not moved.
      if (document.fonts && document.fonts.status !== 'loaded') {
        const page = main.firstChild
        const y = scrollY
        document.fonts.ready.then(() => main.firstChild === page && scrollY === y && part.scrollIntoView({ block: 'start' }))
      }
    } else window.scrollTo(0, 0)
  } else if (type === 'timeline' && id) {
    // A chapter's own time: the first century shown from there on (a century with no events has no section).
    const at = [...main.querySelectorAll('section.century')].find(
      (c) => Number(c.dataset.century) >= Number(id),
    )
    const title = at?.querySelector('h2')
    if (title) {
      title.tabIndex = -1
      title.focus({ preventScroll: true })
      at.scrollIntoView({ block: 'start' }) // the section, so the line above its century shows
      // A font that arrives later changes the height above: go to the century again then, if the reader has not
      // moved since.
      if (document.fonts && document.fonts.status !== 'loaded') {
        const page = main.firstChild
        const y = scrollY
        document.fonts.ready.then(() => {
          if (main.firstChild === page && scrollY === y) at.scrollIntoView({ block: 'start' })
        })
      }
    } else window.scrollTo(0, 0)
  } else window.scrollTo(0, 0)
  shownHash = location.hash
  reopenTrail()
}
try {
  if (!globalThis.diamondBook)
    await Promise.all(
      Object.keys(types).map(async (type) => {
        const res = await fetch('/data/' + (type === 'p' ? 'sections' : type) + '.json')
        if (!res.ok) throw Error(res.status)
        books[type] = await res.json()
      }),
    )
  // Before the first page, and before the page listeners below: old reflections and draws move into the journal,
  // the journal follows other tabs, and sync starts where it is offered.
  startJournal()
  window.addEventListener('hashchange', render)
  // "Read the Chinese" builds its column the first time it opens.
  main.addEventListener(
    'toggle',
    (event) => {
      if (!event.target.open) {
        const failed = event.target.querySelector?.('.sanskrit-slot[data-state="failed"]')
        if (failed) delete failed.dataset.state
        return
      }
      fillChinese(event.target)
      fillSanskrit(event.target)
    },
    true,
  )
  // A column's sideways scroll is part of the place too (a scroll event does not bubble; capture hears it).
  main.addEventListener('scroll', (event) => event.target.classList?.contains('column-wrap') && remember(), true)
  // A tap on a margin phrase opens that section's note; a tap on a character opens its drawer.
  document.addEventListener('click', (event) => {
    const mark = event.target.closest?.('a.mark[data-note]')
    const char = !mark && event.target.closest?.('button.han[data-char]')
    if (!mark && !char) return
    // A modified click on the margin phrase opens its page, as a link does (a new tab, a new window).
    if (mark && (event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey))
      return
    if (!sheetOpen()) {
      noteLeft(mark || char)
      remember()
      store()
    }
    // The last tap wins, as for drawer links: a drawer still loading does not open over this one.
    termWanted = mark || char
    // A gone, hidden or closed place opens nothing when its data arrives.
    const stillThere = (node) =>
      termWanted === node && node.isConnected && !node.closest('[hidden], details:not([open])')
    if (mark) {
      event.preventDefault()
      // The note's words are underlined like the page's, so the glossary comes first (or the note opens without).
      return loadGlossary()
        .catch(() => null)
        .then(() => {
          if (!stillThere(mark)) return
          termWanted = null
          if (books.glossary) settleTerms()
          openSheet(marginView(Number(mark.dataset.note)), mark)
        })
    }
    Promise.all([
      loadData('lexicon'),
      loadData('readings'),
      loadGlossary().catch(() => null),
    ]).then(
      () => {
        if (!stillThere(char)) return
        termWanted = null
        if (books.glossary) settleTerms()
        // The tapped character stays marked while its drawer is open, so a near miss shows.
        for (const old of document.querySelectorAll('button.han.open')) old.classList.remove('open')
        char.classList.add('open')
        openSheet(charView(char), char)
      },
      () => {
        if (!stillThere(char)) return
        termWanted = null
        openSheet(
          () => ({
            kind: 'Character',
            title: 'This character did not load',
            nodes: [el('p', '', 'Check the connection, close this, and tap the character again.')],
          }),
          char,
        )
      },
    )
  })
  // A tap on a drawer link, in the page or in an open drawer, opens that drawer.
  document.addEventListener('click', (event) => {
    const term = event.target.closest?.('button.term')
    if (!term) return
    // The page's place goes into its history entry before the sheet's entry is added on top.
    if (!sheetOpen()) {
      noteLeft(term)
      remember()
      store()
    }
    // The last tap wins. A tap made while the glossary loads opens nothing if the reader has moved on.
    termWanted = term
    // Timeline, routes and Four lines come too, for "Appears in"; the drawer opens without them if they fail.
    Promise.all([
      loadGlossary(),
      Promise.allSettled(['timeline', 'routes', 'art', 'four-lines'].map(loadData)),
    ]).then(
      () => {
        if (termWanted !== term || !term.isConnected || term.closest('[hidden]')) return
        termWanted = null
        settleTerms()
        if (knownTerm(term.dataset.term)) openSheet(drawerView(term.dataset.term), term)
      },
      () => {
        if (termWanted !== term || !term.isConnected) return
        termWanted = null
        // Something to see, not a dead tap. Tapping again tries the load again.
        openSheet(
          () => ({
            kind: 'Note',
            title: 'This note did not load',
            nodes: [el('p', '', 'Check the connection, close this, and tap the word again.')],
          }),
          term,
        )
      },
    )
  })
  // The cover's recent draws follow other tabs and sync; only that part changes, so focus stays put.
  const recent = (event) => {
    if (event.type === 'storage' && event.key !== journalStore.KEY && event.key !== null) return
    main.querySelector('.recent')?.replaceWith(recentDraws())
  }
  window.addEventListener('storage', recent)
  window.addEventListener(SYNC_EVENT, recent)
  render()
} catch (error) {
  console.error(error)
  main.replaceChildren(
    el(
      'div',
      'opening',
      'The book couldn’t open. ',
      button('Try again', () => location.reload()),
    ),
  )
}

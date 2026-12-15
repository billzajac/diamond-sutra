import { landscape } from './landscape.js'
import { plate } from './plates.js'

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
const text = (body) => body.split('\n\n').map((p) => el('p', p.includes('\n') ? 'verse' : '', p))
const details = (name, ...body) => el('details', '', el('summary', '', name), ...body)
const button = (title, action) => Object.assign(el('button', '', title), { onclick: action })
const key = (n) => 'diamond:reflection:' + n
const fallback = new Map()
function read(k) {
  if (fallback.has(k)) return fallback.get(k)
  try {
    return localStorage.getItem(k) || ''
  } catch {
    return ''
  }
}
function save(k, v) {
  try {
    if (v) localStorage.setItem(k, v)
    else localStorage.removeItem(k)
    fallback.delete(k)
    return true
  } catch {
    fallback.set(k, v)
    return false
  }
}
const warning =
  'Storage unavailable. Changes are temporary. Copy your words before closing this page.'
function editor(s) {
  const note = el('textarea')
  note.rows = 5
  note.value = read(key(s.n))
  note.placeholder = 'Write a reflection…'
  const status = el(
    'small',
    '',
    fallback.has(key(s.n))
      ? warning
      : 'Saved only in this browser. Clearing site data removes entries.',
  )
  status.role = 'status'
  const update = () => {
    const message = save(key(s.n), note.value)
      ? note.value
        ? 'Saved in this browser.'
        : 'Entry cleared.'
      : warning
    if (status.textContent !== message) status.textContent = message
  }
  note.oninput = update
  return el(
    'section',
    'reflection',
    label('A question to sit with'),
    el('label', '', s.question, note),
    status,
  )
}
function list(data, path) {
  const grid = el('div', 'list')
  data.forEach((s, i) => {
    const a = route(path + '/' + (i + 1), s.title)
    a.prepend(el('span', 'number', numbered(i + 1)))
    grid.append(a)
  })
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
  const last = Number(read('diamond:last'))
  const resume = books.p[last - 1]
  const hero = el(
    'section',
    'hero',
    landscape(),
    el(
      'div',
      'cover',
      label('金 剛 般 若 波 羅 蜜 經'),
      heading('h1', 'The Diamond Sutra'),
      el('i', '', 'Where do I end?'),
      route(
        'p/' + (resume ? last : 1),
        resume ? 'Continue · ' + numbered(last) + '  →' : 'Begin reading  →',
        'primary',
      ),
    ),
  )
  const intro = el(
    'div',
    'intro',
    heading('h2', 'The dialogue'),
    route('all', 'Read continuously  →'),
  )
  return [hero, intro, list(books.p, 'p')]
}
function contents(type) {
  const data = books[type]
  const blurb = {
    p: 'A conversation between the Buddha and Subhūti in thirty-two sections.',
    practice:
      'Six invitations inspired by Thích Nhất Hạnh. Bow to the earth, sit with both feet on the floor, or rest a hand on your knee. Pause anywhere. Leave out anything you like.',
    history:
      'From a bowl in Śrāvastī to a cave at Dunhuang. A book travels through the hands of people who hear it, argue with it and give it away.',
  }
  return [
    el(
      'section',
      'opening',
      label(data.length + ' ' + part(type) + 's'),
      heading('h1', types[type]),
      ...text(blurb[type]),
      type === 'p'
        ? route('all', 'Read continuously  →', 'primary')
        : route(type + '/1', 'Begin  →', 'primary'),
    ),
    list(data, type),
  ]
}
function reading(s, continuous = false) {
  const zh = el('div', 'chinese', ...text(s.zh))
  zh.lang = 'zh-Hant'
  const practice = books.practice.findIndex((b) => b.n === s.n)
  const parallels = {
    3: 'The Sanskrit here uses saṃjñā for the notion of a living being. The same word can mean perception. I wonder when noticing you turns into deciding who you are.',
    10: 'The Sanskrit gives us cittam, heart or mind, and apratiṣṭhitam, without a resting place. I hear both halves in the Chinese. The heart can arise. It doesn’t have to move in.',
  }
  const parallel = parallels[s.n]
    ? [
        ...text(parallels[s.n]),
        link(
          'https://gretil.sub.uni-goettingen.de/gretil/1_sanskr/4_rellit/buddh/vchedppu.htm',
          'Compare the Sanskrit at GRETIL ↗',
          'source',
        ),
      ]
    : []
  const related = route(
    'practice/' + (practice + 1),
    practice < 0 ? '' : books.practice[practice].title + '  →',
  )
  return [
    ...text(s.en),
    details('Read the Chinese', zh, route('about', 'About the source  →')),
    details(
      'In the margin',
      ...text(s.note),
      ...parallel,
      ...(practice < 0 ? [] : [label('Touching the earth'), related]),
    ),
    continuous ? route('p/' + s.n, 'Reflect on section ' + s.n + '  →', 'quiet') : editor(s),
  ]
}
function page(type, n) {
  const data = books[type],
    s = data[n - 1]
  const body = el(
    'article',
    'page',
    route(index(type), types[type] + '  /  ' + part(type) + ' ' + numbered(n), 'label'),
    heading('h1', s.title),
  )
  if (type === 'p') {
    save('diamond:last', String(n))
    body.append(...reading(s))
  } else {
    body.append(plate(type, n), ...text(s.body))
    if (type === 'history') {
      body.append(
        details('Sources', ...s.sources.map((v) => link(v.url, v.title + ' ↗', 'source'))),
      )
      if (n === 8) body.append(route('practice/6', 'Practice · Cleaning the mirror  →', 'source'))
    } else
      body.append(
        route('p/' + s.n, 'Read section ' + s.n + ' · ' + books.p[s.n - 1].title + '  →', 'source'),
      )
  }
  body.append(
    el(
      'nav',
      'steps',
      n > 1 ? route(type + '/' + (n - 1), '←  Previous') : route(index(type), '←  Contents'),
      n < data.length
        ? route(type + '/' + (n + 1), 'Next  →', 'primary')
        : route(index(type), 'Contents  ↑', 'primary'),
    ),
  )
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
  const body = el(
    'article',
    'page',
    label('On this device'),
    heading('h1', 'My journal'),
    ...text(
      'These reflections stay in this browser. Anyone using this browser profile can read them. Download a copy before clearing site data.',
    ),
  )
  if (books.p.some((s) => fallback.has(key(s.n)))) body.append(el('p', '', warning))
  const entries = books.p.filter((s) => read(key(s.n)))
  if (!entries.length)
    body.append(
      ...text('Write under a question at the end of any section. Your words will appear here.'),
      route('contents', 'Choose a section  →', 'primary'),
    )
  else {
    body.append(
      button('Download journal', () => {
        const words = entries
          .map((s) => s.n + '. ' + s.title + '\n' + s.question + '\n\n' + read(key(s.n)))
          .join('\n\n')
        const a = link(URL.createObjectURL(new Blob([words], { type: 'text/plain' })), '')
        a.download = 'diamond-journal.txt'
        a.click()
        setTimeout(() => URL.revokeObjectURL(a.href), 30000)
      }),
    )
    for (const s of entries)
      body.append(
        el(
          'section',
          'chapter',
          route('p/' + s.n, numbered(s.n) + ' · ' + s.title + '  →'),
          el('p', 'entry', read(key(s.n))),
        ),
      )
  }
  return [body]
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
      ...text(
        'I’ve kept the repetitions. Sometimes I need to hear a question several times. Sometimes it takes me that long to notice that the answer has changed.\n\nOpen “In the margin” for a personal reading. The reflections, questions and meditations are ours. The historical chapters link to their sources.',
      ),
      route('history/12', 'Thích Nhất Hạnh and this practice  →', 'source'),
      route('contents', 'Read the sutra  →', 'primary'),
    ),
  ]
}
// Keep the reader’s place for each visit, including separate visits to the same section.
history.scrollRestoration = 'manual'
const visits = new Map()
let visit
// The place is also kept in history.state, so a reload or a tab the phone discarded opens at the same place.
let pending
function store() {
  clearTimeout(pending)
  pending = undefined
  if (visit) history.replaceState({ ...history.state, y: visit.y, open: visit.open }, '')
}
function remember() {
  if (!visit) return
  visit.y = window.scrollY
  visit.open = Array.from(main.querySelectorAll('details'), (d) => d.open)
  if (pending === undefined) pending = setTimeout(store, 300)
}
window.addEventListener('scroll', remember, { passive: true })
main.addEventListener('toggle', remember, true)
document.addEventListener('click', (event) => {
  if (event.target.closest('a')) {
    remember()
    store()
  }
})
window.addEventListener('pagehide', store)
function render() {
  const [type, id, target] = location.hash.slice(2).split('/')
  const n = Number(id)
  const pages = { '': home, contents: () => contents('p'), journal, all: continuous, about }
  const group = Object.hasOwn(types, type)
  let nodes
  if (group && !id) nodes = contents(type)
  else if (group && Number.isInteger(n) && books[type][n - 1]) nodes = page(type, n)
  else if (Object.hasOwn(pages, type)) nodes = pages[type]()
  else
    nodes = [el('div', 'opening', heading('h1', 'Page not found'), route('', 'Return to the book'))]
  main.replaceChildren(...nodes)
  document.title =
    main.querySelector('h1').textContent + ' · ' + (type ? 'The Diamond Sutra' : 'Where do I end?')
  for (const a of document.querySelectorAll('header nav a')) {
    if (a.hash === '#/' + (['p', 'all', ''].includes(type) ? 'contents' : type))
      a.setAttribute('aria-current', 'page')
    else a.removeAttribute('aria-current')
  }
  clearTimeout(pending)
  pending = undefined
  let token = history.state?.visit
  if (!token) {
    token = location.hash + '-' + Date.now().toString(36) + '-' + (visits.size + 1)
    history.replaceState({ visit: token }, '')
  }
  const kept = history.state
  const previous =
    visits.get(token) || (Number.isFinite(kept.y) ? { y: kept.y, open: kept.open || [] } : null)
  visit = previous || { y: 0, open: [] }
  visits.set(token, visit)
  main.focus({ preventScroll: true })
  if (previous) {
    main.querySelectorAll('details').forEach((d, i) => {
      d.open = !!previous.open[i]
    })
    window.scrollTo(0, previous.y)
  } else if (
    type === 'p' &&
    ['note', 'question'].includes(target) &&
    main.querySelector('article')
  ) {
    const note = main.querySelectorAll('details')[1]
    if (target === 'note') note.open = true
    const focus =
      target === 'note' ? note.querySelector('summary') : main.querySelector('.reflection')
    if (target === 'question') focus.tabIndex = -1
    focus.focus({ preventScroll: true })
    focus.scrollIntoView({ block: 'start' })
  } else window.scrollTo(0, 0)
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
  window.addEventListener('hashchange', render)
  window.addEventListener('storage', () => {
    if (location.hash === '#/journal') render()
  })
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

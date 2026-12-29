// What the Library can find in this book: one entry for each text a reader can open at its own address.
// build-library.mjs indexes them, and tests/library.test.js checks that the checked-in export holds them.
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { plainText } from '../app/markup.js'
import { partSlug } from '../app/four-lines.js'
import { VOICES } from '../app/voices.js'
import { ABOUT, DRAW_HOW, PARALLELS } from '../app/prose.js'
import { LANES, centuryOf, centuryText, eventSlug, yearText } from '../app/time.js'

const data = new URL('../app/data/', import.meta.url)
const raw = (name) => readFileSync(new URL(name + '.json', data))
const FILES = ['sections', 'four-lines', 'practice', 'history', 'glossary', 'timeline', 'routes', 'art', 'sanskrit']

/** The hash of the files the entries come from: a change in any of them needs `npm run library`. */
export const sourceHash = () => {
  const hash = createHash('sha256')
  for (const name of FILES) hash.update(raw(name))
  return hash.digest('hex')
}

export const LABELS = {
  section: 'Section',
  note: 'Note',
  question: 'Question',
  differs: 'Chinese and Sanskrit',
  'four-lines': 'Four lines',
  practice: 'Practice',
  history: 'History',
  drawer: 'About a word or name',
  timeline: 'Timeline',
  route: 'Map',
  art: 'Art',
  about: 'About this book',
  voice: 'Another voice',
}

const plain = (s) => s.replace(/\s+/g, ' ').trim()
/** The words of an entry that word search reads: its title, body and `find`, in lower case with no accents. */
export const indexText = ({ title, body, find }) =>
  plain([title, body, find].join(' '))
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{Mn}/gu, '')

const join = (...parts) => parts.flat().filter(Boolean).join('\n\n')
// A section's note holds the rest of its margin too: its other voice, with the voice's name and book, and its
// Sanskrit parallel.
const voiced = ({ n, note, voice }) =>
  join(note, voice && [VOICES[voice.by].name + ' · ' + VOICES[voice.by].book, voice.text], PARALLELS[n])

/**
 * [{ key, title, type, body, find?, names?, href, context }]. body: the words a reader sees, with no drawer markup.
 * find: more words that find the entry (its Chinese). Chapter search ranks the 32 sections, so only a section's own
 * entries have a key that starts with its number; the other entries answer word search.
 */
export function libraryEntries() {
  const [sections, four, practices, history, glossary, timeline, routes, art, sanskrit] = FILES.map((name) => JSON.parse(raw(name)))
  if (sections.length !== 32 || sections.some((s, i) => s.n !== i + 1)) throw Error('Expected sections 1–32')
  const out = []
  const add = (e) => out.push({ ...e, body: plainText(e.body) })

  for (const s of sections) {
    const { n, title, en, question, zh } = s
    const at = { title, context: 'Section ' + n }
    add({ ...at, key: [n, 'section'], type: 'section', body: en, find: zh, href: '#/p/' + n })
    add({ ...at, key: [n, 'note'], type: 'note', body: voiced(s), href: '#/p/' + n + '/note' })
    add({ ...at, key: [n, 'question'], type: 'question', body: question, href: '#/p/' + n + '/question' })
  }
  // "Read the Sanskrit": where the two texts differ, then the whole Sanskrit. The short credit is in the context, which
  // shows with every result; the full one, with the changes and the license's address, ends the entry.
  const { source } = sanskrit
  for (const { n, title, differs: d } of sections)
    add({
      key: 'differs-' + n,
      type: 'differs',
      title,
      body: join(d && [d.body, d.zh, d.zhEn, d.sa, d.saEn, d.after], n === 1 && sanskrit.title, sanskrit.sections[n - 1], n === sections.length && sanskrit.end,
        source.title + '. ' + source.entry + '. ' + source.changes + ' ' + source.license + ': ' + source.licenseUrl),
      href: '#/p/' + n + '/sanskrit',
      context: 'Section ' + n + ' · Sanskrit: ed. P. L. Vaidya, via GRETIL, ' + source.license,
    })
  // Who another voice in the margin was: under the first section where they speak.
  for (const [by, who] of Object.entries(VOICES)) {
    const { n } = sections.find((s) => s.voice?.by === by)
    add({
      key: 'voice-' + by,
      type: 'voice',
      title: 'Who was ' + who.name + '?',
      body: join(who.about, who.dates + ' · ' + who.book),
      names: [who.name],
      href: '#/p/' + n + '/voice',
      context: 'Section ' + n,
    })
  }

  // Four lines: each part, and each reading inside a part, with the words of its groups, ship or scene. The lines
  // of the groups are the sections' own words, so the sections answer for them. A part that only holds readings
  // lists their headings.
  const four1 = (x, body, context) =>
    add({
      key: 'four-lines-' + partSlug(x.h || four.title),
      type: 'four-lines',
      title: x.h || four.title,
      body,
      href: '#/four-lines' + (x.h ? '/' + partSlug(x.h) : ''),
      context,
    })
  const words = ({ body, groups, sub, ship, scene, tryIt }) =>
    join(
      body || sub?.map((x) => x.h).join('\n'),
      groups?.map((g) => g.h + '\n' + g.body),
      ship && [ship.sayStart, ship.saySome, ship.sayDone, ship.sayTwo, ship.sayInside],
      scene && scene.steps.map((s) => s.line + '\n' + s.say),
      scene && scene.back.stops.map((s) => s.name + ' · ' + s.say),
      scene && scene.kinds.map((k, i) => k + ': ' + scene.things.filter((t) => t.kind === i).map((t) => t.label).join(', ') + '.'),
      tryIt && tryIt.lines.map((l) => l.replaceAll('{x}', tryIt.placeholder)).join('\n'),
    )
  for (const part of four.parts) {
    four1(part, part.h ? words(part) : join(four.verse, words(part)), part.h ? four.title : '')
    for (const x of part.sub || []) four1(x, words(x), four.title + ' · ' + part.h)
  }

  for (const { id, title, body, steps, note } of practices)
    add({
      key: 'practice-' + id,
      type: 'practice',
      title,
      body: join(body, steps, note),
      href: '#/practice/' + id,
      context: 'Touching the earth',
    })
  history.forEach(({ title, body }, i) =>
    add({
      key: 'history-' + (i + 1),
      type: 'history',
      title,
      body,
      href: '#/history/' + (i + 1),
      context: 'A history of the sutra · Chapter ' + (i + 1),
    }),
  )
  for (const [id, { title, zh, sa, pi, dates, body, more }] of Object.entries(glossary)) {
    const forms = [zh, sa, pi].filter(Boolean)
    add({
      key: 'drawer-' + id,
      type: 'drawer',
      title,
      body: join(body, more),
      find: [...forms, dates].filter(Boolean).join(' '),
      names: forms.flatMap((f) => f.split(/ · |, /)), // "arhat" names the drawer of the four fruits
      href: '#/drawer/' + id,
      context: '',
    })
  }

  // The rest of the history: each event, each journey on the map, and each work of art (its page is "#/art/ID").
  for (const e of timeline) {
    const century = centuryOf(e.from)
    add({
      key: 'timeline-' + eventSlug(e),
      type: 'timeline',
      title: yearText(e.from, e.to, e.approx) + ' · ' + LANES.find(([lane]) => lane === e.region)[1],
      body: e.text,
      href: '#/timeline/' + century + '/' + eventSlug(e),
      context: 'Timeline · ' + centuryText(century),
    })
  }
  for (const { id, title, stages } of routes)
    add({
      key: 'route-' + id,
      type: 'route',
      title,
      body: join(
        stages.map((st) => {
          const ends = [st.from, st.to].map((at) => (at ? plainText(glossary[at].title) : 'not known'))
          return ends.join(' → ') + ' · ' + yearText(st.year[0], st.year[1], st.approx) + '\n' + st.text
        }),
      ),
      href: '#/map/' + id,
      context: 'Where the sutra went',
    })
  for (const [id, { title, alt, story, creator, date, collection }] of Object.entries(art))
    add({
      key: 'art-' + id,
      type: 'art',
      title,
      body: join(alt, story, [creator, date, collection].filter(Boolean).join(' · ')),
      href: '#/art/' + id,
      context: '',
    })
  const about = (key, title, body, href, context) => add({ key: 'about-' + key, type: 'about', title, body, href, context })
  about('words', 'A word about the words', ABOUT.words, '#/about', '')
  about('sanskrit', 'The Sanskrit and the Chinese', ABOUT.sanskrit, '#/about/sanskrit', 'A word about the words')
  about('reading', 'Reading here', join(ABOUT.reading, ABOUT.sounds, ABOUT.journal), '#/about/reading', 'A word about the words')
  about('draw', 'How the draw works', DRAW_HOW, '#/draw/how', 'Draw a section')
  return out
}

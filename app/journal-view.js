// The journal on the page: the box under each section's question (a draft, Save, and that section's entries) and
// the Journal page (entries, Export, Import, the Sync box, the draw history). Text goes in through textContent only.
import { h, fill, toast, keepAboveKeyboard } from './js/core/ui.js'
import { draftWriter } from './js/core/drafts.js'
import { keptJournal } from './js/core/sync-ui.js'
import { SYNC_EVENT } from './js/core/sync.js'
import { journalStore } from './identity.js'
import { OLD_TIME } from './upgrade.js'
import {
  STORAGE_WARNING,
  state,
  storage,
  storageBlocked,
  syncOffered,
  syncer,
  syncUi,
} from './store.js'

const plural = (n, one, many) => n + ' ' + (n === 1 ? one : many)
const two = (n) => String(n).padStart(2, '0')
const DAY = 86400000
/** An entry's day; entries from before the journal (the upgrade) have no day of their own. */
const dayOf = (iso) =>
  iso === OLD_TIME
    ? 'Before this journal'
    : new Date(iso).toLocaleDateString(undefined, { dateStyle: 'medium' })
const btn = (text, cls, onclick, focus) =>
  h('button', { class: 'btn ' + cls, type: 'button', text, onclick, 'data-focus': focus })

/** Run fn, then give focus back to the element that had it (matched by data-focus), and keep the scroll. */
function keepingFocus(root, fn) {
  const key = document.activeElement?.closest?.('[data-focus]')?.dataset.focus
  const y = window.scrollY
  fn()
  if (window.scrollY !== y) window.scrollTo(0, y)
  if (key) root.querySelector(`[data-focus="${key}"]`)?.focus({ preventScroll: true })
}

/**
 * One saved entry, with Edit and Delete. Its editor and its confirm box live in memory only; each captures the
 * sync account at the time it opens (syncer.stamp()), so a save after another tab switched account is refused.
 * done() draws the list again. `link` is the section link on the Journal page (null on the section page).
 */
function entryItem(e, { done, link = null }) {
  const li = h('li', { class: 'entry-item' })
  const view = () =>
    fill(
      li,
      link,
      h('p', { class: 'entry', text: e.text }),
      h(
        'div',
        { class: 'row' },
        h('small', { class: 'when', text: dayOf(e.createdAt) }),
        btn('Edit', 'quiet', edit, 'edit:' + e.id),
        btn('Delete', 'quiet', ask, 'delete:' + e.id),
      ),
    )
  const edit = () => {
    const stamp = syncer.stamp()
    const box = keepAboveKeyboard(h('textarea', { rows: 5, 'aria-label': 'Edit the entry' }))
    box.value = e.text
    const msg = h('small', { role: 'status' })
    let saving = false
    const save = async () => {
      const text = box.value.trim()
      if (!text) {
        msg.textContent = 'The entry is empty. To remove it, use Delete.'
        return
      }
      if (saving) return
      saving = true
      // An entry that another tab or device removed meanwhile is saved as a new entry: the text is not lost.
      const ok = await state.change((j) => {
        if (j.entries.some((x) => x.id === e.id)) journalStore.updateEntry(j, e.id, text)
        else journalStore.addEntry(j, { unit: e.unit, text })
      }, stamp)
      saving = false
      if (ok) done()
      else msg.textContent = 'Not saved. Your words are still here.'
    }
    fill(
      li,
      link,
      box,
      h('div', { class: 'row' }, btn('Save', 'primary', save), btn('Cancel', 'quiet', done)),
      msg,
    )
    box.focus()
  }
  const ask = () => {
    const stamp = syncer.stamp()
    const keep = btn('Keep', 'quiet', () => {
      done()
      document.querySelector(`[data-focus="${'delete:' + e.id}"]`)?.focus()
    })
    fill(
      li,
      link,
      h('p', { class: 'entry', text: e.text }),
      h(
        'div',
        { class: 'confirm', role: 'alertdialog', 'aria-label': 'Delete an entry' },
        h('span', { text: 'Delete this entry? This cannot be undone.' }),
        btn('Delete', 'danger', async () => {
          if (await state.change((j) => { journalStore.remove(j, e.id) }, stamp)) done()
        }),
        keep,
      ),
    )
    keep.focus()
  }
  view()
  return li
}

// The draft writer of the box on screen. Leaving the page releases it (a write still waiting runs first).
let current = null
addEventListener('hashchange', () => {
  current?.release()
  current = null
})

/**
 * The box under a section's question. It keeps the class `.reflection` (#/p/N/question focuses it). `question` is
 * the question's element: it may hold drawer links, so it names the box (aria-labelledby) instead of a <label>.
 */
export function reflectionBox(s, label, question) {
  const n = s.n
  const note = keepAboveKeyboard(h('textarea', { rows: 5, placeholder: 'Write a reflection…' }))
  question.id = 'question-' + n
  note.setAttribute('aria-labelledby', question.id)
  // As a <label> did: a tap on the question's words goes to the box.
  question.addEventListener('click', (event) => {
    if (!event.target.closest('button')) note.focus()
  })
  note.value = journalStore.loadDraft(n, storage)
  const stamp = syncer.stamp() // the box belongs to the account it opened under
  const idle = () =>
    storageBlocked() ? STORAGE_WARNING : 'Draft kept in this browser. Save adds it to your journal.'
  const status = h('small', { role: 'status', text: idle() })
  current?.release()
  const writer = draftWriter({
    load: () => journalStore.loadDraft(n, storage),
    save: (v) => {
      const ok = journalStore.saveDraft(n, v, storage)
      if (!ok) status.textContent = STORAGE_WARNING
      return ok
    },
    text: () => note.value,
  })
  current = writer
  note.addEventListener('input', () => {
    if (status.textContent !== idle()) status.textContent = idle()
    writer.schedule()
  })
  const list = h('ul', { class: 'entries' })
  const drawList = () =>
    keepingFocus(list, () =>
      fill(
        list,
        state.journal.entries
          .filter((e) => e.unit === n)
          .reverse()
          .map((e) => entryItem(e, { done: drawList })),
      ),
    )
  drawList()
  let saving = false
  const save = async () => {
    const raw = note.value
    const text = raw.trim()
    if (!text || saving) return
    saving = true
    saveButton.disabled = true
    let ok = false
    try {
      ok = await state.change((j) => {
        journalStore.addEntry(j, { unit: n, text })
      }, stamp)
    } finally {
      saving = false
      saveButton.disabled = false
    }
    // A draft is cleared only after its Save worked.
    if (!ok) {
      status.textContent = storageBlocked() ? STORAGE_WARNING : 'Not saved. Your words are still here.'
      return
    }
    if (note.value === raw) note.value = ''
    writer.saved(raw)
    drawList()
    status.textContent = storageBlocked() ? STORAGE_WARNING : 'Saved to your journal.'
  }
  const saveButton = btn('Save', 'primary', save)
  // Sync news or a save in another tab: only the list is drawn again. The box, its text and its focus stay. An open
  // editor or confirm box in the list waits; closing it draws the list anyway.
  const onNews = (e) => {
    if (!list.isConnected) return stop()
    if (e.type === 'storage' && e.key !== journalStore.KEY && e.key !== null) return
    if (!list.querySelector('textarea, .confirm')) drawList()
  }
  const stop = () => {
    removeEventListener(SYNC_EVENT, onNews)
    removeEventListener('storage', onNews)
  }
  addEventListener(SYNC_EVENT, onNews)
  addEventListener('storage', onNews)
  return h(
    'section',
    { class: 'reflection' },
    label,
    question,
    note,
    h('div', { class: 'row save-row' }, saveButton, status),
    list,
  )
}

/** Tao's backup line: shown while sync is off and some entries are in no Export. */
function backupLine(j) {
  if (syncer.record()) return null
  const last = Date.parse(j.lastExportAt) || 0
  const newer = j.entries.filter((e) => !last || Date.parse(e.updatedAt) > last).length
  const age = last ? `Last backup ${Math.round((Date.now() - last) / DAY)} day(s) ago. ` : 'Not backed up yet. '
  if (!newer) return last ? h('p', { class: 'muted small', text: age.trim() }) : null
  const what = newer === 1 ? '1 entry is' : newer + ' entries are'
  const next = syncOffered() ? 'Turn on sync, or Export it now.' : 'Export it now.'
  return h('p', { class: 'backup', text: `${age}${what} only in this browser. ${next}` })
}

/** The journal that "Use only this account's journal" kept aside here, with Restore (none when it is empty). */
function keptLine(redraw) {
  const kept = keptJournal({ journal: journalStore, state, storage })
  if (!kept) return null
  const what = [
    kept.entries ? plural(kept.entries, 'entry', 'entries') : null,
    kept.draws ? plural(kept.draws, 'draw', 'draws') : null,
  ]
    .filter(Boolean)
    .join(', ')
  return h(
    'p',
    { class: 'sync-warn' },
    `This browser kept the journal it held before you chose “Use only this account’s journal” (${what}). `,
    btn(
      'Restore it (merge)',
      'quiet',
      async () => {
        const r = await kept.restore()
        if (r.message) toast(r.message, { warn: true })
        else if (r.ok) toast('Restored and merged.')
        redraw()
      },
      'restore',
    ),
  )
}

function exportJournal(after) {
  const at = new Date().toISOString()
  state.change((j) => {
    j.lastExportAt = at
  }).then(after) // may wait for a removal in another tab; the file goes now
  const blob = new Blob([journalStore.toExport({ ...state.journal, lastExportAt: at })], {
    type: 'application/json',
  })
  const url = URL.createObjectURL(blob)
  const a = h('a', { href: url, download: journalStore.exportFilename(), hidden: true })
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 30000)
}

/**
 * The Journal page. `sections` are the sutra's sections ({ n, title }); `route(path, text, cls)` makes a link.
 * The core's Sync box and its sync news call redraw(): it keeps focus, scroll and the open state of More and Draw
 * history, and it waits while an editor or a confirm box is open (closing one draws the page).
 */
export function journalPage({ sections, route }) {
  const page = h('article', { class: 'page journal' })
  const importArea = h('div', { class: 'import-area' })
  const file = h('input', {
    type: 'file',
    accept: 'application/json,.json',
    hidden: true,
    onchange: () => importFile(),
  })
  const linkTo = (n) =>
    route('p/' + n, two(n) + ' · ' + (sections[n - 1]?.title ?? 'Section ' + n) + '  →', 'entry-link')
  const busy = () => !!page.querySelector('textarea, .confirm')
  // force: the editor or confirm box that asked for it is closing.
  const redraw = (force = false) => {
    if (!page.isConnected || (force !== true && busy())) return
    const open = Object.fromEntries(
      [...page.querySelectorAll('details')].map((d) => [d.dataset.name || 'more', d.open]),
    )
    keepingFocus(page, () => {
      paint(open)
      for (const d of page.querySelectorAll('details')) d.open = !!open[d.dataset.name || 'more']
    })
  }
  const done = () => {
    fill(importArea)
    redraw(true)
  }
  async function importFile() {
    const f = file.files?.[0]
    if (!f) return
    let r
    try {
      r = journalStore.validate(JSON.parse(await f.text()))
    } catch {
      r = { ok: false, reason: 'That file could not be read as a journal.' }
    } finally {
      file.value = ''
    }
    if (!r.ok) {
      toast(r.reason, { warn: true })
      return
    }
    const stamp = syncer.stamp()
    const merge = btn('Merge', 'primary', async () => {
      const ok = await state.change((j) => journalStore.merge(j, r.journal), stamp)
      fill(importArea)
      if (ok) toast('Imported and merged.')
      redraw(true)
    })
    fill(
      importArea,
      h(
        'div',
        { class: 'confirm', role: 'alertdialog', 'aria-label': 'Import a journal' },
        h('span', {
          text: `File has ${plural(r.journal.entries.length, 'entry', 'entries')} and ${plural(r.journal.draws.length, 'draw', 'draws')}. Merge combines both journals; where they disagree, the newer edit or deletion wins.`,
        }),
        merge,
        btn('Cancel', 'quiet', () => {
          done()
          page.querySelector('[data-focus="import"]')?.focus()
        }),
      ),
    )
    merge.focus()
  }
  function paint(open = {}) {
    const j = state.journal
    const on = !!syncer.record()
    const exportButton = btn('Export', 'quiet', () => exportJournal(() => redraw()), 'export')
    const importButton = btn('Import', 'quiet', () => file.click(), 'import')
    const entries = [...j.entries].reverse()
    const draws = [...j.draws].reverse()
    const sync = syncOffered()
      ? syncUi.syncSection(redraw, {
          more: [on ? exportButton : null, importButton, file],
          moreOpen: !!open.more,
        })
      : h(
          'section',
          { class: 'sync-box', 'aria-label': 'Copies' },
          h(
            'p',
            { class: 'muted small' },
            storageBlocked()
              ? 'Sync is off while this browser’s storage is unavailable. Export keeps a copy.'
              : 'Sync works on the website, diamond.windupworkshop.com. Here, Export keeps a copy.',
          ),
          h('div', { class: 'row' }, exportButton, importButton, file),
        )
    fill(
      page,
      h('div', { class: 'label', text: 'In this browser' }),
      h('h1', { text: 'My journal' }),
      h('p', {
        text: 'Your reflections and draws live in this browser. Anyone who uses this browser profile can read them. If you turn on sync, a copy is also kept on our server for your other devices. That copy is not end-to-end encrypted, and “Delete synced copy” removes it.',
      }),
      h('p', { class: 'count', text: plural(j.entries.length, 'entry', 'entries') + ' · ' + plural(j.draws.length, 'draw', 'draws') }),
      storageBlocked() ? h('p', { class: 'sync-warn', text: STORAGE_WARNING }) : null,
      backupLine(j),
      keptLine(redraw),
      syncOffered() && !on ? h('div', { class: 'row' }, exportButton) : null,
      entries.length
        ? h(
            'ul',
            { class: 'entries' },
            entries.map((e) => entryItem(e, { done, link: linkTo(e.unit) })),
          )
        : [
            h('p', { text: 'Write under a question at the end of any section. Your words will appear here.' }),
            route('contents', 'Choose a section  →', 'primary'),
          ],
      importArea,
      sync,
      draws.length
        ? h(
            'details',
            { 'data-name': 'draws', class: 'draw-history' },
            h('summary', { text: `Draw history (${draws.length})` }),
            h('ol', { class: 'draws' }, draws.map((d) => drawItem(d))),
          )
        : null,
    )
  }
  function drawItem(d) {
    const li = h('li', { class: 'draw-entry' })
    const when = Number.isNaN(Date.parse(d.at)) ? '' : new Date(d.at).toLocaleDateString(undefined, { dateStyle: 'medium' })
    const ask = () => {
      const stamp = syncer.stamp()
      const keep = btn('Keep', 'quiet', () => {
        redraw(true)
        page.querySelector(`[data-focus="${'remove:' + d.id}"]`)?.focus()
      })
      fill(
        li,
        h(
          'div',
          { class: 'confirm', role: 'alertdialog', 'aria-label': 'Remove a draw' },
          h('span', { text: `Remove the draw of section ${d.unit} (${when}) from the history?` }),
          btn('Remove', 'danger', async () => {
            await state.change((j) => { journalStore.remove(j, d.id) }, stamp)
            redraw(true)
          }),
          keep,
        ),
      )
      keep.focus()
    }
    return fill(
      li,
      h('span', { class: 'when', text: when }),
      linkTo(d.unit),
      h('button', {
        class: 'btn quiet small',
        type: 'button',
        text: 'Remove',
        'aria-label': `Remove the draw of section ${d.unit} (${when}) from the history`,
        'data-focus': 'remove:' + d.id,
        onclick: ask,
      }),
    )
  }
  paint()
  // A status-only sync must not close an open box. A save in another tab draws the page again.
  syncUi.onSyncNews(page, redraw, { onlyWhenChanged: true, journalKey: journalStore.KEY })
  return page
}

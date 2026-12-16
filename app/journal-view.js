// The journal on the page: the box under each section's question (a draft, Save, and that section's entries) and
// the Journal page (the Sync box, Export, Import, the entries, the draw history). Text goes in through textContent only.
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

/** The element whose data-focus is `key` (compared as a string: an id from a file may hold any character). */
const byFocus = (root, key) =>
  key ? [...root.querySelectorAll('[data-focus]')].find((el) => el.dataset.focus === key) ?? null : null

/** Run fn, then give focus back to the element that had it (matched by data-focus), and keep the scroll. */
function keepingFocus(root, fn) {
  const key = document.activeElement?.closest?.('[data-focus]')?.dataset.focus
  const y = window.scrollY
  fn()
  if (window.scrollY !== y) window.scrollTo(0, y)
  byFocus(root, key)?.focus({ preventScroll: true })
}

/** What the core's sync news waits for (sync-ui.js BUSY): an open editor, a confirm box, a passkey ceremony. */
export const BUSY = 'textarea, .confirm, [aria-busy="true"]'

let confirmId = 0
/** A confirm box: its question is read with it, and Escape does what `no` does. */
function confirmBox(label, question, yes, no) {
  const id = 'confirm-' + ++confirmId
  return h(
    'div',
    {
      class: 'confirm',
      role: 'alertdialog',
      'aria-label': label,
      'aria-describedby': id,
      onkeydown: (ev) => {
        if (ev.key !== 'Escape') return
        ev.preventDefault()
        no.click()
      },
    },
    h('span', { id, text: question }),
    yes,
    no,
  )
}

/**
 * One saved entry, with Edit and Delete. Its editor and its confirm box live in memory only; each captures the
 * sync account at the time it opens (syncer.stamp()), so a save after another tab switched account is refused.
 * Closing the editor or the box draws this row again and then calls done(), which draws the list when no other
 * row has a box open. `link` is the section link on the Journal page (null on the section page); `fallback()` is
 * the element that takes focus when a deleted entry has no next entry.
 */
function entryItem(e, { done, link = null, fallback = () => null }) {
  const li = h('li', { class: 'entry-item' })
  const where = () => `section ${e.unit}, ${dayOf(e.createdAt)}`
  const view = () =>
    fill(
      li,
      link,
      h('p', { class: 'entry', text: e.text }),
      h(
        'div',
        { class: 'row' },
        h('small', { class: 'when', text: dayOf(e.createdAt) }),
        h('button', {
          class: 'btn quiet',
          type: 'button',
          text: 'Edit',
          'aria-label': 'Edit entry: ' + where(),
          'data-focus': 'edit:' + e.id,
          onclick: edit,
        }),
        h('button', {
          class: 'btn quiet',
          type: 'button',
          text: 'Delete',
          'aria-label': 'Delete entry: ' + where(),
          'data-focus': 'delete:' + e.id,
          onclick: ask,
        }),
      ),
    )
  const held = () => state.journal.entries.find((x) => x.id === e.id)
  /** Close this row's box, then let the list catch up; focus goes to `key` (or the next entry, or fallback()). */
  const close = (key) => {
    const now = held()
    if (now) {
      e = now
      view()
    }
    const next = !now && li.nextElementSibling?.querySelector('[data-focus^="edit:"]')?.dataset.focus
    if (!now) li.remove()
    done()
    const to = now ? byFocus(document, key) : byFocus(document, next) ?? fallback()
    to?.focus()
  }
  // A row drawn before another tab, device or account changed the journal: its entry is not here any more.
  const stale = () => {
    if (held()) return false
    toast('That entry is not in this journal any more.')
    close()
    return true
  }
  const edit = () => {
    if (stale()) return
    e = held() // the text as it is now: the row may have been drawn before a sync or an account change
    const stamp = syncer.stamp()
    const box = keepAboveKeyboard(h('textarea', { rows: 5, 'aria-label': 'Edit entry: ' + where() }))
    box.value = e.text
    const msg = h('small', { role: 'status' })
    let saving = false
    let added = null // the entry a failed save added in memory: a second try changes it, not a new copy
    const save = async () => {
      const text = box.value.trim()
      if (!text) {
        msg.textContent = 'The entry is empty. To remove it, use Delete.'
        return
      }
      if (saving) return
      saving = true
      let ok = false
      try {
        // An entry that another tab or device removed meanwhile is saved as a new entry: the text is not lost.
        ok = await state.change((j) => {
          if (j.entries.some((x) => x.id === e.id)) journalStore.updateEntry(j, e.id, text)
          else if (added && j.entries.some((x) => x.id === added)) journalStore.updateEntry(j, added, text)
          else added = journalStore.addEntry(j, { unit: e.unit, text }).id
        }, stamp)
      } finally {
        saving = false
      }
      if (!ok) {
        msg.textContent = 'Not saved. Your words are still here.'
        return
      }
      if (added && !held()) e = state.journal.entries.find((x) => x.id === added) ?? e
      close('edit:' + e.id)
    }
    const cancel = btn('Cancel', 'quiet', () => close('edit:' + e.id))
    fill(
      li,
      link,
      box,
      h(
        'div',
        {
          class: 'row',
          onkeydown: (ev) => {
            if (ev.key === 'Escape') cancel.click()
          },
        },
        btn('Save', 'primary', save),
        cancel,
      ),
      msg,
    )
    box.focus()
  }
  const ask = () => {
    if (stale()) return
    e = held()
    const stamp = syncer.stamp()
    const keep = btn('Keep', 'quiet', () => close('delete:' + e.id))
    const yes = btn('Delete', 'danger', async () => {
      if (!(await state.change((j) => { journalStore.remove(j, e.id) }, stamp))) return
      toast('Entry deleted.')
      close()
    })
    fill(
      li,
      link,
      h('p', { class: 'entry', text: e.text }),
      confirmBox('Delete an entry', 'Delete this entry? This cannot be undone.', yes, keep),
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
  // The box belongs to the account it holds text under: taken when text first goes in, dropped when it is empty.
  let stamp = note.value.trim() ? syncer.stamp() : null
  const idle = () =>
    storageBlocked() ? STORAGE_WARNING : 'Draft kept in this browser. Save adds it to your journal.'
  const status = h('small', { role: 'status', text: idle() })
  current?.release()
  const newWriter = () =>
    draftWriter({
      load: () => journalStore.loadDraft(n, storage),
      save: (v) => {
        const ok = journalStore.saveDraft(n, v, storage)
        if (!ok) status.textContent = STORAGE_WARNING
        return ok
      },
      text: () => note.value,
    })
  let writer = newWriter()
  current = writer
  note.addEventListener('input', () => {
    if (!note.value.trim()) stamp = null
    else stamp ??= syncer.stamp()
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
          .map((e) => entryItem(e, { done: settle, fallback: () => note })),
      ),
    )
  // An open editor or confirm box in the list keeps its text: the list waits until it closes.
  const settle = () => {
    if (!list.querySelector(BUSY)) drawList()
  }
  drawList()
  let saving = false
  let pending = null // the entry a failed Save added in memory (the core keeps it for Export): a retry changes it
  const save = async () => {
    const raw = note.value
    const text = raw.trim()
    if (!text) {
      status.textContent = 'Write something first.'
      return
    }
    if (saving) return
    saving = true
    // aria-disabled, not disabled: a disabled button loses focus.
    saveButton.setAttribute('aria-disabled', 'true')
    let ok = false
    try {
      ok = await state.change((j) => {
        // A copy that a refused Save left in memory (this visit or an earlier one) is reused, not added again.
        const saved = new Set(journalStore.load(storage).entries.map((x) => x.id))
        pending ??= j.entries.find((x) => x.unit === n && x.text === text && !saved.has(x.id))?.id ?? null
        if (pending && j.entries.some((x) => x.id === pending)) journalStore.updateEntry(j, pending, text)
        else pending = journalStore.addEntry(j, { unit: n, text }).id
      }, stamp ?? syncer.stamp())
    } finally {
      saving = false
      saveButton.removeAttribute('aria-disabled')
    }
    // A draft is cleared only after its Save worked.
    if (!ok) {
      status.textContent = storageBlocked() ? STORAGE_WARNING : 'Not saved. Your words are still here.'
      return
    }
    pending = null
    if (note.value === raw) {
      note.value = ''
      stamp = null
    }
    writer.saved(raw)
    settle()
    status.textContent = storageBlocked() ? STORAGE_WARNING : 'Saved to your journal.'
  }
  const saveButton = btn('Save', 'primary', save)
  // Sync news or a save in another tab: only the list is drawn again. The box, its text and its focus stay. An open
  // editor or confirm box in the list waits; closing it draws the list anyway.
  const onNews = (e) => {
    if (!list.isConnected) return stop()
    if (e.type === 'storage' && e.key !== journalStore.KEY && e.key !== null) return
    // A removal kept this page (another box held text) and ended this empty box's writer: start a new one.
    if (e.detail?.wiped && !note.value.trim() && current === writer) {
      writer = newWriter()
      current = writer
    }
    settle()
  }
  // Leaving the page takes the listeners away (checked after the new page is drawn).
  const onLeave = () => setTimeout(() => list.isConnected || stop())
  const stop = () => {
    removeEventListener(SYNC_EVENT, onNews)
    removeEventListener('storage', onNews)
    removeEventListener('hashchange', onLeave)
  }
  addEventListener(SYNC_EVENT, onNews)
  addEventListener('storage', onNews)
  addEventListener('hashchange', onLeave)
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
  const days = Math.max(0, Math.floor((Date.now() - last) / DAY))
  const age = !last
    ? 'Not backed up yet. '
    : days
      ? `Last backup ${plural(days, 'day', 'days')} ago. `
      : 'Last backup today. '
  if (!newer) return last ? h('p', { class: 'muted small', text: age.trim() }) : null
  const what = newer === 1 ? '1 entry is' : newer + ' entries are'
  const next = syncOffered() ? 'Turn on sync, or Export now.' : 'Export now.'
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
        if (r.message) toast(r.message, { warn: true, ms: 8000 })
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
  const linkTo = (n, key) => {
    const a = route('p/' + n, two(n) + ' · ' + (sections[n - 1]?.title ?? 'Section ' + n) + '  →', 'entry-link')
    a.dataset.focus = key
    return a
  }
  const busy = () => !!page.querySelector(BUSY)
  // force: the box that asked for it is closing (an Import confirm); a passkey ceremony still waits.
  const redraw = (force = false) => {
    if (!page.isConnected) return
    if (force === true ? page.querySelector('[aria-busy="true"]') : busy()) return
    const open = Object.fromEntries(
      [...page.querySelectorAll('details')].map((d) => [d.dataset.name || 'more', d.open]),
    )
    keepingFocus(page, () => {
      paint(open)
      for (const d of page.querySelectorAll('details')) d.open = !!open[d.dataset.name || 'more']
    })
  }
  // A row's box closed: the page catches up unless another box is still open.
  const settle = () => redraw()
  const count = () => byFocus(page, 'count')
  const closeImport = (focus) => {
    fill(importArea)
    redraw()
    byFocus(page, focus)?.focus()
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
      toast(r.reason, { warn: true, ms: 8000 })
      return
    }
    const cancel = btn('Cancel', 'quiet', () => closeImport('import'))
    if (!r.journal.entries.length && !r.journal.draws.length && !r.journal.tombstones.length) {
      fill(
        importArea,
        confirmBox('Import a journal', 'This file holds no entries or draws.', null, cancel),
      )
      cancel.focus()
      return
    }
    const stamp = syncer.stamp()
    const merge = btn('Merge', 'primary', async () => {
      const ok = await state.change((j) => journalStore.merge(j, r.journal), stamp)
      if (ok) toast('Imported and merged.')
      closeImport('import')
    })
    fill(
      importArea,
      confirmBox(
        'Import a journal',
        `This file has ${plural(r.journal.entries.length, 'entry', 'entries')} and ${plural(r.journal.draws.length, 'draw', 'draws')}${r.journal.tombstones.length ? ` and ${plural(r.journal.tombstones.length, 'deletion', 'deletions')}` : ''}. Merge combines both journals; where they disagree, the newer edit or deletion wins.`,
        merge,
        cancel,
      ),
    )
    merge.focus()
  }
  function paint(open = {}) {
    const j = state.journal
    const on = !!syncer.record()
    const offered = syncOffered()
    const exportButton = btn('Export', 'quiet', () => exportJournal(() => redraw()), 'export')
    const importButton = btn('Import', 'quiet', () => file.click(), 'import')
    const entries = [...j.entries].reverse()
    const draws = [...j.draws].reverse()
    const sync = offered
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
      h('div', { class: 'label', text: on ? 'In this browser, synced' : 'In this browser' }),
      h('h1', { text: 'My journal' }),
      h('p', {
        text:
          'Your reflections and draws live in this browser. Anyone who uses this browser profile can read them.' +
          (offered
            ? ' If you turn on sync, a copy is also kept on our server for your other devices. That copy is not end-to-end encrypted, and “Delete synced copy” removes it.'
            : ''),
      }),
      storageBlocked() ? h('p', { class: 'sync-warn', text: STORAGE_WARNING }) : null,
      // Sync and the copies come first, so a reader on a second device finds them before a long list.
      sync,
      importArea,
      backupLine(j),
      keptLine(redraw),
      offered && !on ? h('div', { class: 'row' }, exportButton) : null,
      h('h2', { class: 'entries-head', text: 'Entries' }),
      h('p', {
        class: 'count',
        tabindex: '-1',
        'data-focus': 'count',
        text: plural(j.entries.length, 'entry', 'entries') + ' · ' + plural(j.draws.length, 'draw', 'draws'),
      }),
      entries.length
        ? h(
            'ul',
            { class: 'entries' },
            entries.map((e) => entryItem(e, { done: settle, link: linkTo(e.unit, 'link:' + e.id), fallback: count })),
          )
        : [
            h('p', { text: 'Write under a question at the end of any section. Your words will appear here.' }),
            route('contents', 'Choose a section  →', 'primary'),
          ],
      draws.length
        ? h(
            'details',
            { 'data-name': 'draws', class: 'draw-history' },
            h('summary', { text: `Draw history (${draws.length})`, 'data-focus': 'draws' }),
            h('ol', { class: 'draws' }, draws.map((d) => drawItem(d))),
          )
        : null,
    )
  }
  function drawItem(d) {
    const li = h('li', { class: 'draw-entry' })
    const when = Number.isNaN(Date.parse(d.at)) ? '' : new Date(d.at).toLocaleDateString(undefined, { dateStyle: 'medium' })
    const held = () => state.journal.draws.some((x) => x.id === d.id)
    const view = () =>
      fill(
        li,
        h('span', { class: 'when', text: when }),
        linkTo(d.unit, 'draw:' + d.id),
        h('button', {
          class: 'btn quiet small',
          type: 'button',
          text: 'Remove',
          'aria-label': `Remove the draw of section ${d.unit} (${when}) from the history`,
          'data-focus': 'remove:' + d.id,
          onclick: ask,
        }),
      )
    // Close the box; a draw that is gone takes its row with it, and focus goes to the next draw.
    const close = () => {
      if (held()) {
        view()
        settle()
        byFocus(page, 'remove:' + d.id)?.focus()
        return
      }
      const next = li.nextElementSibling?.querySelector('[data-focus^="remove:"]')?.dataset.focus
      li.remove()
      settle()
      ;(byFocus(page, next) ?? byFocus(page, 'draws') ?? count())?.focus()
    }
    const ask = () => {
      if (!held()) {
        toast('That draw is not in this journal any more.')
        return close()
      }
      const stamp = syncer.stamp()
      const keep = btn('Keep', 'quiet', close)
      const yes = btn('Remove', 'danger', async () => {
        if (!(await state.change((j) => { journalStore.remove(j, d.id) }, stamp))) return
        toast('Draw removed.')
        close()
      })
      fill(li, confirmBox('Remove a draw', `Remove the draw of section ${d.unit} (${when}) from the history?`, yes, keep))
      keep.focus()
    }
    return view()
  }
  paint()
  // A status-only sync must not close an open box. A save in another tab draws the page again.
  syncUi.onSyncNews(page, redraw, { onlyWhenChanged: true, journalKey: journalStore.KEY })
  return page
}

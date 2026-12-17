// A bottom sheet for drawers. The whole sheet is one history entry: the phone's Back closes it, and moving from
// drawer to drawer happens inside it (its own "←", and the crumbs: a tap on an earlier step goes back to it).
// A drawer already in the trail is not stacked again: the sheet goes back to it.
// The page under it keeps its visit token and scroll place.
// Going back (←, a crumb, Close) brings the drawer or page to where the reader left it, and the thing tapped there
// blinks (js/core/trail.js, as in the Tao reader), so a web of drawers can be walked back one step at a time.
// The portable copy joins every module into one script, so each top-level name here is unique.
import { alignTo, blink, findRecord, focusQuiet, recordOf } from './js/core/trail.js'

let sheetViews = [] // functions that each give { kind, title, nodes }
let sheetHash = null // the page the sheet opened on
let sheetLabels = [] // a copy of each shown view's title (Chinese keeps its lang), for the crumbs
let sheetReturns = [] // for each view left by a tap inside it: that link's record and the view's scroll
let sheetRoot, sheetPanel, sheetKind, sheetTitle, sheetBody, sheetBackButton, sheetCrumbs, sheetOpener
let sheetLeaveTo = '' // a page to open once the sheet's history entry is gone
let sheetClosing = false // a close waits for its popstate; a second close in that time does nothing

const sheetEl = (tag, cls, ...children) => {
  const node = document.createElement(tag)
  if (cls) node.className = cls
  node.append(...children)
  return node
}
const sheetButton = (text, name, action) => {
  const b = sheetEl('button', 'icon', text)
  b.type = 'button'
  b.setAttribute('aria-label', name)
  b.onclick = action
  return b
}

export function sheetOpen() {
  return sheetViews.length > 0
}

function buildSheet() {
  if (sheetRoot) return
  sheetKind = sheetEl('span', 'sheet-kind')
  sheetTitle = sheetEl('h2', '')
  sheetTitle.id = 'sheet-title'
  sheetTitle.tabIndex = -1
  sheetBackButton = sheetButton('←', 'Back', () => {
    sheetViews.pop()
    showSheetTop(true)
  })
  sheetCrumbs = sheetEl('nav', 'crumbs')
  sheetCrumbs.setAttribute('aria-label', 'What you opened here')
  sheetCrumbs.addEventListener('scroll', markHiddenCrumbs, { passive: true })
  sheetBody = sheetEl('div', 'sheet-body')
  sheetBody.onclick = leaveFromSheet
  const grab = sheetEl('div', 'grab')
  grab.setAttribute('aria-hidden', 'true')
  sheetPanel = sheetEl(
    'section',
    'sheet',
    grab,
    sheetEl(
      'header',
      '',
      sheetBackButton,
      sheetEl('div', 'sheet-name', sheetKind, sheetTitle),
      sheetButton('×', 'Close', closeSheet),
    ),
    sheetCrumbs,
    sheetBody,
  )
  sheetPanel.setAttribute('role', 'dialog')
  sheetPanel.setAttribute('aria-modal', 'true')
  sheetPanel.setAttribute('aria-labelledby', 'sheet-title')
  const scrim = sheetEl('div', 'scrim')
  scrim.onclick = closeSheet
  sheetRoot = sheetEl('div', 'sheet-root', scrim, sheetPanel)
  sheetRoot.hidden = true
  document.body.append(sheetRoot)
  pullToClose()
  document.addEventListener('keydown', (event) => {
    if (!sheetOpen()) return
    if (event.key === 'Escape') closeSheet()
    if (event.key === 'Tab') keepFocusIn(event)
  })
}

// back: an earlier view shows again, at its scroll, and the link that led on from it blinks.
// quiet: a kept trail opens again; it focuses and blinks its own link (reopenSheet).
function showSheetTop(back = false, quiet = false) {
  const view = sheetViews.at(-1)()
  sheetKind.textContent = view.kind
  sheetTitle.replaceChildren(view.title)
  sheetBody.replaceChildren(...view.nodes)
  sheetBody.scrollTop = 0
  sheetBackButton.hidden = sheetViews.length < 2
  sheetLabels.length = sheetViews.length
  sheetLabels[sheetViews.length - 1] = sheetTitle.textContent.trim()
    ? [...sheetTitle.cloneNode(true).childNodes]
    : [view.kind || 'Note']
  showSheetCrumbs()
  sheetReturns.length = sheetViews.length
  const ret = back && sheetReturns.at(-1)
  // The view is built again: its <details> ("More") open as they were, so the link inside shows again.
  if (ret) sheetBody.querySelectorAll('details').forEach((d, i) => (d.open = !!ret.open[i]))
  const left = ret && findRecord(sheetBody, ret)
  if (left) {
    sheetBody.scrollTop = ret.scrollTop
    alignTo(left, ret.top, sheetBody)
    blink(left)
    focusQuiet(left)
    return
  }
  if (quiet) return
  sheetTitle.focus({ preventScroll: true })
  // A step deeper: the crumb of where the reader is now blinks.
  if (!back && sheetViews.length > 1) blink(sheetCrumbs.querySelector('.crumb.here'))
}

// The trail of drawers opened in this sheet. Tap an earlier step to go back to it.
function showSheetCrumbs() {
  sheetCrumbs.hidden = sheetViews.length < 2
  if (sheetCrumbs.hidden) return sheetCrumbs.replaceChildren()
  // A list, so a screen reader says how many steps there are; the "›" before each step is not read.
  const steps = sheetLabels.map((label, i) => {
    const text = label.map((part) => (typeof part === 'string' ? part : part.cloneNode(true)))
    let step
    if (i === sheetLabels.length - 1) {
      step = sheetEl('span', 'crumb here', ...text)
      step.setAttribute('aria-current', 'location')
    } else {
      step = sheetEl('button', 'crumb', ...text)
      step.type = 'button'
      step.onclick = () => {
        sheetViews.length = i + 1
        showSheetTop(true)
      }
    }
    if (!i) return sheetEl('li', '', step)
    const sep = sheetEl('span', 'sep', '›')
    sep.setAttribute('aria-hidden', 'true')
    return sheetEl('li', '', sep, step)
  })
  const list = sheetEl('ol', '', ...steps)
  list.setAttribute('role', 'list') // WebKit drops the list role when list-style is none
  sheetCrumbs.replaceChildren(list)
  sheetCrumbs.scrollLeft = sheetCrumbs.scrollWidth // the newest steps show
  markHiddenCrumbs()
}

// The left edge fades while earlier steps are scrolled out of view.
function markHiddenCrumbs() {
  sheetCrumbs.classList.toggle('more-left', sheetCrumbs.scrollLeft > 4)
}

// Everything but the sheet is inert while it is open, so a screen reader and Tab stay in it.
function setPageInert(on) {
  for (const node of document.body.children) if (node !== sheetRoot) node.inert = on
}

/** Opens the sheet with one view, or adds the view on top when the sheet is already open. */
export function openSheet(view, opener = document.activeElement) {
  buildSheet()
  if (sheetOpen()) return pushSheet(view, opener)
  sheetViews = [view]
  sheetReturns = []
  sheetOpener = opener
  sheetClosing = false
  // Without a history entry (a browser that refuses one), × and Escape still close the sheet.
  // On a sheet's kept entry that shows no sheet (its drawers are still loading, or could not be built), the new
  // sheet takes that entry over, so × and Back close it in one step.
  sheetHash = location.hash
  try {
    const { trail, ...state } = history.state || {}
    if (trail) history.replaceState({ ...state, sheet: true }, '')
    else history.pushState({ ...history.state, sheet: true }, '')
  } catch {}
  setPageInert(true)
  document.documentElement.classList.add('sheet-open')
  sheetRoot.hidden = false
  showSheetTop()
}

export function pushSheet(view, opener = document.activeElement) {
  // The link tapped in this view, so going back to it finds it again.
  // Anything else leaves no record, so an older one does not blink.
  sheetReturns[sheetViews.length - 1] =
    opener && sheetBody.contains(opener)
      ? {
          ...recordOf(sheetBody, opener, sheetBody),
          scrollTop: sheetBody.scrollTop,
          open: [...sheetBody.querySelectorAll('details')].map((d) => d.open),
        }
      : undefined
  // A drawer already in the trail: the sheet goes back to it, and the steps after it close.
  const open = view.key ? sheetViews.findIndex((v) => v.key === view.key) : -1
  if (open >= 0) sheetViews.length = open
  sheetViews.push(view)
  showSheetTop(open >= 0)
}

/** Closes the whole sheet through history, so the sheet's entry is gone and Back finds the page. */
export function closeSheet() {
  if (!sheetOpen() || sheetClosing) return
  if (history.state?.sheet) {
    sheetClosing = true
    history.back()
  } else hideSheet()
}

// leaving: the reader follows a link out of the sheet; the opener neither takes focus nor blinks.
function hideSheet({ leaving = false } = {}) {
  sheetViews = []
  sheetLabels = []
  sheetReturns = []
  sheetCrumbs.replaceChildren()
  sheetClosing = false
  sheetRoot.hidden = true
  setPageInert(false)
  document.documentElement.classList.remove('sheet-open')
  sheetPanel.style.transform = ''
  const leaveTo = sheetLeaveTo
  sheetLeaveTo = ''
  // A link to the page already open needs no navigation: focus goes back as on a plain close.
  if (leaving) return
  if (leaveTo && leaveTo !== location.hash) location.hash = leaveTo
  else if (sheetOpener?.isConnected) {
    // The word or phrase that opened the sheet blinks where it is.
    sheetOpener.focus({ preventScroll: true })
    blink(sheetOpener)
  } else document.querySelector('main')?.focus({ preventScroll: true })
}

// A link to another page in this book. The sheet's history entry stays, with the trail of drawers in it
// (`trail`), so Back (or a back swipe) comes to the page with the same drawers open, at the same place.
function leaveFromSheet(event) {
  const a = event.target.closest?.('a[href^="#"]')
  if (!a || event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey) return
  event.preventDefault()
  const href = a.getAttribute('href')
  const trail = sheetTrail(a)
  if (href === location.hash || !history.state?.sheet || !trail) {
    sheetLeaveTo = href
    return closeSheet()
  }
  try {
    history.replaceState({ ...history.state, trail }, '')
  } catch {
    sheetLeaveTo = href
    return closeSheet()
  }
  hideSheet({ leaving: true })
  location.hash = href
}

// What the sheet shows, in a form a history entry can keep: each drawer's key, the link that led on from each,
// the top drawer's scroll and open <details>, and the link the reader left by. Only drawers with a key can come
// back: the trail stops before the first one without.
function sheetTrail(left) {
  const keys = []
  for (const view of sheetViews) {
    if (!view.key) break
    keys.push(view.key)
  }
  if (!keys.length) return null
  const top = keys.length === sheetViews.length
  return {
    id: Math.random().toString(36).slice(2),
    keys,
    returns: sheetReturns.slice(0, keys.length),
    scroll: top ? sheetBody.scrollTop : 0,
    open: top ? [...sheetBody.querySelectorAll('details')].map((d) => d.open) : [],
    left: top && left && sheetBody.contains(left) ? recordOf(sheetBody, left, sheetBody) : null,
  }
}

/**
 * Shows a kept trail again (Back to a sheet's history entry): `views` are the drawers rebuilt from its keys.
 * The history entry is already the sheet's, so nothing is pushed. The link left by blinks.
 */
export function reopenSheet(views, trail, opener = null) {
  buildSheet()
  if (sheetOpen() || !views.length) return
  sheetViews = views
  sheetReturns = (trail.returns || []).slice(0, views.length)
  // The top drawer's label comes from showSheetTop, so each drawer is built once.
  sheetLabels = views.slice(0, -1).map((view) => {
    const shown = view()
    const title = sheetEl('span', '', shown.title)
    return title.textContent.trim() ? [...title.childNodes] : [shown.kind || 'Note']
  })
  sheetOpener = opener
  sheetClosing = false
  setPageInert(true)
  document.documentElement.classList.add('sheet-open')
  sheetRoot.hidden = false
  sheetHash = location.hash
  showSheetTop(false, true)
  if (views.length !== trail.keys.length) return sheetTitle.focus({ preventScroll: true })
  sheetBody.querySelectorAll('details').forEach((d, i) => (d.open = !!trail.open?.[i]))
  sheetBody.scrollTop = trail.scroll || 0
  const left = trail.left && findRecord(sheetBody, trail.left)
  if (left) {
    alignTo(left, trail.left.top, sheetBody)
    blink(left)
    focusQuiet(left)
  } else sheetTitle.focus({ preventScroll: true })
}

function keepFocusIn(event) {
  // Only what can take focus now: links inside a closed <details> cannot.
  const stops = [...sheetPanel.querySelectorAll('button, a[href], summary')].filter(
    (node) =>
      !node.hidden &&
      !node.closest('[hidden]') &&
      (node.tagName === 'SUMMARY' || !node.closest('details:not([open])')),
  )
  if (!stops.length) return
  const [first, last] = [stops[0], stops.at(-1)]
  // From the title, Shift+Tab reaches "←" on its own when it shows; otherwise it wraps to the end.
  const atStart =
    document.activeElement === first ||
    (document.activeElement === sheetTitle && sheetBackButton.hidden)
  if (event.shiftKey && atStart) {
    event.preventDefault()
    last.focus()
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault()
    first.focus()
  }
}

// Pull down from the handle, or from the body when it is scrolled to the top, to close.
function pullToClose() {
  let startY = null
  let moved = 0
  sheetPanel.addEventListener(
    'touchstart',
    (event) => {
      const onBody = sheetBody.contains(event.target)
      // The crumbs scroll sideways: a drag there does not move the sheet.
      startY =
        event.touches.length === 1 &&
        !sheetCrumbs.contains(event.target) &&
        (!onBody || sheetBody.scrollTop <= 0)
          ? event.touches[0].clientY
          : null
      moved = 0
    },
    { passive: true },
  )
  sheetPanel.addEventListener(
    'touchmove',
    (event) => {
      if (startY === null) return
      moved = event.touches[0].clientY - startY
      if (moved < 0) {
        startY = null
        sheetPanel.classList.remove('dragging')
        sheetPanel.style.transform = ''
        return
      }
      sheetPanel.classList.add('dragging')
      sheetPanel.style.transform = 'translateY(' + moved + 'px)'
    },
    { passive: true },
  )
  // The phone can take a drag over (a system gesture): the sheet goes back to its place.
  sheetPanel.addEventListener('touchcancel', () => {
    sheetPanel.classList.remove('dragging')
    sheetPanel.style.transform = ''
    startY = null
  })
  sheetPanel.addEventListener('touchend', () => {
    sheetPanel.classList.remove('dragging')
    if (startY !== null && moved > 90) closeSheet()
    else sheetPanel.style.transform = ''
    startY = null
  })
}

if (typeof window !== 'undefined') {
  // A reload (or a return from a source link) lands on the sheet's entry with no sheet on screen. Step back
  // onto the page's own entry, so the next Back leaves the page and does not stop on a twin of it.
  // A reopened sheet can change (deeper, back, a scroll): what it shows when the page goes is what a reload
  // or a return from another site opens.
  window.addEventListener('pagehide', () => {
    if (!sheetOpen() || !history.state?.trail) return
    const trail = sheetTrail(null)
    try {
      history.replaceState({ ...history.state, trail: trail || undefined }, '')
    } catch {}
  })
  // An entry with a kept trail stays: the reader opens its drawers again (reopenSheet).
  if (history.state?.sheet && !history.state.trail) history.back()
  window.addEventListener('popstate', () => {
    // A jump (the browser's history list) from a sheet to another page's sheet entry: this sheet closes.
    if (sheetOpen() && (!history.state?.sheet || location.hash !== sheetHash)) hideSheet()
    // Forward onto an old sheet entry with no trail: there is no sheet to show, so step back over it.
    else if (!sheetOpen() && history.state?.sheet && !history.state.trail) history.back()
  })
}

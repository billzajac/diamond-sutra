// "A ship of planks" (data/four-lines.json, a reading's `ship`): a ship drawn in SVG from twelve planks. "Replace a
// plank" puts in a new one, one at a time (or all at once). When every plank is new, Hobbes's second ship can be
// built from the old ones. "Look inside a plank" opens one plank into what it is made of, at any time. An old plank
// is worn (dashed), a new one solid: not by colour alone. The words come from the data; the drawing is made here.
// SVG through createElementNS and classes only: no innerHTML, no inline style in markup.

const SVG = 'http://www.w3.org/2000/svg'
const ROWS = 3
const COLS = 4

function svg(tag, attrs = {}, ...kids) {
  const node = document.createElementNS(SVG, tag)
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v)
  node.append(...kids)
  return node
}
// A hull of ROWS × COLS planks: each row narrows toward the keel, and the ends rise a little, like a boat.
function hull() {
  const top = 110,
    row = 15
  const edge = (y) => {
    const t = (y - top) / (ROWS * row)
    return [34 + 46 * t * t + 12 * t, 286 - 46 * t * t - 12 * t]
  }
  const planks = []
  for (let r = 0; r < ROWS; r++) {
    const y0 = top + r * row,
      y1 = y0 + row
    const [a0, b0] = edge(y0),
      [a1, b1] = edge(y1)
    for (let c = 0; c < COLS; c++) {
      const x = (a, b, k) => a + ((b - a) * k) / COLS
      const lift = (k) => -6 * Math.pow(Math.abs(k / COLS - 0.5) * 2, 3) // the ends rise
      const pts = [
        [x(a0, b0, c), y0 + lift(c)],
        [x(a0, b0, c + 1), y0 + lift(c + 1)],
        [x(a1, b1, c + 1), y1 + lift(c + 1)],
        [x(a1, b1, c), y1 + lift(c)],
      ]
      planks.push(pts.map((p) => p.map((n) => n.toFixed(1)).join(',')).join(' '))
    }
  }
  return planks
}
// One ship: its planks (old or new), a mast and a sail.
function ship(planks, fresh) {
  return svg(
    'g',
    { class: 'ship-boat' },
    svg('line', { class: 'ship-mast', x1: 160, y1: 112, x2: 160, y2: 28 }),
    svg('path', { class: 'ship-sail', d: 'M163 32 L163 102 L226 102 Z' }),
    svg('path', { class: 'ship-sail', d: 'M157 40 L157 102 L112 102 Z' }),
    ...planks.map((points, i) => svg('polygon', { class: 'plank' + (fresh[i] ? ' new' : ''), points })),
  )
}

export function shipWidget(data) {
  const make = (tag, cls, words) => {
    const node = document.createElement(tag)
    if (cls) node.className = cls
    if (words != null) node.textContent = words
    return node
  }
  const planks = hull()
  const n = planks.length
  // The order the planks are replaced in: spread over the hull, the same each visit.
  const order = Array.from({ length: n }, (_, i) => (i * 7) % n)
  let replaced = 0
  let mode = 'one' // one ship | two ships | inside a plank
  const box = make('figure', 'ship-card')
  const picture = svg('svg', { class: 'ship-svg', viewBox: '0 0 320 190', role: 'img' })
  const say = make('p', 'ship-say')
  say.setAttribute('aria-live', 'polite')
  const count = make('p', 'ship-count')
  count.setAttribute('aria-live', 'polite')
  const actions = make('div', 'ship-actions')
  const button = (words, act) => {
    const b = make('button', 'ship-button', words)
    b.type = 'button'
    b.addEventListener('click', act)
    return b
  }
  const replace = button(data.replace, () => {
    if (replaced < n) replaced++
    draw()
  })
  const all = button(data.all, () => {
    replaced = n
    draw()
  })
  all.classList.add('quiet-button')
  const second = button(data.second, () => {
    mode = 'two'
    draw()
  })
  const inside = button(data.inside, () => {
    mode = 'inside'
    draw()
  })
  const again = button(data.again, () => {
    replaced = mode === 'inside' && replaced < n ? replaced : 0 // back from inside a plank to the ship as it was
    mode = 'one'
    draw()
  })
  again.classList.add('quiet-button')
  actions.append(replace, all, second, inside, again)
  box.append(picture, count, say, actions)

  function draw() {
    const fresh = Array(n).fill(false)
    for (const i of order.slice(0, replaced)) fresh[i] = true
    const sea = svg('path', { class: 'ship-sea', d: 'M0 160 Q40 152 80 160 T160 160 T240 160 T320 160' })
    const kids = [sea]
    if (mode === 'two') {
      // The Athenians' ship, all new, and the one built from the old planks.
      const left = ship(planks, Array(n).fill(true))
      left.setAttribute('class', 'ship-boat ship-left')
      const right = ship(planks, Array(n).fill(false))
      right.setAttribute('class', 'ship-boat ship-right')
      kids.push(left, right)
    } else {
      kids.push(ship(planks, fresh))
      // The old planks pile up on the shore as they come out.
      const pile = svg('g', { class: 'ship-pile' })
      for (let i = 0; i < replaced; i++)
        pile.append(svg('rect', { class: 'plank', x: 8 + (i % 3) * 3, y: 178 - Math.floor(i / 3) * 4, width: 30, height: 3.4, rx: 1 }))
      kids.push(pile)
    }
    if (mode === 'inside') {
      // One plank, large, opens into what it is made of; the words come one by one, around it.
      kids.length = 0
      const at = svg('g', { class: 'ship-inside' })
      at.append(svg('rect', { class: 'plank new open', x: 105, y: 86, width: 110, height: 18, rx: 3 }))
      data.plank.forEach((word, i) => {
        const a = (i / data.plank.length) * Math.PI * 2 - Math.PI / 2
        const t = svg('text', { x: (160 + Math.cos(a) * 112).toFixed(1), y: (99 + Math.sin(a) * 70).toFixed(1), class: 'ship-word' }, word)
        t.classList.add('ship-word-' + i)
        at.append(t)
      })
      kids.push(at)
    }
    picture.replaceChildren(...kids)
    const done = replaced === n
    count.textContent = mode === 'one' ? data.count.replace('{n}', () => replaced).replace('{all}', () => n) : ''
    say.textContent =
      mode === 'two' ? data.sayTwo : mode === 'inside' ? data.sayInside : done ? data.sayDone : replaced ? data.saySome : data.sayStart
    picture.setAttribute('aria-label', data.label + ' ' + (count.textContent || say.textContent))
    replace.hidden = done || mode !== 'one'
    all.hidden = done || replaced === 0 || mode !== 'one'
    second.hidden = !done || mode === 'two'
    inside.hidden = mode === 'inside'
    again.hidden = replaced === 0 && mode === 'one'
  }
  draw()
  return box
}

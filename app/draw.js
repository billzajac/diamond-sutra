// The draw: thirty-two bamboo meal tickets (salākā) in a woven basket.
// The section is chosen first, with the browser's secure random numbers; the basket only shows the result.
// The portable copy joins every module into one script, so each top-level name here is unique.

const TICKETS = 32
const TWO_32 = 2 ** 32

/** A section, 1–32, each with exactly 1/32: rejection sampling over a Uint32 (2³² is a multiple of 32). */
export function drawTicket(fill = (a) => globalThis.crypto.getRandomValues(a)) {
  const limit = TWO_32 - (TWO_32 % TICKETS)
  const value = new Uint32Array(1)
  for (;;) {
    fill(value)
    if (value[0] < limit) return 1 + (value[0] % TICKETS)
  }
}

const SVG_NS = 'http://www.w3.org/2000/svg'
function svgNode(tag, attrs = {}, ...children) {
  const node = document.createElementNS(SVG_NS, tag)
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v)
  node.append(...children)
  return node
}

// Where each ticket lies: the same picture every time (a seeded generator).
function ticketPlaces() {
  let seed = 32
  const next = () => {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }
  return Array.from({ length: TICKETS }, (_, i) => {
    const r = Math.sqrt(next()) * 0.78
    const a = next() * Math.PI * 2
    return {
      n: i + 1,
      x: Math.cos(a) * r * 118,
      y: 8 + Math.sin(a) * r * 44,
      turn: next() * 140 - 70,
    }
  })
}

const ticketTransform = (t) =>
  `translate(${t.x.toFixed(1)}px, ${t.y.toFixed(1)}px) rotate(${t.turn.toFixed(1)}deg)`
const quiet = () => globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches

/**
 * The basket. onDraw() is called once, on the first tap of "Draw a ticket", and returns the section; the basket then
 * shows that ticket rising, and calls done(n) when the picture is still (at once without animation support or with
 * reduced motion). A finger moving over the basket stirs the tickets; that never changes the result.
 */
export function basket({ onDraw, done, shown = 0 }) {
  const places = ticketPlaces()
  const tickets = places.map((t) => {
    const g = svgNode(
      'g',
      { class: 'ticket' },
      svgNode('rect', { x: -3.5, y: -58, width: 7, height: 116, rx: 3 }),
      svgNode('path', { class: 'node', d: 'M-3.5-20h7M-3.5 24h7' }),
      svgNode('circle', { class: 'mark', cx: 0, cy: -46, r: 1.6 }),
    )
    g.style.transform = ticketTransform(t)
    return g
  })
  const number = svgNode('text', { class: 'ticket-number', x: 18, y: -74, 'text-anchor': 'start' })
  const weave = []
  for (let k = 1; k <= 4; k++)
    weave.push(
      svgNode('ellipse', { class: 'weave', cx: 0, cy: 14, rx: 150 - k * 9, ry: 66 - k * 4.2 }),
    )
  for (let k = 0; k < 24; k++) {
    const a = (k / 24) * Math.PI * 2
    weave.push(
      svgNode('path', {
        class: 'weave',
        d: `M${(Math.cos(a) * 112).toFixed(1)} ${(14 + Math.sin(a) * 49).toFixed(1)}L${(Math.cos(a) * 150).toFixed(1)} ${(14 + Math.sin(a) * 66).toFixed(1)}`,
      }),
    )
  }
  const svg = svgNode(
    'svg',
    { viewBox: '-180 -112 360 224', class: 'basket', role: 'img' },
    svgNode('title', {}, 'A woven basket holding thirty-two bamboo tickets'),
    svgNode('ellipse', { class: 'basket-floor', cx: 0, cy: 14, rx: 150, ry: 66 }),
    ...weave,
    svgNode('ellipse', { class: 'basket-rim', cx: 0, cy: 14, rx: 152, ry: 68 }),
    ...tickets,
    number,
  )
  let drawn = 0
  const nudging = []
  const stir = (event) => {
    if (drawn || quiet() || !tickets[0].animate) return
    const box = svg.getBoundingClientRect()
    if (!box.width) return
    const x = ((event.clientX - box.left) / box.width) * 360 - 180
    const y = ((event.clientY - box.top) / box.height) * 224 - 112
    places.forEach((t, i) => {
      // One nudge at a time per ticket, so a long drag stays light on a phone.
      if (Math.hypot(t.x - x, t.y - y) > 36 || nudging[i]?.playState === 'running') return
      const nudge = { ...t, turn: t.turn + (Math.random() * 16 - 8) }
      nudging[i] = tickets[i].animate(
        [
          { transform: ticketTransform(t) },
          { transform: ticketTransform(nudge) },
          { transform: ticketTransform(t) },
        ],
        {
          duration: 420,
          easing: 'ease-out',
        },
      )
    })
  }
  svg.addEventListener('pointermove', stir)
  const settle = (n) => {
    tickets[n - 1].style.transform = 'translate(0px, -40px) rotate(0deg) scale(1.35)'
    for (const g of tickets) if (g !== tickets[n - 1]) g.style.opacity = '0.25'
    svg.append(tickets[n - 1], number)
    number.textContent = String(n)
  }
  const go = Object.assign(document.createElement('button'), { className: 'primary draw-go' })
  go.textContent = 'Draw a ticket'
  go.type = 'button'
  go.onclick = () => {
    if (drawn) return
    drawn = onDraw()
    go.setAttribute('aria-disabled', 'true')
    go.textContent = 'Stirring…'
    const ticket = tickets[drawn - 1]
    const rest = tickets.filter((g) => g !== ticket)
    const finish = () => {
      number.textContent = String(drawn)
      if (!quiet()) number.animate?.([{ opacity: 0 }, { opacity: 1 }], { duration: 300 })
      go.hidden = true
      done(drawn)
    }
    if (quiet() || !ticket.animate) {
      settle(drawn)
      return finish()
    }
    svg.append(ticket, number)
    // The tickets stir, then the drawn one rises and turns upright, and the others settle back.
    places.forEach((t, i) => {
      const shake = [-1, 1, -1, 0].map((s) => ({
        transform: ticketTransform({ ...t, turn: t.turn + s * 9 }),
      }))
      tickets[i].animate(shake, { duration: 1100, easing: 'ease-in-out' })
    })
    for (const g of rest)
      g.animate([{ opacity: 1 }, { opacity: 0.25 }], {
        duration: 900,
        delay: 1100,
        fill: 'forwards',
      })
    ticket
      .animate(
        [
          { transform: ticketTransform(places[drawn - 1]) },
          { transform: 'translate(0px, -40px) rotate(0deg) scale(1.35)' },
        ],
        { duration: 1300, delay: 1100, easing: 'cubic-bezier(.2,.7,.2,1)', fill: 'forwards' },
      )
      .finished.then(finish, finish)
  }
  // Back to a draw already made: the ticket is already up, and there is nothing to draw.
  if (shown) {
    drawn = shown
    settle(shown)
    go.hidden = true
  }
  const figure = document.createElement('figure')
  figure.className = 'draw-figure'
  figure.append(svg, go)
  return figure
}

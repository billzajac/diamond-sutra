// "Where do I end?": a card on the Four lines page (data/four-lines.json, a reading's `scene`). On top, the four
// lines as buttons; under them, the words for the line chosen; then the picture; under it, a slider that goes
// further back in time and space.
//   I call it me: a standing figure, drawn as an outline (at this line only, faintly in a circle and a square, after
//     Leonardo's study of proportions), filled by a cloud of points that spills past its edge.
//   It is not me: the points stream in and out. The names of things (a song, a soda, the wind...) fade in and out
//     where their streams come in, a few at a time, each in its own place, with how it comes in, in words.
//   That is why I call it me: the slider runs forward to now, and the figure with its cloud returns.
//   Here: from the hands and feet, the mouth and the chest, body, speech and mind go out into the world.
// The slider goes further out, and so further back: the light from further away left it longer ago. Now, the Earth,
// the Solar System, the Milky Way, the Local Group, the observable universe, the beginning. Each stop is drawn about
// six times wider than the one before, here at the centre. The Earth is a globe with its land (globe.js). The Solar
// System has the Sun to one side and the orbits in proportion, squeezed by a square root. At the end the web of
// galaxies draws in to one bright point at the centre: all that can be seen now, once in a region far smaller than an
// atom (the stop's words say that it was hot and dense everywhere, and that the point is not the whole universe).
// Every name in the picture is also in a list under it, as text.
// Plain 2D canvas: no library, so the CSP, the offline copy and a phone all stay happy.
// No canvas (jsdom, a very old browser): the lines, their words and the slider's words still work as text.
import { reducedMotion } from './js/core/trail.js'
import { LAND } from './globe.js'

const POINTS = 560
// The globe looks at this place (degrees east, degrees north), where here is: Los Angeles, with North America round it.
const GLOBE = { lon: -118.24, lat: 34.05 }
// The planets: distance from the Sun (in AU, the Earth's own distance), the angle it is drawn at (from the Sun, 0 is
// toward the Earth), its dot's size (not to scale: at this scale no planet would show at all), and its colour.
const PLANETS = [
  [0.39, 2.4, 1.5, 'muted'], // Mercury
  [0.72, -0.95, 2.1, 'gold'], // Venus
  [1.52, 1.25, 1.8, 0], // Mars
  [5.2, -1.1, 4, 'gold'], // Jupiter
  [9.5, 0.9, 3.4, 'gold', 1], // Saturn, with its ring
  [19.2, -0.55, 2.8, 1], // Uranus
  [30, 0.3, 2.8, 3], // Neptune
]
const SUN_AT = 0.24 // the Earth's distance from the Sun, as a part of the Solar System stop's radius
const TAU = Math.PI * 2
const FAR = 7 // where the streams come in and go out, in figure units (the figure is 8 units tall)
const STRETCH = Math.log(6) // each step back on the slider: six times wider
const live = new Set() // each scene's stop(), until its page goes
let made = 0 // for the slider's id
/** Stop every scene: its loop, observers and listeners. The router calls this before it draws another page. */
export function stopScenes() {
  for (const stop of live) stop()
  live.clear()
}

// A small seeded random: the same scene on every visit.
function seeded(seed) {
  let s = seed >>> 0
  return () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296
}
const ease = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t))
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))

// The figure, in units: y runs down, from the top of the head (-4) to the soles (+4); the fingertips reach ±4, as in
// the drawing, so the square is 8 by 8 and the circle is centred at the navel. The canon is eight heads: the chin at
// -3, the fork of the legs near 0, the knees near +2. No sex is drawn, and no face.
// An arm runs from the shoulder `ARM.at`, a little lowered (`ARM.turn`): `arm(along, off)` is a place `along` it and
// `off` to its side (negative is the upper edge).
const ARM = { at: [0.93, -2.36], turn: 0.28 }
const arm = (along, off) => [
  ARM.at[0] + along * Math.cos(ARM.turn) - off * Math.sin(ARM.turn),
  ARM.at[1] + along * Math.sin(ARM.turn) + off * Math.cos(ARM.turn),
]
// The right half of the outline, from the crown down and round to the fork of the legs: [x, y], and a third number
// marks a corner (the curve is smooth between corners). The left half is its mirror.
const HALF = [
  ...[[0, -4], [0.16, -3.98], [0.3, -3.895], [0.39, -3.72], [0.405, -3.53], [0.385, -3.36], [0.35, -3.24]], // head
  ...[[0.3, -3.14, 1], [0.265, -3.05], [0.255, -2.96], [0.265, -2.89], [0.32, -2.81], [0.44, -2.74], [0.64, -2.67], [0.88, -2.6]], // neck
  ...[arm(0.2, -0.212), arm(0.5, -0.2), arm(0.9, -0.17), arm(1.25, -0.153), arm(1.55, -0.17), arm(1.9, -0.145)], // arm, above
  ...[arm(2.3, -0.125), arm(2.48, -0.15), arm(2.64, -0.195), arm(2.76, -0.2), [...arm(2.8, -0.14), 1]], // thumb
  ...[arm(2.95, -0.125), arm(3.12, -0.09), arm(3.2, 0), arm(3.12, 0.09), arm(2.9, 0.14), arm(2.65, 0.16), arm(2.45, 0.15)], // hand
  ...[arm(2.3, 0.106), arm(1.9, 0.153), arm(1.55, 0.17), arm(1.25, 0.145), arm(0.9, 0.179), arm(0.55, 0.187), arm(0.3, 0.179)], // arm, below
  ...[[0.757, -2.02, 1], [0.739, -1.75], [0.695, -1.4], [0.65, -1.0], [0.66, -0.7], [0.69, -0.4], [0.72, -0.1]], // ribs, waist, hip
  ...[[0.74, 0.2], [0.75, 0.6], [0.75, 1.1], [0.748, 1.6], [0.735, 1.95], [0.744, 2.2], [0.792, 2.55], [0.788, 2.9]], // thigh, knee, calf
  ...[[0.766, 3.3], [0.761, 3.6], [0.779, 3.74], [0.836, 3.81], [0.968, 3.89], [1.047, 3.95], [1.03, 3.995], [0.924, 4, 1]], // ankle, foot
  ...[[0.634, 4, 1], [0.554, 3.975], [0.519, 3.88], [0.532, 3.72], [0.528, 3.55], [0.458, 3.2], [0.352, 2.8], [0.317, 2.5]], // heel, calf
  ...[[0.326, 2.2], [0.317, 1.95], [0.282, 1.7], [0.229, 1.3], [0.167, 0.9], [0.106, 0.6], [0.053, 0.4], [0.018, 0.31], [0, 0.29]], // inside of the leg
]
// Faint lines inside the outline, right side (mirrored too): the jaw and the collarbone.
const HINTS = [
  [[0.3, -3.14], [0.17, -3.01], [0, -2.965]],
  [[0.08, -2.6], [0.3, -2.63], [0.62, -2.6]],
]
// A smooth curve through the points (Catmull-Rom), as a list of short straight steps.
function curve(pts, steps = 4) {
  const out = []
  const get = (i) => pts[clamp(i, 0, pts.length - 1)]
  for (let i = 0; i < pts.length - 1; i++) {
    const [a, b, c, d] = [get(i - 1), get(i), get(i + 1), get(i + 2)]
    for (let k = 0; k < steps; k++) {
      const t = k / steps
      out.push([0, 1].map((j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t)))
    }
  }
  out.push(pts[pts.length - 1].slice(0, 2))
  return out
}
// The whole outline as one closed list of places: both halves, smooth from corner to corner (and over the crown and
// the fork, which are not corners). The picture and `outside()` both use it, so they agree.
const OUTLINE = (() => {
  const all = [...HALF, ...HALF.slice(1, -1).reverse().map(([x, y, corner]) => [-x, y, corner])]
  const first = all.findIndex((p) => p[2])
  const round = [...all.slice(first), ...all.slice(0, first), all[first]]
  const out = []
  let run = []
  for (const p of round) {
    run.push(p)
    if (p[2] && run.length > 1) {
      out.push(...curve(run).slice(0, -1))
      run = [p]
    }
  }
  return out
})()
const NAVEL = { x: 0, y: -0.85 }
const CIRCLE = 4 - NAVEL.y // from the navel to the ground between the feet
// How far a place is outside the body (negative inside): the distance to the outline's nearest step.
function outside(x, y) {
  let d = Infinity,
    inside = false
  for (let i = 0, j = OUTLINE.length - 1; i < OUTLINE.length; j = i++) {
    const [x1, y1] = OUTLINE[j],
      [x2, y2] = OUTLINE[i]
    if (y1 > y !== y2 > y && x < x1 + ((x2 - x1) * (y - y1)) / (y2 - y1)) inside = !inside
    const dx = x2 - x1,
      dy = y2 - y1
    const t = clamp(((x - x1) * dx + (y - y1) * dy) / (dx * dx + dy * dy || 1))
    d = Math.min(d, Math.hypot(x - x1 - dx * t, y - y1 - dy * t))
  }
  return inside ? -d : d
}
// Where the actions go out from: the fingertips and the toes (body), the mouth (speech), the chest (mind: the sutra's
// 心 is also the heart).
const HANDS = [arm(3.2, 0), [1.05, 3.95]].flatMap(([x, y]) => [
  [-x, y],
  [x, y],
])
const MOUTH = [0, -3.22]
const MIND = [0, -1.8]

// How strong each part of the picture is at each of the four lines. `back` is where the slider goes: 0 is now.
const STEPS = [
  { figure: 1, frame: 1, held: 0.95, come: 0.08, go: 0.08, names: 0, acts: 0 },
  { figure: 0.3, frame: 0, held: 0.45, come: 0.95, go: 0.65, names: 1, acts: 0 },
  { figure: 0.85, frame: 0, held: 0.95, come: 0.45, go: 0.45, names: 0, acts: 0 },
  { figure: 0.7, frame: 0, held: 0.85, come: 0.25, go: 0.4, names: 0, acts: 1 },
]
const KINDS = 4 // how a thing comes in: into the body, through eyes and ears, on the skin, into the mind; a colour each

/** `rich(words)` turns the page's markup into nodes: the step's words can link to a meditation or a section. */
export function whereScene(scene, rich = (words) => [words]) {
  const make = (tag, cls, words) => {
    const node = document.createElement(tag)
    if (cls) node.className = cls
    if (words != null) node.textContent = words
    return node
  }
  const box = make('section', 'where-card')
  const title = make('p', 'where-title', scene.title)
  title.setAttribute('role', 'heading')
  title.setAttribute('aria-level', '4')
  title.id = 'where-title-' + (made + 1)
  box.setAttribute('aria-labelledby', title.id)
  const how = make('p', 'where-how', scene.how)
  const lines = make('div', 'where-lines')
  const lineButtons = scene.steps.map((s, i) => {
    const b = make('button', 'where-line', s.line)
    b.type = 'button'
    b.addEventListener('click', () => go(i))
    return b
  })
  lines.append(...lineButtons)
  // A box as tall as the longest of its texts, so nothing under it moves when the words change: every text sits,
  // hidden, in the same grid cell as the live words.
  const steady = (cls, texts) => {
    const outer = make('div', 'where-steady ' + cls)
    const live = make('p', 'where-live')
    live.setAttribute('aria-live', 'polite')
    for (const t of texts) {
      const ghost = make('p', 'where-ghost')
      ghost.setAttribute('aria-hidden', 'true')
      ghost.append(...t)
      outer.append(ghost)
    }
    outer.append(live)
    return [outer, live]
  }
  const stopWords = (s) => [make('strong', '', s.name), ...(s.say ? [' · ', ...rich(s.say)] : [])]
  const [sayBox, say] = steady('where-say', scene.steps.map((s) => rich(s.say)))
  const canvas = make('canvas', 'where-canvas')
  canvas.setAttribute('role', 'img')
  // The slider: further back in time and space.
  const back = make('div', 'where-back')
  const id = 'where-back-' + ++made
  const slideLabel = Object.assign(make('label', 'where-back-label', scene.back.label), { htmlFor: id })
  // Every name in the picture, as text, by how it comes in.
  const all = make('details', 'where-all')
  all.append(
    make('summary', '', scene.list),
    ...scene.kinds.map((name, k) => {
      const group = make('p', 'where-group')
      const names = scene.things.filter((t) => t.kind === k).map((t) => t.label + ' (' + t.by + ')')
      group.append(make('strong', '', name + ': '), names.join(', ') + '.')
      return group
    }),
  )
  const slider = Object.assign(make('input', 'where-slider'), { type: 'range', id, min: 0, max: (scene.back.stops.length - 1) * 10, step: 1, value: 0 })
  const ends = make('div', 'where-ends')
  ends.append(make('span', '', scene.back.stops[0].name), make('span', '', scene.back.stops.at(-1).name))
  const [whenBox, when] = steady('where-when', scene.back.stops.map(stopWords))
  back.append(slideLabel, slider, ends, whenBox)
  box.append(title, how, lines, sayBox, canvas, back, all)

  let step = 0
  const now = { ...STEPS[0], back: 0 }
  const goal = { ...STEPS[0], back: 0 }
  let ctx = null
  try {
    // The scene sleeps off screen and follows its size: without these observers it stays text.
    if (typeof IntersectionObserver === 'function' && typeof ResizeObserver === 'function')
      ctx = canvas.getContext('2d')
  } catch {}
  // The words for a stop change only when the stop does, so a screen reader hears each stop once.
  let told = -1
  // `quiet`: while the slider runs back on its own, only its value changes; the words say "Now" once, at the start.
  const tellWhen = (quiet = false) => {
    const k = Math.floor(Number(slider.value) / 10 + 0.2)
    slider.setAttribute('aria-valuetext', scene.back.stops[k].name)
    if (quiet || k === told) return
    told = k
    when.replaceChildren(...stopWords(scene.back.stops[k]))
  }
  const tellNow = () => {
    if (told === 0) return
    told = 0
    when.replaceChildren(...stopWords(scene.back.stops[0]))
  }
  let returning = false // a line was tapped: the slider runs back to now on its own
  function show(i) {
    step = i
    for (const k of Object.keys(STEPS[i])) goal[k] = STEPS[i][k]
    lineButtons.forEach((b, k) => b.setAttribute('aria-pressed', String(k === i)))
    if (say.dataset.step !== String(i)) say.replaceChildren(...rich(scene.steps[i].say))
    say.dataset.step = i
  }
  // A tap on a line shows that line, back at now; at the third line the run back is the point.
  let stillFresh = false // under reduced motion, each tap of a line shows the next names
  function go(i) {
    stillFresh = true
    show(i)
    goal.back = 0
    returning = now.back > 0.005
    // Off screen, under reduced motion or without a canvas, there is no run to watch: go straight to now.
    if (!ctx || reducedMotion() || !visible) {
      Object.assign(now, goal)
      slider.value = 0
      returning = false
    }
    tellNow()
    tellWhen(true)
    wake()
  }
  // The slider belongs to the second line: going back shows it.
  slider.addEventListener('input', () => {
    returning = false
    if (step !== 1) show(1)
    goal.back = Number(slider.value) / 10
    if (!ctx || reducedMotion()) Object.assign(now, goal)
    tellWhen()
    wake()
  })
  // The arrow keys move one stop at a time.
  slider.addEventListener('keydown', (e) => {
    const by = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key]
    if (!by) return
    e.preventDefault()
    const k = clamp(Math.round(Number(slider.value) / 10) + by, 0, scene.back.stops.length - 1)
    slider.value = k * 10
    slider.dispatchEvent(new Event('input'))
  })
  let visible = false
  if (!ctx) {
    canvas.hidden = true
    go(0)
    return box
  }
  canvas.setAttribute('aria-label', scene.label)

  const rnd = seeded(108)
  const things = scene.things.map((t) => ({ ...t, k: t.kind }))
  // A place for a point in the cloud: mostly inside the body, some just past its edge.
  const cloud = () => {
    for (;;) {
      const x = (rnd() - 0.5) * 9,
        y = (rnd() - 0.5) * 8.6
      const d = outside(x, y)
      if (d < 0 || (d < 0.7 && rnd() < 0.18 * (1 - d / 0.7))) return [x, y]
    }
  }
  const edge = (a) => [Math.cos(a) * FAR, Math.sin(a) * FAR * 0.9]
  // A point's way: in from past the edge to its place in the cloud, a while there, then out on another side.
  const begin = (p, via) => {
    const a = via ? Math.atan2(via[1], via[0]) + (rnd() - 0.5) * 0.3 : rnd() * Math.PI * 2
    p.from = edge(a)
    p.at = cloud()
    p.to = edge(rnd() * Math.PI * 2)
    p.mid = via || [(p.from[0] + p.at[0]) / 2 + (rnd() - 0.5) * 3, (p.from[1] + p.at[1]) / 2 + (rnd() - 0.5) * 3]
  }
  const points = Array.from({ length: POINTS }, () => {
    const p = { k: Math.floor(rnd() * KINDS), t: rnd(), speed: 0.05 + rnd() * 0.035 }
    begin(p)
    return p
  })
  // The places of the Local Group's small galaxies and of the cosmic web's threads, made once.
  const sky = {
    group: Array.from({ length: 22 }, () => [(rnd() - 0.5) * 1.8, (rnd() - 0.5) * 1.4, 0.2 + rnd() * 0.6]),
    web: (() => {
      const knots = Array.from({ length: 26 }, () => {
        const a = rnd() * Math.PI * 2,
          r = Math.sqrt(rnd())
        return [Math.cos(a) * r, Math.sin(a) * r]
      })
      const out = []
      for (const k of knots) {
        const near = knots.filter((o) => o !== k).sort((a, b) => Math.hypot(a[0] - k[0], a[1] - k[1]) - Math.hypot(b[0] - k[0], b[1] - k[1]))
        for (const o of near.slice(0, 2))
          for (let i = 0; i < 18; i++) {
            const t = rnd()
            out.push([k[0] + (o[0] - k[0]) * t + (rnd() - 0.5) * 0.05, k[1] + (o[1] - k[1]) * t + (rnd() - 0.5) * 0.05, rnd()])
          }
        for (let i = 0; i < 10; i++) out.push([k[0] + (rnd() - 0.5) * 0.08, k[1] + (rnd() - 0.5) * 0.08, rnd()])
      }
      return out.filter(([x, y]) => Math.hypot(x, y) < 1)
    })(),
  }

  let w = 0,
    h = 0,
    dpr = 1,
    colors = null,
    outline = null,
    globe = null,
    galaxy = null,
    running = false,
    last = 0
  // A theme colour as three numbers, so that a gradient can fade it out.
  const rgb = (color) => {
    if (!ctx) return '217,149,43'
    ctx.fillStyle = '#000'
    ctx.fillStyle = color
    const m = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(ctx.fillStyle)
    return m ? m.slice(1).map((x) => parseInt(x, 16)).join(',') : '217,149,43'
  }
  const readColors = () => {
    const css = getComputedStyle(box)
    const v = (name, or) => css.getPropertyValue(name).trim() || or
    colors = {
      by: Array.from({ length: KINDS }, (_, k) => v('--where-' + k, '#8a5c26')),
      ink: v('--ink', '#222'),
      muted: v('--muted', '#666'),
      gold: v('--gold', '#8a5c26'),
      paper: v('--paper', '#fff'),
      card: getComputedStyle(canvas).backgroundColor || '#fff', // the picture's own ground, resolved
      earth: v('--where-earth', '#3d84a0'),
      deep: v('--where-deep', '#173b4a'),
      land: v('--where-land', '#cfc795'),
      glow: v('--where-glow', '#d9952b'),
      font: css.fontFamily,
      sans: v('--sans', 'system-ui, sans-serif'),
    }
    colors.glowRgb = rgb(colors.glow)
    colors.earthRgb = rgb(colors.earth)
    colors.deepRgb = rgb(colors.deep)
    outline = globe = galaxy = null
  }
  const size = () => {
    dpr = Math.min(globalThis.devicePixelRatio || 1, 2)
    w = canvas.clientWidth * dpr
    h = canvas.clientHeight * dpr
    canvas.width = Math.round(w)
    canvas.height = Math.round(h)
    outline = globe = galaxy = null
    draw()
  }
  // One figure unit on screen, at now (the figure fills about 70% of the height).
  const unit = () => Math.min(w / 10.5, (h * 0.68) / 8) // the circle's top stays inside
  // The figure's outline, drawn once for each size and theme on a canvas of its own.
  const drawOutline = () => {
    const u = unit(),
      c = document.createElement('canvas')
    c.width = Math.round(w)
    c.height = Math.round(h)
    const o = c.getContext('2d')
    if (!o) return null
    const at = (x, y) => [w / 2 + x * u, h / 2 + y * u]
    const line = 1.4 * dpr
    o.lineJoin = o.lineCap = 'round'
    o.strokeStyle = colors.ink
    const path = (pts) => {
      o.moveTo(...at(...pts[0]))
      for (const p of pts.slice(1)) o.lineTo(...at(...p))
    }
    // The body: one closed line.
    o.lineWidth = line
    o.beginPath()
    path(OUTLINE)
    o.closePath()
    o.stroke()
    // The jaw and the collarbones, thinner and fainter.
    o.lineWidth = dpr
    o.globalAlpha = 0.55
    o.beginPath()
    for (const hint of HINTS) for (const side of [1, -1]) path(curve(hint.map(([x, y]) => [x * side, y])))
    o.stroke()
    return c
  }
  // Where a point is on its way (t from 0 to 1), and which part of the way it is on.
  const place = (p) => {
    const t = p.t
    if (t < 0.4) {
      const u = ease(t / 0.4)
      const a = (1 - u) * (1 - u),
        b = 2 * (1 - u) * u,
        c = u * u
      return { x: a * p.from[0] + b * p.mid[0] + c * p.at[0], y: a * p.from[1] + b * p.mid[1] + c * p.at[1], part: 'come', fade: Math.min(1, t * 10) }
    }
    if (t < 0.68) {
      const s = Math.sin((t + p.speed) * 40) * 0.03 // a small drift, so the cloud breathes
      return { x: p.at[0] + s, y: p.at[1] - s, part: 'held', fade: 1 }
    }
    const u = ease((t - 0.68) / 0.32)
    return { x: p.at[0] + (p.to[0] - p.at[0]) * u, y: p.at[1] + (p.to[1] - p.at[1]) * u, part: 'go', fade: Math.min(1, (1 - t) * 8) }
  }

  // The names: a few at a time, each fading in and out in a place of its own, clear of the others and of the
  // words' edges. A name stays where it was born and drifts a little toward the body: it never jumps.
  const NAME_LIFE = 5
  let shown = []
  let nextName = 0,
    nameClock = 0
  const order = things.map((_, i) => i)
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1))
    ;[order[i], order[j]] = [order[j], order[i]]
  }
  const nameBox = (n, u) => {
    ctx.font = '500 ' + Math.round(14 * dpr) + 'px ' + colors.font
    const width = (t) => ctx.measureText?.(t)?.width || 60 * dpr
    let wd = width(things[n.i].label)
    ctx.font = '600 ' + Math.round(12 * dpr) + 'px ' + colors.sans
    wd = Math.max(wd, width(things[n.i].by)) + 12 * dpr
    return { x: w / 2 + n.x * u, y: h / 2 + n.y * u, half: wd / 2, tall: 30 * dpr }
  }
  const addName = () => {
    const u = unit()
    const most = w / dpr < 360 ? 4 : 5
    if (shown.length >= most || !u) return
    const i = order[nextName++ % order.length]
    for (let tries = 0; tries < 16; tries++) {
      const a = rnd() * Math.PI * 2,
        r = 3.2 + rnd() * 1.6
      const n = { i, x: Math.cos(a) * r * 1.05, y: Math.sin(a) * r * 0.92, age: 0 }
      if (outside(n.x, n.y + 0.3) < 0.6) continue // not on the arms or the body
      const b = nameBox(n, u)
      if (b.x - b.half < 4 * dpr || b.x + b.half > w - 4 * dpr || b.y - b.tall / 2 < 4 * dpr || b.y + b.tall > h - 4 * dpr) continue
      const hits = shown.some((o) => {
        const c = nameBox(o, u)
        return Math.abs(c.x - b.x) < c.half + b.half + 6 * dpr && Math.abs(c.y - b.y) < (c.tall + b.tall) / 2 + 4 * dpr
      })
      if (hits) continue
      shown.push(n)
      // A few points of this kind come in through the name, on their way to the body.
      let sent = 0
      for (const p of points)
        if (p.t < 0.06 && sent < 14) {
          p.k = things[i].k
          begin(p, [n.x * 1.15, n.y * 1.15])
          sent++
        }
      return
    }
  }
  // For reduced motion: a still set of names.
  const stillNames = () => {
    shown = []
    for (let k = 0; k < 6; k++) addName()
    for (const n of shown) n.age = NAME_LIFE / 2
  }

  // What goes out at "Here.": traces from the hands and feet, arcs from the mouth, small lights from the chest.
  let acts = []
  let actClock = 0
  const addActs = () => {
    const [hx, hy] = HANDS[Math.floor(rnd() * HANDS.length)]
    const a = Math.atan2(hy + 0.8, hx) + (rnd() - 0.5) * 0.9
    acts.push({ kind: 0, x: hx, y: hy, vx: Math.cos(a) * 1.4, vy: Math.sin(a) * 1.4, age: 0 })
    if (rnd() < 0.3) acts.push({ kind: 1, x: MOUTH[0], y: MOUTH[1], age: 0 })
    const b = -Math.PI / 2 + (rnd() - 0.5) * 2.4
    acts.push({ kind: 2, x: MIND[0], y: MIND[1], vx: Math.cos(b) * 0.9, vy: Math.sin(b) * 0.9, age: 0, wob: rnd() * 6 })
  }
  const stillActs = () => {
    acts = []
    for (let k = 0; k < 14; k++) {
      addActs()
      for (const a of acts) a.age += 0.45
    }
  }

  // The Earth as a globe, painted once for each size and theme on a canvas of its own: the sea, the land from
  // globe.js (seen from far away, so the far half is hidden), a shadow toward one side, and a thin rim of air.
  const drawGlobe = () => {
    const r = Math.round(R() * 2.5), // as big as it is drawn before it fades, so the coasts stay sharp
      half = Math.ceil(r * 1.14),
      c = document.createElement('canvas')
    c.width = c.height = half * 2
    c.r = r
    const o = c.getContext('2d')
    if (!o) return null
    o.translate(half, half)
    // The air: a soft light just past the edge.
    let g = o.createRadialGradient(0, 0, r * 0.97, 0, 0, r * 1.13)
    g.addColorStop(0, 'rgba(' + colors.earthRgb + ',0.5)')
    g.addColorStop(1, 'rgba(' + colors.earthRgb + ',0)')
    o.fillStyle = g
    o.beginPath()
    o.arc(0, 0, r * 1.13, 0, TAU)
    o.fill()
    // The sea.
    o.fillStyle = colors.earth
    o.beginPath()
    o.arc(0, 0, r, 0, TAU)
    o.fill()
    o.save()
    o.clip()
    // The land. A point on the far half is moved to the edge, and the line then runs along the edge.
    const rad = Math.PI / 1800,
      l0 = GLOBE.lon * 10 * rad,
      sin0 = Math.sin(GLOBE.lat * 10 * rad),
      cos0 = Math.cos(GLOBE.lat * 10 * rad)
    const edge = (x, y) => {
      const d = Math.hypot(x, y) || 1
      return [x / d, y / d, true]
    }
    o.fillStyle = colors.land
    o.beginPath()
    for (const coast of LAND) {
      const pts = []
      let any = false
      for (let i = 0; i < coast.length; i += 2) {
        const l = coast[i] * rad - l0,
          f = coast[i + 1] * rad,
          cf = Math.cos(f),
          sf = Math.sin(f)
        const p = [cf * Math.sin(l), -(cos0 * sf - sin0 * cf * Math.cos(l)), sin0 * sf + cos0 * cf * Math.cos(l)]
        if (p[2] > 0) any = true
        pts.push(p)
      }
      if (!any) continue
      const path = []
      for (let i = 0; i < pts.length; i++) {
        const p = pts[i],
          q = pts[(i + 1) % pts.length]
        if (p[2] > 0 !== q[2] > 0) {
          const t = p[2] / (p[2] - q[2])
          path.push(edge(p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t))
        }
        path.push(q[2] > 0 ? [q[0], q[1], false] : edge(q[0], q[1]))
      }
      const first = path[path.length - 1]
      o.moveTo(first[0] * r, first[1] * r)
      let was = first
      for (const v of path) {
        if (v[2] && was[2]) {
          const from = Math.atan2(was[1], was[0])
          let turn = Math.atan2(v[1], v[0]) - from
          if (turn > Math.PI) turn -= TAU
          if (turn < -Math.PI) turn += TAU
          o.arc(0, 0, r, from, from + turn, turn < 0)
        } else o.lineTo(v[0] * r, v[1] * r)
        was = v
      }
      o.closePath()
    }
    o.fill()
    // Clouds: soft puffs in streaks, thicker where the Earth's weather gathers (near the equator and in the storm
    // belts of the middle latitudes), each flattened toward the edge as the sphere turns away. The same every time.
    const rnd = seeded(23)
    for (let k = 0; k < 150; k++) {
      const band = rnd()
      const lat0 = band < 0.3 ? (rnd() - 0.5) * 22 : (rnd() < 0.5 ? -1 : 1) * (38 + rnd() * 26),
        lon0 = rnd() * 360 - 180,
        len = 6 + Math.floor(rnd() * 12),
        drift = (rnd() - 0.5) * 1.6
      for (let j = 0; j < len; j++) {
        const lat = lat0 + j * drift + (rnd() - 0.5) * 2,
          lon = lon0 + j * (1.4 + rnd() * 1.2)
        if (Math.hypot(lat - GLOBE.lat, (lon - GLOBE.lon) * Math.cos(lat * Math.PI / 180)) < 7) continue // here stays clear
        const l = lon * 10 * rad - l0,
          f = lat * 10 * rad,
          cf = Math.cos(f),
          sf = Math.sin(f)
        const x = cf * Math.sin(l),
          y = -(cos0 * sf - sin0 * cf * Math.cos(l)),
          z = sin0 * sf + cos0 * cf * Math.cos(l)
        if (z <= 0.05) continue
        const size = r * (0.03 + rnd() * 0.05)
        const puff = o.createRadialGradient(x * r, y * r, 0, x * r, y * r, size)
        const alpha = 0.12 + rnd() * 0.22
        puff.addColorStop(0, 'rgba(255,255,255,' + alpha + ')')
        puff.addColorStop(0.5, 'rgba(255,255,255,' + alpha * 0.6 + ')')
        puff.addColorStop(1, 'rgba(255,255,255,0)')
        o.fillStyle = puff
        o.beginPath()
        o.ellipse(x * r, y * r, size * Math.max(z, 0.2), size, Math.atan2(y, x), 0, TAU)
        o.fill()
      }
    }
    // Light from the upper left: a bright side, and a shadow that deepens toward the lower right.
    g = o.createRadialGradient(-r * 0.42, -r * 0.45, r * 0.05, -r * 0.2, -r * 0.2, r * 1.3)
    g.addColorStop(0, 'rgba(255,255,255,0.2)')
    g.addColorStop(0.35, 'rgba(255,255,255,0)')
    g.addColorStop(0.62, 'rgba(' + colors.deepRgb + ',0.2)')
    g.addColorStop(1, 'rgba(' + colors.deepRgb + ',0.9)')
    o.fillStyle = g
    o.fillRect(-r, -r, r * 2, r * 2)
    o.restore()
    return c
  }
  // The Milky Way seen from above, painted once for each size and theme on a canvas of its own: a barred spiral
  // about 87,000 light-years across (the disc's radius is 1 here). A glowing bulge and bar; four arms, each a
  // logarithmic spiral with a pitch of about 12°; a faint disc between them; and the small Orion Arm, where the Sun
  // is, about 27,000 light-years out (0.62), between the Sagittarius arm inside it and the Perseus arm outside it.
  const MW = (() => {
    const k = Math.tan((12 * Math.PI) / 180),
      start = 0.2
    const sun = { r: 0.62, a: Math.PI / 2 } // below the centre, as in most maps
    // The arm just inside the Sun passes at 0.62 / 1.17, the one just outside at 0.62 * 1.17 (each arm is
    // exp(k π / 2) wider than the last at the same angle).
    const inner = sun.a - Math.log(sun.r / Math.exp((k * Math.PI) / 4) / start) / k
    const arms = [0, 1, 2, 3].map((i) => inner - (i * Math.PI) / 2)
    return { k, start, sun, arms, x: Math.cos(sun.a) * sun.r, y: Math.sin(sun.a) * sun.r }
  })()
  const drawGalaxy = () => {
    const r = Math.round(R() * 2.4),
      half = Math.ceil(r * 1.1),
      c = document.createElement('canvas')
    c.width = c.height = half * 2
    c.r = r
    const o = c.getContext('2d')
    if (!o) return null
    o.translate(half, half)
    // Mirrored, so that seen from the north the galaxy turns clockwise and its arms trail, as in the usual maps.
    // The Sun is on the line x = 0, so the mirror leaves it in place.
    o.scale(-1, 1)
    const rnd = seeded(7)
    const puff = (x, y, size, rgb, alpha) => {
      const g = o.createRadialGradient(x, y, 0, x, y, size)
      g.addColorStop(0, 'rgba(' + rgb + ',' + alpha + ')')
      g.addColorStop(1, 'rgba(' + rgb + ',0)')
      o.fillStyle = g
      o.fillRect(x - size, y - size, size * 2, size * 2)
    }
    const glow = colors.glowRgb,
      star = rgb(colors.ink)
    // On a light card, dark stars read as grit, so they are fainter there.
    const light = rgb(colors.card).split(',').reduce((t, v) => t + +v, 0) > 382
    const faint = light ? 0.45 : 1
    // The faint disc.
    puff(0, 0, r * 1.05, glow, 0.16)
    // The arms: soft light along each, and stars scattered round it, more of them near the arm's line.
    const along = (arm, t) => {
      const rr = MW.start * Math.exp(MW.k * t)
      return [Math.cos(arm + t) * rr, Math.sin(arm + t) * rr, rr]
    }
    MW.arms.forEach((arm, i) => {
      const major = i % 2 === 1 // two arms are wider and brighter, as old stars show them
      // The two major arms run from the bar's ends to the disc's edge; the two minor ones are shorter and fainter.
      const outer = major ? 1.02 : 0.85,
        from = major ? 0 : Math.log(0.3 / MW.start) / MW.k,
        end = Math.log(outer / MW.start) / MW.k
      for (let t = from; t < end; t += 0.035) {
        const [x, y, rr] = along(arm, t)
        const fade = clamp((outer - rr) / 0.25) * clamp((rr - 0.17) / 0.12) * (major ? 1 : 0.7)
        puff(x * r, y * r, r * (0.05 + rr * 0.05), glow, (major ? 0.09 : 0.06) * fade)
        for (let n = 0; n < (major ? 3 : 2); n++) {
          const spread = (rnd() - 0.5) * (rnd() - 0.5) * 0.22 * (0.5 + rr)
          const px = x + Math.cos(arm + t) * spread,
            py = y + Math.sin(arm + t) * spread
          o.globalAlpha = faint * ((0.25 + rnd() * 0.6) * fade)
          o.fillStyle = rnd() < 0.12 ? 'rgb(' + glow + ')' : 'rgb(' + star + ')'
          const s = (rnd() < 0.08 ? 5 : 2.4) * dpr * (light ? 0.75 : 1) // the painting is shown at about 0.4 of its size, so a star is 1 px there
          o.fillRect(px * r - s / 2, py * r - s / 2, s, s)
        }
      }
    })
    // The small Orion Arm, through the Sun.
    for (let t = -0.55; t < 0.45; t += 0.03) {
      const a = MW.sun.a + t,
        rr = MW.sun.r * Math.exp(MW.k * t)
      const x = Math.cos(a) * rr,
        y = Math.sin(a) * rr
      puff(x * r, y * r, r * 0.045, glow, 0.08 * clamp(1 - Math.abs(t + 0.05) / 0.5))
      for (let n = 0; n < 3; n++) {
        const spread = (rnd() - 0.5) * 0.06
        o.globalAlpha = faint * (0.2 + rnd() * 0.5)
        o.fillStyle = 'rgb(' + star + ')'
        o.fillRect((x + Math.cos(a) * spread) * r - dpr, (y + Math.sin(a) * spread) * r - dpr, 2.4 * dpr, 2.4 * dpr)
      }
    }
    // Stars of the disc, between the arms.
    for (let n = 0; n < 450; n++) {
      const a = rnd() * TAU,
        rr = Math.sqrt(rnd()) * 1.0
      o.globalAlpha = faint * (0.12 + rnd() * 0.3)
      o.fillStyle = 'rgb(' + star + ')'
      o.fillRect(Math.cos(a) * rr * r, Math.sin(a) * rr * r, 2 * dpr, 2 * dpr)
    }
    o.globalAlpha = 1
    // The bar and the bulge: old stars, warm and dense at the centre.
    o.save()
    o.rotate(MW.arms[1])
    o.scale(1, 0.32)
    puff(0, 0, r * 0.26, glow, 0.7)
    o.restore()
    puff(0, 0, r * 0.15, glow, 0.6)
    puff(0, 0, r * 0.05, '255,246,222', 0.85)
    return c
  }
  // Further back. Each stop is drawn about six times wider than the one before, with here at the centre.
  const R = () => Math.min(w, h) * 0.36
  const drawBack = (z) => {
    const cx = w / 2,
      cy = h / 2
    const radius = (k) => R() * Math.exp((k - z) * STRETCH)
    const seen = (k) => {
      const r = radius(k)
      return clamp((r - 2 * dpr) / (14 * dpr)) * clamp(1 - (r / R() - 1.5) / 2.2)
    }
    // A small dot is a square (fast, and it looks the same); a larger one is round.
    const dot = (x, y, s, color, alpha) => {
      ctx.globalAlpha = alpha
      ctx.fillStyle = color
      if (s > 2.2 * dpr) {
        ctx.beginPath()
        ctx.arc(x, y, s / 2, 0, TAU)
        ctx.fill()
      } else ctx.fillRect(x - s / 2, y - s / 2, s, s)
    }
    // 1. The Earth: a globe, painted once. It fades as the Solar System comes, where the Earth is a dot.
    let a = seen(1) * clamp((1.65 - z) / 0.35)
    if (a > 0.01) {
      if (globe === null) globe = drawGlobe() || false // false: no canvas for it, so do not try again each frame
      if (globe) {
        const side = (globe.width * radius(1)) / globe.r
        ctx.globalAlpha = a
        ctx.drawImage(globe, cx - side / 2, cy - side / 2, side, side)
      }
    }
    // 2. The Solar System: the Earth is here, so the Sun is to one side, at the Earth's distance. The orbits are in
    // proportion to the real ones, squeezed by a square root (drawn distance = SUN_AT × √AU): without the squeeze
    // the four inner planets would sit inside the Sun's dot. The sizes of the Sun and the planets are not to scale.
    a = seen(2) * clamp((z - 1.35) / 0.35) * clamp((2.65 - z) / 0.3) // gone before the Milky Way, where it would be a smudge at the centre
    if (a > 0.01) {
      const r = radius(2),
        one = r * SUN_AT,
        sx = cx - one,
        grow = clamp(r / R(), 0.25, 1.5)
      ctx.globalAlpha = a * 0.42
      ctx.strokeStyle = colors.muted
      ctx.lineWidth = dpr
      for (const au of [1, ...PLANETS.map((p) => p[0])]) {
        ctx.beginPath()
        ctx.arc(sx, cy, one * Math.sqrt(au), 0, TAU)
        ctx.stroke()
      }
      for (const [au, at, size, color, ring] of PLANETS) {
        const d = one * Math.sqrt(au),
          x = sx + Math.cos(at) * d,
          y = cy + Math.sin(at) * d,
          s = Math.max(1.2, size * grow) * dpr
        ctx.globalAlpha = a
        ctx.fillStyle = colors.card // a little room round the planet, so the orbit's line does not run through it
        ctx.beginPath()
        ctx.arc(x, y, s + 1.5 * dpr, 0, TAU)
        ctx.fill()
        ctx.fillStyle = typeof color === 'number' ? colors.by[color] : colors[color]
        ctx.beginPath()
        ctx.arc(x, y, s, 0, TAU)
        ctx.fill()
        if (ring) {
          ctx.strokeStyle = ctx.fillStyle
          ctx.lineWidth = 0.9 * dpr
          ctx.beginPath()
          ctx.ellipse(x, y, s * 1.9, s * 0.6, -0.35, 0, TAU)
          ctx.stroke()
        }
      }
      // The Earth, under the ring that marks here.
      dot(cx, cy, 5 * dpr * clamp((z - 1.5) * 2), colors.earth, a * clamp((z - 1.5) * 2))
      // The Sun: a ball of light with a soft glow round it.
      const sun = Math.max(2.5 * dpr, r * 0.062)
      let g = ctx.createRadialGradient(sx, cy, sun * 0.8, sx, cy, sun * 3.4)
      g.addColorStop(0, 'rgba(' + colors.glowRgb + ',0.5)')
      g.addColorStop(0.35, 'rgba(' + colors.glowRgb + ',0.16)')
      g.addColorStop(1, 'rgba(' + colors.glowRgb + ',0)')
      ctx.globalAlpha = a
      ctx.fillStyle = g
      ctx.beginPath()
      ctx.arc(sx, cy, sun * 3.4, 0, TAU)
      ctx.fill()
      g = ctx.createRadialGradient(sx - sun * 0.3, cy - sun * 0.32, sun * 0.05, sx, cy, sun)
      g.addColorStop(0, '#fffbea')
      g.addColorStop(0.45, '#ffdc8c')
      g.addColorStop(1, '#eb9a2c')
      ctx.fillStyle = g
      ctx.beginPath()
      ctx.arc(sx, cy, sun, 0, TAU)
      ctx.fill()
    }
    // 3. The Milky Way: here is in the Orion Arm, about 27,000 light-years from the centre. It comes only once the
    // Solar System goes, so its arms never look as near as the planets.
    a = seen(3) * clamp((z - 2.6) / 0.3)
    if (a > 0.01) {
      if (galaxy === null) galaxy = drawGalaxy() || false
      if (galaxy) {
        // The Sun's place in the galaxy sits on here, at the centre of the picture.
        const r = radius(3),
          side = (galaxy.width * r) / galaxy.r
        ctx.globalAlpha = a
        ctx.drawImage(galaxy, cx - MW.x * r - side / 2, cy - MW.y * r - side / 2, side, side)
      }
    }
    // 4. The Local Group: the Milky Way here, Andromeda and the small ones around.
    a = seen(4)
    if (a > 0.01) {
      const r = radius(4)
      // The Milky Way is the one drawn at 3. Andromeda (larger) and Triangulum use the same picture, tilted, as
      // we see them from here.
      if (galaxy === null) galaxy = drawGalaxy() || false
      const other = (x, y, s, turn, tilt) => {
        if (!galaxy) return
        const side = (galaxy.width * s) / galaxy.r
        ctx.save()
        ctx.globalAlpha = a
        ctx.translate(x, y)
        ctx.rotate(turn)
        ctx.scale(1, tilt)
        ctx.drawImage(galaxy, -side / 2, -side / 2, side, side)
        ctx.restore()
      }
      other(cx + r * 0.62, cy - r * 0.3, r * 0.24, 0.65, 0.3)
      other(cx + r * 0.45, cy + r * 0.45, r * 0.09, -0.5, 0.7)
      for (const [x, y, s] of sky.group) dot(cx + x * r * 0.7, cy + y * r * 0.7, dpr * (1 + s * 2), colors.muted, a * 0.6)
    }
    // 5. The observable universe: a sphere round here, threads and knots of galaxies; its edge is the oldest light.
    // 6. The beginning: the whole web draws in to one bright point at the centre. All that can be seen now was once
    // in a tiny region. The point is that region, not the whole universe: the stop's words say so.
    const toward = clamp(z - 5) // 0 at the universe, 1 at the beginning
    a = z > 5 ? 1 : seen(5)
    if (a > 0.01 && toward < 1) {
      const r = z > 5 ? R() * Math.pow(1 - toward, 1.6) : radius(5)
      const hot = 0.85 - toward * 1.1 // more of the dots turn to light as it all draws in
      ctx.globalAlpha = a * 0.3 * clamp(2 - toward * 2.4)
      ctx.strokeStyle = colors.gold
      ctx.lineWidth = dpr
      ctx.beginPath()
      ctx.arc(cx, cy, r, 0, TAU)
      ctx.stroke()
      const fade = clamp((1 - toward) * 6)
      for (const [x, y, b] of sky.web) dot(cx + x * r, cy + y * r, dpr * (1 + b * 0.8), b > hot ? colors.gold : colors.ink, a * (0.3 + 0.5 * b) * fade)
    }
    if (toward > 0) {
      const p = ease(toward),
        halo = R() * (0.3 + 0.95 * p),
        c = colors.glowRgb
      // Faint rays, long and short in turn.
      let g = ctx.createRadialGradient(cx, cy, 0, cx, cy, halo * 1.25)
      g.addColorStop(0, 'rgba(' + c + ',0.55)')
      g.addColorStop(0.3, 'rgba(' + c + ',0.2)')
      g.addColorStop(1, 'rgba(' + c + ',0)')
      ctx.globalAlpha = p * p * 0.6
      ctx.fillStyle = g
      ctx.beginPath()
      for (let i = 0; i < 16; i++) {
        const at = (i / 16) * TAU + 0.2,
          len = halo * (i % 2 ? 0.62 : i % 4 ? 0.95 : 1.25),
          wide = 1.7 * dpr
        ctx.moveTo(cx + Math.sin(at) * wide, cy - Math.cos(at) * wide)
        ctx.lineTo(cx + Math.cos(at) * len, cy + Math.sin(at) * len)
        ctx.lineTo(cx - Math.sin(at) * wide, cy + Math.cos(at) * wide)
      }
      ctx.fill()
      // The soft light round the point.
      g = ctx.createRadialGradient(cx, cy, 0, cx, cy, halo)
      g.addColorStop(0, 'rgba(' + c + ',0.75)')
      g.addColorStop(0.07, 'rgba(' + c + ',0.42)')
      g.addColorStop(0.3, 'rgba(' + c + ',0.13)')
      g.addColorStop(0.62, 'rgba(' + c + ',0.035)')
      g.addColorStop(1, 'rgba(' + c + ',0)')
      ctx.globalAlpha = p
      ctx.fillStyle = g
      ctx.beginPath()
      ctx.arc(cx, cy, halo, 0, TAU)
      ctx.fill()
      // The point: a hot, pale light, the same in both themes.
      const core = dpr * (1.5 + 4 * p)
      g = ctx.createRadialGradient(cx, cy, 0, cx, cy, core * 2.2)
      g.addColorStop(0, '#fffdf4')
      g.addColorStop(0.4, '#fff1cf')
      g.addColorStop(0.62, 'rgba(' + c + ',0.9)')
      g.addColorStop(1, 'rgba(' + c + ',0)')
      ctx.fillStyle = g
      ctx.beginPath()
      ctx.arc(cx, cy, core * 2.2, 0, TAU)
      ctx.fill()
    }
    // The stop's name, in the picture's corner, so a far view is never a picture without a name.
    if (z > 0.3) {
      ctx.globalAlpha = clamp((z - 0.3) * 3)
      ctx.fillStyle = colors.ink
      ctx.font = '600 ' + Math.round(13 * dpr) + 'px ' + colors.sans
      ctx.textAlign = 'left'
      ctx.fillText(scene.back.stops[Math.round(z)].name, 12 * dpr, 22 * dpr)
    }
    // Here: a small ring at the centre, from the Earth onward.
    if (z > 0.35 && z < 5.5) {
      ctx.globalAlpha = clamp((z - 0.35) * 3) * clamp((5.5 - z) * 3)
      ctx.strokeStyle = colors.gold
      ctx.lineWidth = 1.5 * dpr
      ctx.beginPath()
      ctx.arc(cx, cy, 5 * dpr, 0, Math.PI * 2)
      ctx.stroke()
      ctx.font = '600 ' + Math.round(13 * dpr) + 'px ' + colors.sans
      ctx.textAlign = 'left'
      ctx.lineJoin = 'round'
      ctx.strokeStyle = colors.card
      ctx.lineWidth = 4 * dpr
      ctx.strokeText(scene.back.here, cx + 9 * dpr, cy - 7 * dpr)
      ctx.fillStyle = colors.ink
      ctx.fillText(scene.back.here, cx + 9 * dpr, cy - 7 * dpr)
    }
  }

  function draw() {
    if (!w || !h) return
    if (!colors) readColors()
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.globalAlpha = 1
    ctx.clearRect(0, 0, w, h)
    const z = now.back
    if (z > 0.02) drawBack(z)
    // The figure and its cloud shrink as the slider goes back, and are gone past the Earth.
    const shrink = Math.exp(-z * STRETCH)
    const near = clamp(1 - z * 1.2)
    if (near <= 0.01) return
    const u = unit() * shrink,
      cx = w / 2,
      cy = h / 2
    if (!outline) outline = drawOutline()
    // The circle and the square, faint, at the first line only.
    if (now.frame > 0.01) {
      ctx.globalAlpha = now.frame * near * 0.3
      ctx.strokeStyle = colors.ink
      ctx.lineWidth = dpr
      ctx.beginPath()
      ctx.arc(cx + NAVEL.x * u, cy + NAVEL.y * u, CIRCLE * u, 0, Math.PI * 2)
      ctx.stroke()
      ctx.strokeRect(cx - 4 * u, cy - 4 * u, 8 * u, 8 * u)
    }
    if (outline && now.figure > 0.01) {
      ctx.globalAlpha = now.figure * near
      ctx.drawImage(outline, cx - (w / 2) * shrink, cy - (h / 2) * shrink, w * shrink, h * shrink)
    }
    for (const p of points) {
      const q = place(p)
      const a = now[q.part] * q.fade * near
      if (a < 0.02) continue
      const s = dpr * (q.part === 'held' ? 2 : 1.6) * Math.max(shrink, 0.4)
      ctx.globalAlpha = a * 0.9
      ctx.fillStyle = colors.by[p.k]
      ctx.fillRect(cx + q.x * u - s / 2, cy + q.y * u - s / 2, s, s)
    }
    // At "Here.": body, speech and mind going out, each named where it starts.
    if (now.acts > 0.01) {
      ctx.globalAlpha = now.acts * near * 0.9
      ctx.font = '600 ' + Math.round(11.5 * dpr) + 'px ' + colors.sans
      ctx.lineJoin = 'round'
      ctx.strokeStyle = colors.card
      ctx.lineWidth = 4 * dpr
      scene.acts.forEach((word, k) => {
        const [x, y, align] = [
          [HANDS[1][0] - 0.2, HANDS[1][1] + 0.75, 'right'],
          [MOUTH[0] + 0.75, MOUTH[1] + 0.1, 'left'],
          [MIND[0] + 0.95, MIND[1] + 0.5, 'left'],
        ][k]
        ctx.textAlign = align
        ctx.strokeText(word, cx + x * u, cy + y * u)
        ctx.fillStyle = [colors.by[2], colors.by[1], colors.gold][k]
        ctx.fillText(word, cx + x * u, cy + y * u)
      })
    }
    if (now.acts > 0.01)
      for (const a of acts) {
        const life = clamp(1 - a.age / 3.2)
        if (a.kind === 1) {
          // Speech: two soft arcs, to either side of the mouth, that widen and fade.
          ctx.globalAlpha = now.acts * near * life * life * 0.6
          ctx.strokeStyle = colors.by[1]
          ctx.lineWidth = 1.2 * dpr
          const r = (0.3 + a.age * 1.1) * u
          for (const side of [0, Math.PI]) {
            ctx.beginPath()
            ctx.arc(cx + a.x * u, cy + a.y * u, r, side - 0.5, side + 0.5)
            ctx.stroke()
          }
        } else {
          const x = a.x + a.vx * a.age,
            y = a.y + a.vy * a.age + (a.kind === 2 ? Math.sin(a.age * 2 + a.wob) * 0.15 : 0)
          ctx.globalAlpha = now.acts * near * life
          ctx.fillStyle = a.kind === 0 ? colors.by[2] : colors.gold
          const s = dpr * (a.kind === 2 ? 3.2 : 2.4)
          if (a.kind === 2) {
            ctx.beginPath()
            ctx.arc(cx + x * u, cy + y * u, s, 0, Math.PI * 2)
            ctx.fill()
          } else {
            // A short trace behind it.
            ctx.strokeStyle = ctx.fillStyle
            ctx.lineWidth = s * 0.8
            ctx.beginPath()
            ctx.moveTo(cx + (x - a.vx * 0.25) * u, cy + (y - a.vy * 0.25) * u)
            ctx.lineTo(cx + x * u, cy + y * u)
            ctx.stroke()
          }
        }
      }
    // The names, with how each comes in.
    if (now.names > 0.01 && shrink > 0.5) {
      ctx.textAlign = 'center'
      ctx.lineJoin = 'round'
      for (const n of shown) {
        const t = n.age / NAME_LIFE
        const fade = Math.min(clamp(t / 0.16), clamp((1 - t) / 0.2))
        const drift = 1 - 0.06 * ease(t)
        const x = cx + n.x * drift * u,
          y = cy + n.y * drift * u
        const thing = things[n.i]
        ctx.globalAlpha = now.names * near * fade
        // A soft edge in the card's colour keeps a name readable over the points.
        ctx.font = '500 ' + Math.round(14 * dpr) + 'px ' + colors.font
        ctx.strokeStyle = colors.card
        ctx.lineWidth = 4 * dpr
        ctx.strokeText(thing.label, x, y)
        ctx.fillStyle = colors.ink
        ctx.fillText(thing.label, x, y)
        ctx.font = '600 ' + Math.round(12 * dpr) + 'px ' + colors.sans
        ctx.strokeText(thing.by, x, y + 15 * dpr)
        ctx.fillStyle = colors.by[thing.k]
        ctx.fillText(thing.by, x, y + 15 * dpr)
      }
    }
    ctx.globalAlpha = 1
  }
  // Each frame moves the points, the names and the traces, and eases every part toward the line chosen. The loop
  // sleeps off screen and when the tab is hidden. Under reduced motion nothing moves by itself: a tap draws again.
  function frame(t) {
    running = false
    if (!canvas.isConnected) return stop()
    if (!visible || document.hidden) return
    const dt = Math.min((t - (last || t)) / 1000, 0.1)
    last = t
    for (const k of Object.keys(now)) {
      // The third line runs back to now quickly; the slider follows the hand closely.
      const rate = k === 'back' ? (returning ? 2.4 : 7) : 2.2
      now[k] += (goal[k] - now[k]) * Math.min(1, dt * rate)
    }
    if (returning) {
      slider.value = Math.round(now.back * 10)
      tellWhen(true)
      if (now.back < 0.005) returning = false
    }
    for (const p of points) {
      p.t += dt * p.speed
      if (p.t >= 1) {
        p.t -= 1
        begin(p)
      }
    }
    for (const n of shown) n.age += dt
    shown = shown.filter((n) => n.age < NAME_LIFE)
    if (goal.names > 0.5 && (nameClock += dt) > 0.75) {
      nameClock = 0
      addName()
    }
    for (const a of acts) a.age += dt
    acts = acts.filter((a) => a.age < 3.2)
    if (goal.acts > 0.5 && (actClock += dt) > 0.32) {
      actClock = 0
      addActs()
    }
    draw()
    // Past the Earth, once every part has eased into place, nothing in the picture moves: the loop rests until a tap.
    const settled = Object.keys(now).every((k) => Math.abs(goal[k] - now[k]) < 0.002)
    if (settled && !returning && now.back > 0.85) return
    wake()
  }
  function wake() {
    if (!ctx) return
    if (reducedMotion()) {
      if (goal.names > 0.5 && (!shown.length || stillFresh)) stillNames()
      stillFresh = false
      if (goal.acts > 0.5 && !acts.length) stillActs()
      return draw()
    }
    if (running || !visible) return
    running = true
    requestAnimationFrame(frame)
  }
  const seen = new IntersectionObserver((entries) => {
    visible = entries.some((x) => x.isIntersecting)
    last = 0
    wake()
  })
  const resized = new ResizeObserver(size)
  const scheme = globalThis.matchMedia?.('(prefers-color-scheme: dark)')
  const recolor = () => {
    colors = null
    draw()
  }
  scheme?.addEventListener?.('change', recolor)
  const onShow = () => {
    last = 0
    wake()
  }
  document.addEventListener('visibilitychange', onShow)
  function stop() {
    live.delete(stop)
    seen.disconnect()
    resized.disconnect()
    scheme?.removeEventListener?.('change', recolor)
    document.removeEventListener('visibilitychange', onShow)
  }
  seen.observe(canvas)
  resized.observe(canvas)
  live.add(stop)
  go(0)
  return box
}

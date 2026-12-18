// "Where do I end?": a small 3D scene on the Four lines page (data/four-lines.json, a reading's `scene`). Points
// stream in from every side, gather for a while into one soft shape, and stream on out. No point stays, and no point
// is a first one: the streams come in from past the edge. The four lines are the controls. A name below the scene
// (parents, water, stars...) follows that stream further back: it opens into its own streams.
// Plain canvas with a hand-written projection: no library, so the CSP, the offline copy and a phone all stay happy.
// No canvas (jsdom, a very old browser): the lines, the names and their words still work as text.
import { reducedMotion } from './js/core/trail.js'

const POINTS = 640
const VIEW = 9 // the camera's distance from the centre, in world units
const EDGE = 3.4 // where the streams come in and go out
const live = new Set() // each scene's stop(), until its page goes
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
// Evenly spread directions on a sphere (a Fibonacci spiral).
function spread(k, n) {
  const y = 1 - ((k + 0.5) / n) * 2
  const r = Math.sqrt(1 - y * y)
  const a = k * Math.PI * (3 - Math.sqrt(5))
  return [Math.cos(a) * r, y, Math.sin(a) * r]
}
const unit = (v) => {
  const l = Math.hypot(...v) || 1
  return v.map((x) => x / l)
}
const ease = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t))

// How bright each part of a point's way is, at each of the four lines: coming in, gathered, going out.
const STEPS = [
  { come: 0.07, held: 0.95, go: 0.07, names: 0 },
  { come: 0.9, held: 0.3, go: 0.55, names: 1 },
  { come: 0.5, held: 0.95, go: 0.5, names: 0.6 },
  { come: 0.3, held: 0.95, go: 0.9, names: 0.6 },
]

export function whereScene(scene) {
  const make = (tag, cls, words) => {
    const node = document.createElement(tag)
    if (cls) node.className = cls
    if (words != null) node.textContent = words
    return node
  }
  const box = make('figure', 'where-scene')
  const canvas = make('canvas', 'where-canvas')
  canvas.setAttribute('role', 'img')
  const say = make('p', 'where-say')
  say.setAttribute('aria-live', 'polite')
  const lines = make('div', 'where-lines')
  const lineButtons = scene.steps.map((s, i) => {
    const b = make('button', 'where-line', s.line)
    b.type = 'button'
    b.addEventListener('click', () => go(i))
    return b
  })
  lines.append(...lineButtons)
  const names = make('div', 'where-names')
  const nameButtons = scene.origins.map((o, k) => {
    const b = make('button', 'where-name', o.label)
    b.type = 'button'
    b.addEventListener('click', () => follow(focus === k ? -1 : k))
    return b
  })
  names.append(...nameButtons)
  box.append(canvas, lines, say, names)

  let step = 0
  let focus = -1 // the origin followed further back, or -1
  const now = { ...STEPS[0] }
  const goal = { ...STEPS[0] }
  let ctx = null
  try {
    // The scene sleeps off screen and follows its size: without these observers it stays text.
    if (typeof IntersectionObserver === 'function' && typeof ResizeObserver === 'function')
      ctx = canvas.getContext('2d')
  } catch {}
  const words = () => {
    const s = scene.steps[step]
    say.textContent = focus < 0 ? s.say : scene.origins[focus].say
  }
  function go(i) {
    step = i
    const was = focus
    focus = -1
    reroute(was)
    Object.assign(goal, STEPS[i])
    if (!ctx || reducedMotion()) Object.assign(now, goal)
    lineButtons.forEach((b, k) => b.setAttribute('aria-pressed', String(k === i)))
    nameButtons.forEach((b) => b.setAttribute('aria-pressed', 'false'))
    words()
    wake()
  }
  let reroute = () => {} // the points on their way in take the new streams at once
  function follow(k) {
    const was = focus
    focus = k
    reroute(was, k)
    // Following a stream back shows the streams.
    if (k >= 0 && step === 0) {
      step = 1
      Object.assign(goal, STEPS[1])
      if (!ctx || reducedMotion()) Object.assign(now, goal)
      lineButtons.forEach((b, i) => b.setAttribute('aria-pressed', String(i === 1)))
    }
    nameButtons.forEach((b, i) => b.setAttribute('aria-pressed', String(i === k)))
    words()
    wake()
  }
  if (!ctx) {
    canvas.hidden = true
    go(0)
    return box
  }
  // Only a drawn scene can be turned.
  canvas.setAttribute('aria-label', scene.label)
  if (scene.how) box.insertBefore(make('p', 'where-how', scene.how), canvas)

  const rnd = seeded(108)
  // Each origin comes in from its own side; its own sources (`from`) fan out around that side, further back.
  const origins = scene.origins.map((o, k) => {
    const d = spread(k, scene.origins.length)
    const side = unit([-d[2], 0.3, d[0]])
    const from = (o.from || []).map((label, j, all) => {
      const t = all.length > 1 ? j / (all.length - 1) - 0.5 : 0
      return { label, d: unit(d.map((x, i) => x + side[i] * t * 1.7)) }
    })
    return { ...o, d, from }
  })
  const inside = () => {
    const d = spread(Math.floor(rnd() * 1000), 1000)
    const r = 1.3 * Math.cbrt(rnd())
    return d.map((x) => x * r)
  }
  const jitter = (d, by) => unit(d.map((x) => x + (rnd() - 0.5) * by))
  // A point's way: in from the edge to a place in the shape, a while there, then out on another side.
  const begin = (p) => {
    const o = origins[p.o]
    const opened = focus === p.o && o.from.length > 0
    const src = opened ? o.from[Math.floor(rnd() * o.from.length)].d : o.d
    p.from = jitter(src, 0.35).map((x) => x * EDGE * (opened ? 1.08 : 1))
    p.at = inside()
    p.to = jitter(spread(Math.floor(rnd() * 1000), 1000), 0.2).map((x) => x * EDGE)
    p.bend = [0, 1, 2].map(() => (rnd() - 0.5) * 1.2)
  }
  const points = Array.from({ length: POINTS }, (_, i) => {
    const p = { o: i % origins.length, t: rnd(), speed: 0.045 + rnd() * 0.03 }
    begin(p)
    return p
  })
  reroute = (...changed) => {
    for (const p of points) if (p.t < 0.4 && changed.includes(p.o)) begin(p)
  }

  let yaw = 0.6,
    pitch = -0.25,
    w = 0,
    h = 0,
    dpr = 1,
    colors = null,
    running = false,
    visible = false,
    last = 0,
    drag = null
  const readColors = () => {
    const css = getComputedStyle(box)
    const v = (name, or) => css.getPropertyValue(name).trim() || or
    colors = {
      kinds: [v('--gold', '#8a5c26'), v('--green', '#2f5d50'), v('--ink', '#222'), v('--muted', '#666')],
      ink: v('--ink', '#222'),
      font: css.fontFamily,
    }
  }
  const size = () => {
    dpr = Math.min(globalThis.devicePixelRatio || 1, 2)
    w = canvas.clientWidth * dpr
    h = canvas.clientHeight * dpr
    canvas.width = Math.round(w)
    canvas.height = Math.round(h)
    draw()
  }
  const toScreen = ([x, y, z]) => {
    const cy = Math.cos(yaw),
      sy = Math.sin(yaw),
      cp = Math.cos(pitch),
      sp = Math.sin(pitch)
    const x1 = x * cy - z * sy,
      z1 = x * sy + z * cy
    const y1 = y * cp - z1 * sp,
      z2 = y * sp + z1 * cp
    const f = Math.min(w, h) * 0.5 * (VIEW / (EDGE * 1.35))
    const depth = VIEW + z2
    return { x: w / 2 + (x1 * f) / depth, y: h / 2 + (y1 * f) / depth, near: (VIEW - z2) / (2 * VIEW) }
  }
  // Where a point is on its way (t from 0 to 1), and which part of the way it is on.
  const place = (p) => {
    const t = p.t
    if (t < 0.4) {
      const u = ease(t / 0.4)
      const mid = p.from.map((x, i) => (x + p.at[i]) / 2 + p.bend[i])
      const a = (1 - u) * (1 - u),
        b = 2 * (1 - u) * u,
        c = u * u
      return { pos: p.from.map((x, i) => a * x + b * mid[i] + c * p.at[i]), part: 'come', fade: Math.min(1, t * 12) }
    }
    if (t < 0.65) return { pos: p.at, part: 'held', fade: 1 }
    const u = ease((t - 0.65) / 0.35)
    return { pos: p.at.map((x, i) => x + (p.to[i] - x) * u), part: 'go', fade: Math.min(1, (1 - t) * 10) }
  }
  function draw() {
    if (!w || !h) return
    if (!colors) readColors()
    ctx.clearRect(0, 0, w, h)
    // A followed stream is drawn last, a little larger; the others step back.
    const dots = (followed) => {
      for (const p of points) {
        if ((p.o === focus) !== followed) continue
        const { pos, part, fade } = place(p)
        const s = toScreen(pos)
        const dim = focus >= 0 && !followed ? 0.12 : 1
        const a = now[part] * fade * dim * (0.45 + 0.55 * s.near)
        if (a < 0.01) continue
        const dot = dpr * (1.3 + 1.8 * s.near + (followed && focus >= 0 ? 1 : 0))
        ctx.globalAlpha = a
        ctx.fillStyle = colors.kinds[origins[p.o].kind % colors.kinds.length]
        ctx.fillRect(s.x - dot / 2, s.y - dot / 2, dot, dot)
      }
    }
    dots(false)
    dots(true)
    // The names, where each stream comes in; a followed one shows its own sources instead.
    if (now.names > 0.01) {
      ctx.fillStyle = colors.ink
      ctx.font = '500 ' + Math.round(12 * dpr) + 'px ' + colors.font
      ctx.textAlign = 'center'
      // Each name moves down until it is clear of the names already drawn.
      const taken = []
      const line = 15 * dpr
      const name = (text, d, r, alpha) => {
        const s = toScreen(d.map((x) => x * r))
        const half = ctx.measureText(text).width / 2 + 4 * dpr
        const x = Math.min(Math.max(s.x, half), w - half)
        let y = Math.min(Math.max(s.y, line), h - 6 * dpr)
        const hits = (b) => Math.abs(b.x - x) < b.half + half && Math.abs(b.y - y) < line
        for (let i = 0; i < 8 && taken.some(hits); i++) y = y + line > h - 6 * dpr ? y - 2 * line : y + line
        taken.push({ x, y, half })
        ctx.globalAlpha = alpha * (0.5 + 0.5 * s.near)
        ctx.fillText(text, x, y)
      }
      origins.forEach((o, k) => {
        if (k === focus && o.from.length) for (const f of o.from) name(f.label, f.d, EDGE * 1.08, now.names)
        else if (focus < 0) name(o.label, o.d, EDGE, now.names)
      })
    }
    ctx.globalAlpha = 1
  }
  // Each frame moves the points on their ways and the brightness toward the line chosen. The loop sleeps off
  // screen and when the tab is hidden. Under reduced motion nothing moves by itself: a tap or a drag draws again.
  function frame(t) {
    running = false
    if (!canvas.isConnected) return stop()
    if (!visible || document.hidden) return
    const dt = Math.min((t - (last || t)) / 1000, 0.1)
    last = t
    for (const k of Object.keys(now)) now[k] += (goal[k] - now[k]) * Math.min(1, dt * 2.2)
    if (!drag) yaw += dt * 0.1
    for (const p of points) {
      p.t += dt * p.speed
      if (p.t >= 1) {
        p.t -= 1
        begin(p)
      }
    }
    draw()
    wake()
  }
  function wake() {
    if (!ctx) return
    if (reducedMotion()) return draw()
    if (running || !visible) return
    running = true
    requestAnimationFrame(frame)
  }
  // Drag sideways to turn the scene; a vertical drag still scrolls the page (touch-action: pan-y).
  canvas.addEventListener('pointerdown', (e) => {
    if (!e.isPrimary || e.button > 0) return
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, yaw, pitch }
    canvas.setPointerCapture?.(e.pointerId)
  })
  canvas.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return
    yaw = drag.yaw + (e.clientX - drag.x) * 0.01
    pitch = Math.max(-1.1, Math.min(1.1, drag.pitch + (e.clientY - drag.y) * 0.006))
    draw()
  })
  for (const end of ['pointerup', 'pointercancel', 'pointerleave'])
    canvas.addEventListener(end, (e) => {
      if (drag && e.pointerId === drag.id) drag = null
    })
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

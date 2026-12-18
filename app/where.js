// "Where do I end?": a small 3D scene on the Four lines page (data/four-lines.json, a part's `scene`). Points make a
// soft cluster, me. Each point has an origin (parents, water, words, exploding stars...). The four lines are the
// controls: "On its own, it is not me" sends every point back to where it came from; the next line brings them home,
// with faint threads that stay; "Here" lets a few drift on outward, to all who come after.
// Plain canvas with a hand-written projection: no library, so the CSP, the offline copy and a phone all stay happy.
// No canvas (jsdom, a very old browser): the lines and their words still work as text.
import { reducedMotion } from './js/core/trail.js'

const POINTS = 900 // the cluster
const DRIFT = 90 // the points that drift on outward at "Here"
const VIEW = 9 // the camera's distance from the centre, in world units

// A small seeded random: the same scene on every visit.
function seeded(seed) {
  let s = seed >>> 0
  return () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296
}
// Evenly spread directions on a sphere (a Fibonacci spiral), for the origins.
function spread(k, n) {
  const y = 1 - ((k + 0.5) / n) * 2
  const r = Math.sqrt(1 - y * y)
  const a = k * Math.PI * (3 - Math.sqrt(5))
  return [Math.cos(a) * r, y, Math.sin(a) * r]
}
const ease = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t))
const mix = (a, b, t) => a + (b - a) * t

export function whereScene(scene) {
  const make = (tag, cls, words) => {
    const node = document.createElement(tag)
    if (cls) node.className = cls
    if (words != null) node.textContent = words
    return node
  }
  const box = make('figure', 'where')
  const canvas = make('canvas', 'where-canvas')
  canvas.setAttribute('role', 'img')
  const say = make('p', 'where-say')
  say.setAttribute('aria-live', 'polite')
  const lines = make('div', 'where-lines')
  const steps = scene.steps
  const buttons = steps.map((s, i) => {
    const b = make('button', 'where-line', s.line)
    b.type = 'button'
    b.addEventListener('click', () => go(i))
    return b
  })
  lines.append(...buttons)
  box.append(canvas, lines, say)
  if (scene.how) box.append(make('p', 'where-how', scene.how))

  let step = 0
  // Where the scene is, and where it is going: out (0 home, 1 at the origins), threads, labels, drift.
  const now = { out: 0, threads: 0, labels: 0, drift: 0 }
  const goal = { ...now }
  const GOALS = [
    { out: 0, threads: 0, labels: 0, drift: 0 },
    { out: 1, threads: 0.1, labels: 1, drift: 0 },
    { out: 0, threads: 0.16, labels: 0.55, drift: 0 },
    { out: 0, threads: 0.3, labels: 0.55, drift: 1 },
  ]
  let ctx = null
  try {
    ctx = canvas.getContext('2d')
  } catch {}
  function go(i) {
    step = i
    Object.assign(goal, GOALS[i])
    if (!ctx || reducedMotion()) Object.assign(now, goal)
    buttons.forEach((b, k) => b.setAttribute('aria-pressed', String(k === i)))
    say.textContent = steps[i].say
    canvas.setAttribute('aria-label', scene.label + ' ' + steps[i].line + ' ' + steps[i].say)
    wake()
  }
  if (!ctx) {
    canvas.hidden = true
    go(0)
    return box
  }

  // The origins, spread around me; `far` (0 to 1) sets how far back each one is.
  const rnd = seeded(108)
  const origins = scene.origins.map((o, k) => {
    const d = spread(k, scene.origins.length)
    const r = 2.2 + o.far * 5
    return { ...o, at: d.map((x) => x * r) }
  })
  const points = Array.from({ length: POINTS }, (_, i) => {
    // home: a soft ball, denser near the centre
    const d = spread(i, POINTS)
    const r = 0.95 * Math.cbrt(rnd())
    const home = d.map((x) => x * r)
    const o = origins[i % origins.length]
    const j = 0.3 + o.far * 0.5
    const at = o.at.map((x) => x + (rnd() - 0.5) * j)
    // The way out bends a little, each point its own way.
    const mid = home.map((x, k) => (x + at[k]) / 2 + (rnd() - 0.5) * 1.4)
    return { home, at, mid, delay: rnd() * 0.4 }
  })
  const drifters = Array.from({ length: DRIFT }, () => {
    const d = spread(Math.floor(rnd() * 997), 997)
    return { d, speed: 0.25 + rnd() * 0.5, t: rnd() }
  })

  let yaw = 0.6,
    pitch = -0.28,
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
    colors = {
      gold: css.getPropertyValue('--gold').trim() || '#8a5c26',
      ink: css.getPropertyValue('--ink').trim() || '#222',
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
  // The scene zooms out while the points are out, so the origins fit.
  const toScreen = ([x, y, z], zoom) => {
    const cy = Math.cos(yaw),
      sy = Math.sin(yaw),
      cp = Math.cos(pitch),
      sp = Math.sin(pitch)
    const x1 = x * cy - z * sy,
      z1 = x * sy + z * cy
    const y1 = y * cp - z1 * sp,
      z2 = y * sp + z1 * cp
    const reach = mix(1.7, 7.6, zoom)
    const f = (Math.min(w, h) * 0.5 * (VIEW - reach * 0.5)) / reach
    const depth = VIEW + z2
    return { x: w / 2 + (x1 * f) / depth, y: h / 2 + (y1 * f) / depth, near: (VIEW - z2) / (2 * VIEW) }
  }
  function draw() {
    if (!w || !h) return
    if (!colors) readColors()
    ctx.clearRect(0, 0, w, h)
    const zoom = ease(Math.max(now.out, now.labels * 0.85))
    const centre = toScreen([0, 0, 0], zoom)
    // Threads from each origin to me.
    if (now.threads > 0.01) {
      ctx.strokeStyle = colors.ink
      ctx.lineWidth = dpr * 0.6
      ctx.globalAlpha = now.threads
      ctx.beginPath()
      for (const o of origins) {
        const p = toScreen(o.at, zoom)
        ctx.moveTo(centre.x, centre.y)
        ctx.lineTo(p.x, p.y)
      }
      ctx.stroke()
    }
    // The points, each on its own curve between home and its origin.
    ctx.fillStyle = colors.gold
    for (const pt of points) {
      const t = ease(now.out * 1.4 - pt.delay)
      const u = 1 - t
      const pos = [0, 1, 2].map((k) => u * u * pt.home[k] + 2 * u * t * pt.mid[k] + t * t * pt.at[k])
      const p = toScreen(pos, zoom)
      const s = dpr * (0.8 + 1.6 * p.near)
      ctx.globalAlpha = 0.35 + 0.55 * p.near
      ctx.fillRect(p.x - s / 2, p.y - s / 2, s, s)
    }
    // All who come after: a few points drift out from me and fade.
    if (now.drift > 0.01) {
      for (const d of drifters) {
        const r = 1 + d.t * 5
        const p = toScreen(d.d.map((x) => x * r), zoom)
        const s = dpr * 1.4
        ctx.globalAlpha = now.drift * (1 - d.t) * 0.8
        ctx.fillRect(p.x - s / 2, p.y - s / 2, s, s)
      }
    }
    // The origins' names.
    if (now.labels > 0.01) {
      ctx.fillStyle = colors.ink
      ctx.font = '500 ' + Math.round(12 * dpr) + 'px ' + colors.font
      ctx.textAlign = 'center'
      for (const o of origins) {
        const p = toScreen(o.at, zoom)
        ctx.globalAlpha = now.labels * (0.45 + 0.55 * p.near)
        ctx.fillText(o.label, Math.min(Math.max(p.x, 40 * dpr), w - 40 * dpr), p.y - 8 * dpr)
      }
    }
    ctx.globalAlpha = 1
  }
  // Each frame moves `now` toward `goal`; the loop sleeps when the scene is still, off screen, or the tab is hidden.
  function frame(t) {
    running = false
    if (!canvas.isConnected) return stop()
    if (!visible || document.hidden) return
    const dt = Math.min((t - (last || t)) / 1000, 0.1)
    last = t
    let moving = false
    for (const k of Object.keys(now)) {
      const gap = goal[k] - now[k]
      if (Math.abs(gap) < 0.001) now[k] = goal[k]
      else {
        now[k] += gap * Math.min(1, dt * (k === 'out' ? 1.3 : 2.4))
        moving = true
      }
    }
    const still = reducedMotion()
    if (!still && !drag) {
      yaw += dt * 0.12
      moving = true
    }
    if (now.drift > 0.01 && !still) {
      for (const d of drifters) d.t = (d.t + dt * d.speed * 0.25) % 1
      moving = true
    }
    draw()
    if (moving) wake()
    else last = 0
  }
  function wake() {
    if (!ctx || running || !visible) return
    running = true
    requestAnimationFrame(frame)
  }
  // Drag to turn the scene. A vertical drag on a phone still scrolls the page (touch-action: pan-y).
  canvas.addEventListener('pointerdown', (e) => {
    drag = { x: e.clientX, y: e.clientY, yaw, pitch }
  })
  canvas.addEventListener('pointermove', (e) => {
    if (!drag) return
    yaw = drag.yaw + (e.clientX - drag.x) * 0.01
    pitch = Math.max(-1.2, Math.min(1.2, drag.pitch + (e.clientY - drag.y) * 0.006))
    draw()
  })
  for (const end of ['pointerup', 'pointercancel', 'pointerleave'])
    canvas.addEventListener(end, () => {
      drag = null
      wake()
    })
  const seen = new IntersectionObserver((entries) => {
    visible = entries.some((x) => x.isIntersecting)
    if (visible) wake()
  })
  const resized = new ResizeObserver(size)
  const scheme = matchMedia('(prefers-color-scheme: dark)')
  const recolor = () => {
    colors = null
    draw()
  }
  scheme.addEventListener('change', recolor)
  const onShow = () => wake()
  document.addEventListener('visibilitychange', onShow)
  function stop() {
    seen.disconnect()
    resized.disconnect()
    scheme.removeEventListener('change', recolor)
    document.removeEventListener('visibilitychange', onShow)
  }
  seen.observe(canvas)
  resized.observe(canvas)
  go(0)
  return box
}

// Build app/globe.js: the land of the whole Earth, small enough to draw as a globe on the "Where do I end?" card.
// One-time step. Reads Natural Earth 1:110m land (public domain) and writes each coast as a flat list of
// [longitude, latitude, longitude, latitude...] in tenths of a degree, simplified, without the smallest islands.
// A module, not JSON: the offline copy links modules and fetches nothing more.
//
// Usage: node scripts/build-globe.mjs <path to ne_110m_land.geojson>
// Data: https://github.com/nvkelso/natural-earth-vector/blob/master/geojson/ne_110m_land.geojson (public domain).
import { readFileSync, writeFileSync } from 'node:fs'

const TOL = 0.3 // degrees: a point nearer than this to the line between its neighbours is dropped
const SMALL = 1.5 // square degrees (of the box round an island): smaller islands are dropped
const src = process.argv[2]
if (!src) throw Error('usage: node scripts/build-globe.mjs <path to ne_110m_land.geojson>')
const geo = JSON.parse(readFileSync(src, 'utf8'))

// Douglas-Peucker, without recursion.
function simplify(pts, tol) {
  const keep = new Uint8Array(pts.length)
  keep[0] = keep[pts.length - 1] = 1
  const todo = [[0, pts.length - 1]]
  while (todo.length) {
    const [a, b] = todo.pop()
    const [x1, y1] = pts[a],
      [x2, y2] = pts[b]
    const len = Math.hypot(y2 - y1, x2 - x1) || 1e-9
    let most = 0,
      at = -1
    for (let i = a + 1; i < b; i++) {
      const d = Math.abs((y2 - y1) * pts[i][0] - (x2 - x1) * pts[i][1] + x2 * y1 - y2 * x1) / len
      if (d > most) [most, at] = [d, i]
    }
    if (most > tol) {
      keep[at] = 1
      todo.push([a, at], [at, b])
    }
  }
  return pts.filter((_, i) => keep[i])
}
// A closed ring starts and ends at one point: split it at the point farthest from the start.
function simplifyRing(ring, tol) {
  let far = 0,
    most = 0
  ring.forEach(([x, y], i) => {
    const d = (x - ring[0][0]) ** 2 + (y - ring[0][1]) ** 2
    if (d > most) [most, far] = [d, i]
  })
  if (!far) return ring
  return [...simplify(ring.slice(0, far + 1), tol).slice(0, -1), ...simplify(ring.slice(far), tol)]
}

const rings = []
for (const f of geo.features) {
  const g = f.geometry
  for (const poly of g.type === 'MultiPolygon' ? g.coordinates : [g.coordinates]) {
    const outer = poly[0]
    const xs = outer.map((p) => p[0]),
      ys = outer.map((p) => p[1])
    if ((Math.max(...xs) - Math.min(...xs)) * (Math.max(...ys) - Math.min(...ys)) < SMALL) continue
    const r = simplifyRing(outer, TOL)
      .slice(0, -1) // the ring closes itself when it is drawn
      .map(([x, y]) => [Math.round(x * 10), Math.round(y * 10)])
      .filter((p, i, all) => !i || p[0] !== all[i - 1][0] || p[1] !== all[i - 1][1])
    if (r.length >= 3) rings.push(r)
  }
}
rings.sort((a, b) => b.length - a.length)
const points = rings.reduce((n, r) => n + r.length, 0)
const out =
  '// The land of the Earth for the globe in where.js: each coast is [longitude, latitude, longitude, latitude...]\n' +
  '// in tenths of a degree. Natural Earth 1:110m land (public domain), simplified.\n' +
  '// Made by scripts/build-globe.mjs: do not edit by hand.\n' +
  'export const LAND = [\n' +
  rings.map((r) => '  [' + r.flat().join(',') + '],\n').join('') +
  ']\n'
writeFileSync(new URL('../app/globe.js', import.meta.url), out)
console.log(`globe: ${rings.length} coasts, ${points} points, ${(out.length / 1024).toFixed(1)} KB`)

// Maps drawn as SVG from app/data/map.json (Natural Earth, built by scripts/build-map.py). The page lays its own
// buttons over the drawing for the places, so each place is a real button that opens its drawer.
// The portable copy joins every module into one script, so each top-level name here is unique.

const MAP_SVG_NS = 'http://www.w3.org/2000/svg'
const svgEl = (tag, attrs = {}) => {
  const node = document.createElementNS(MAP_SVG_NS, tag)
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v)
  return node
}

/** Longitude and latitude to the view's own x and y (equirectangular, scaled at the view's lat0). */
export function project(view, lon, lat) {
  const [w0, , , n0] = view.window
  const k = Math.cos((view.lat0 * Math.PI) / 180)
  return [(lon - w0) * k * view.scale, (n0 - lat) * view.scale]
}

const inWindow = (view, { lon, lat }) => {
  const [w0, e0, s0, n0] = view.window
  return lon >= w0 && lon <= e0 && lat >= s0 && lat <= n0
}

/** The closer view when every point fits in it, else the wide one. */
export function viewFor(map, points) {
  return points.every((p) => inWindow(map.views.asia, p)) ? 'asia' : 'world'
}

/**
 * The drawing: land, lakes, rivers, then routes (dashed where the way is likely or not known) and place dots.
 * places: [{ id, name, lon, lat }]; routes: [{ id, stages: [{ from: {lon, lat}, to: {lon, lat}, certainty }] }].
 * Small maps (in a drawer) leave out the labels and draw a larger dot.
 */
export function drawMap(
  map,
  name,
  { places = [], routes = [], small = false, labels = !small } = {},
) {
  const view = map.views[name]
  const svg = svgEl('svg', {
    viewBox: `0 0 ${view.width} ${view.height}`,
    class: 'map' + (small ? ' small' : ''),
    // A small map fills its box; the edges it trims are far from the one place it shows.
    ...(small ? { preserveAspectRatio: 'xMidYMid slice' } : {}),
    'aria-hidden': 'true',
    focusable: 'false',
  })
  svg.append(
    svgEl('rect', { class: 'sea', width: view.width, height: view.height }),
    svgEl('path', { class: 'land', d: view.land }),
    svgEl('path', { class: 'lake', d: view.lakes }),
    ...view.rivers.map((r) => svgEl('path', { class: 'river', d: r.d })),
  )
  for (const route of routes)
    for (const stage of route.stages) {
      const [x1, y1] = project(view, stage.from.lon, stage.from.lat)
      const [x2, y2] = project(view, stage.to.lon, stage.to.lat)
      svg.append(
        svgEl('line', {
          class: 'route ' + stage.certainty,
          x1,
          y1,
          x2,
          y2,
          'data-route': route.id,
        }),
      )
    }
  for (const place of places) {
    const [x, y] = project(view, place.lon, place.lat)
    svg.append(svgEl('circle', { class: 'place', cx: x, cy: y, r: small ? 9 : 3.5 }))
    if (labels) {
      const label = svgEl('text', { class: 'place-name', x: x + 6, y: y + 4 })
      label.textContent = place.name
      svg.append(label)
    }
  }
  return svg
}

/** Where a point sits on the drawing, as percentages, for a button laid over it. */
export function mapSpot(map, name, lon, lat) {
  const view = map.views[name]
  const [x, y] = project(view, lon, lat)
  return [(100 * x) / view.width, (100 * y) / view.height]
}

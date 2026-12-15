#!/usr/bin/env python3
"""Build app/data/map.json: two small maps (Asia, and a wider view to Europe) for the map page and the drawers.

One-time step, adapted from ../tao-of-power/scripts/build-map.py. Reads Natural Earth (public domain) 1:50m land,
rivers and lakes GeoJSON and writes simplified SVG path data in a fixed projection per view, with the projection,
so the app can place points by longitude and latitude. No borders: only land, lakes and rivers.

Usage: python3 scripts/build-map.py <dir with ne_50m_land, ne_50m_rivers_lake_centerlines, ne_50m_lakes .geojson>
Data: https://github.com/nvkelso/natural-earth-vector (public domain).
"""
import json, math, sys
from pathlib import Path

SRC = Path(sys.argv[1])
OUT = Path(__file__).resolve().parent.parent / 'app' / 'data' / 'map.json'
VIEWS = {
    # India to Japan, with the Silk Road oases.
    'asia': {'window': [60.0, 128.0, 6.0, 46.0], 'lat0': 28.0, 'scale': 11, 'tol': 0.05},
    # Wide enough for London, Paris and the Dordogne.
    'world': {'window': [-12.0, 128.0, 4.0, 58.0], 'lat0': 32.0, 'scale': 5.6, 'tol': 0.12},
}
RIVERS = {'Ganges': 'Ganges', 'Yamuna': 'Yamuna', 'Indus': 'Indus', 'Tarim': 'Tarim', 'Huang': 'Yellow River',
          'Chang Jiang': 'Yangtze', 'Yangtze': 'Yangtze', 'Mekong': 'Mekong', 'Brahmaputra': 'Brahmaputra',
          'Amu  Darya': 'Amu Darya', 'Thames': 'Thames', 'Seine': 'Seine', 'Garonne': 'Garonne'}


def simplify(pts, tol):
    if len(pts) < 3:
        return pts
    (x1, y1), (x2, y2) = pts[0], pts[-1]
    dmax, idx = 0, 0
    for i in range(1, len(pts) - 1):
        x0, y0 = pts[i]
        d = abs((y2 - y1) * x0 - (x2 - x1) * y0 + x2 * y1 - y2 * x1) / (math.hypot(y2 - y1, x2 - x1) or 1e-9)
        if d > dmax:
            dmax, idx = d, i
    if dmax <= tol:
        return [pts[0], pts[-1]]
    return simplify(pts[: idx + 1], tol)[:-1] + simplify(pts[idx:], tol)


def simplify_ring(ring, tol):
    # A closed ring starts and ends at the same point: split it at the vertex farthest from the start.
    x0, y0 = ring[0]
    far = max(range(len(ring)), key=lambda i: (ring[i][0] - x0) ** 2 + (ring[i][1] - y0) ** 2)
    if far == 0:
        return ring
    return simplify(ring[: far + 1], tol)[:-1] + simplify(ring[far:], tol)


def build(view, land, lakes, rivers):
    W0, E0, S0, N0 = view['window']
    k = math.cos(math.radians(view['lat0']))
    scale, tol = view['scale'], view['tol']

    def proj(lon, lat):
        return round((lon - W0) * k * scale, 1), round((N0 - lat) * scale, 1)

    def near(ring, m=1.5):
        return any(W0 - m < x < E0 + m and S0 - m < y < N0 + m for x, y in ring)

    def clamp(lon, lat, m=1.5):
        return min(max(lon, W0 - m), E0 + m), min(max(lat, S0 - m), N0 + m)

    def path(rings, close):
        out = []
        for r in rings:
            pts = [proj(*p) for p in r]
            # Drop repeated points after rounding.
            pts = [p for i, p in enumerate(pts) if i == 0 or p != pts[i - 1]]
            if len(pts) < 2:
                continue
            out.append('M' + 'L'.join(f'{x:g},{y:g}' for x, y in pts) + ('Z' if close else ''))
        return ''.join(out)

    def polygons(geo, min_area):
        rings = []
        for f in geo['features']:
            g = f['geometry']
            for poly in g['coordinates'] if g['type'] == 'MultiPolygon' else [g['coordinates']]:
                outer = poly[0]
                if not near(outer):
                    continue
                xs, ys = [p[0] for p in outer], [p[1] for p in outer]
                if (max(xs) - min(xs)) * (max(ys) - min(ys)) < min_area:
                    continue
                r = simplify_ring([clamp(*p) for p in outer], tol)
                if len(r) >= 4:
                    rings.append(r)
        return rings

    lines = {}
    for f in rivers['features']:
        name = RIVERS.get(f['properties'].get('name'))
        if not name:
            continue
        g = f['geometry']
        for line in g['coordinates'] if g['type'] == 'MultiLineString' else [g['coordinates']]:
            if near(line, 0):
                lines.setdefault(name, []).append(simplify(line, tol / 2))
    w, h = proj(E0, S0)
    return {
        'window': view['window'], 'lat0': view['lat0'], 'scale': scale, 'width': w, 'height': h,
        'land': path(polygons(land, tol * tol * 4), True),
        'lakes': path(polygons(lakes, tol * tol * 16), True),
        'rivers': [{'name': n, 'd': path(ls, False)} for n, ls in lines.items()],
    }


def main():
    read = lambda name: json.loads((SRC / f'{name}.geojson').read_text())
    land, lakes, rivers = read('ne_50m_land'), read('ne_50m_lakes'), read('ne_50m_rivers_lake_centerlines')
    data = {
        'source': 'Natural Earth 1:50m land, lakes and rivers (public domain), via scripts/build-map.py',
        'views': {name: build(v, land, lakes, rivers) for name, v in VIEWS.items()},
    }
    OUT.write_text(json.dumps(data, ensure_ascii=False, separators=(',', ':')) + '\n')
    sizes = {n: len(json.dumps(v)) // 1024 for n, v in data['views'].items()}
    print(f'map: {OUT.stat().st_size / 1024:.1f} KB {sizes}',
          {n: (v['width'], v['height'], [r['name'] for r in v['rivers']]) for n, v in data['views'].items()})


if __name__ == '__main__':
    main()

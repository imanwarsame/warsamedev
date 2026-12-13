"""
Build the map data for the hero's journey scene from Natural Earth 1:10m (public domain).

    python3 scripts/build-journey-map.py <dir containing the Natural Earth geojson files>

Needs, from https://github.com/nvkelso/natural-earth-vector/tree/master/geojson:
    ne_10m_land.geojson
    ne_10m_urban_areas.geojson
    ne_10m_rivers_lake_centerlines.geojson
    ne_10m_rivers_europe.geojson

Writes:
    src/assets/journey-map.webp             R: land, G: urban areas; antialiased
    src/components/journey/rivers.json      simplified river centre lines, [lon, lat] pairs

The projection is equirectangular with longitude scaled by cos(LAT_REF). BOUNDS and LAT_REF
must match src/components/journey/geo.ts.
"""
import json
import math
import os
import sys

from PIL import Image, ImageDraw

LON0, LON1 = -4.5, 15.5
LAT0, LAT1 = 49.2, 58.0
LAT_REF = 53.6
WIDTH = 2048
HEIGHT = round(WIDTH * (LAT1 - LAT0) / ((LON1 - LON0) * math.cos(math.radians(LAT_REF))))
SS = 3


def px(lon, lat):
    return ((lon - LON0) / (LON1 - LON0) * WIDTH * SS, (LAT1 - lat) / (LAT1 - LAT0) * HEIGHT * SS)


def near(coords, pad=1.0):
    return any(LON0 - pad < p[0] < LON1 + pad and LAT0 - pad < p[1] < LAT1 + pad for p in coords)


def polygons(path):
    for f in json.load(open(path))['features']:
        g = f['geometry']
        if not g:
            continue
        for poly in g['coordinates'] if g['type'] == 'MultiPolygon' else [g['coordinates']]:
            if near(poly[0]):
                yield poly


def raster(path):
    img = Image.new('L', (WIDTH * SS, HEIGHT * SS), 0)
    draw = ImageDraw.Draw(img)
    for poly in polygons(path):
        draw.polygon([px(*p) for p in poly[0]], fill=255)
        for hole in poly[1:]:
            draw.polygon([px(*p) for p in hole], fill=0)
    return img.resize((WIDTH, HEIGHT), Image.LANCZOS)


def simplify(pts, tol):
    """Douglas-Peucker."""
    if len(pts) < 3:
        return pts
    (x0, y0), (x1, y1) = pts[0], pts[-1]
    dx, dy = x1 - x0, y1 - y0
    norm = math.hypot(dx, dy) or 1e-12
    worst, idx = 0.0, 0
    for i in range(1, len(pts) - 1):
        d = abs(dy * pts[i][0] - dx * pts[i][1] + x1 * y0 - y1 * x0) / norm
        if d > worst:
            worst, idx = d, i
    if worst <= tol:
        return [pts[0], pts[-1]]
    return simplify(pts[: idx + 1], tol)[:-1] + simplify(pts[idx:], tol)


def rivers(src):
    out = []
    for name in ['ne_10m_rivers_lake_centerlines', 'ne_10m_rivers_europe']:
        for f in json.load(open(os.path.join(src, name + '.geojson')))['features']:
            g = f['geometry']
            if not g:
                continue
            for line in g['coordinates'] if g['type'] == 'MultiLineString' else [g['coordinates']]:
                if not near(line, 0):
                    continue
                pts = simplify([(p[0], p[1]) for p in line], 0.003)
                if len(pts) >= 2:
                    out.append({
                        'name': f['properties'].get('name') or '',
                        'rank': f['properties'].get('scalerank', 10),
                        'points': [[round(x, 3), round(y, 3)] for x, y in pts],
                    })
    return out


def main(src):
    land = raster(os.path.join(src, 'ne_10m_land.geojson'))
    urban = raster(os.path.join(src, 'ne_10m_urban_areas.geojson'))
    Image.merge('RGB', (land, urban, Image.new('L', land.size, 0))).save('src/assets/journey-map.webp', 'WEBP', lossless=True, method=6)
    os.makedirs('src/components/journey', exist_ok=True)
    with open('src/components/journey/rivers.json', 'w') as fh:
        json.dump(rivers(src), fh, separators=(',', ':'))
    print(WIDTH, HEIGHT)


if __name__ == '__main__':
    main(sys.argv[1])

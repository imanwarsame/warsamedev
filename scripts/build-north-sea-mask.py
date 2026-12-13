"""
Rasterise the land around the North Sea into the mask the hero's relief is built from.

Source: Natural Earth 1:10m land (public domain),
https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_10m_land.geojson

    python3 scripts/build-north-sea-mask.py path/to/ne_10m_land.geojson

Writes src/assets/north-sea-mask.png: white land on black sea, antialiased, in an
equirectangular projection with longitude scaled by cos(54.5 deg). The bounds below
must match BOUNDS in src/components/structure/northSea.ts.
"""
import json
import math
import sys

from PIL import Image, ImageDraw

LON0, LON1 = -6.0, 17.5
LAT0, LAT1 = 48.8, 60.2
WIDTH = 2048
HEIGHT = round(WIDTH * (LAT1 - LAT0) / ((LON1 - LON0) * math.cos(math.radians(54.5))))
SS = 3  # supersampling for clean coastlines

def to_px(lon, lat):
    x = (lon - LON0) / (LON1 - LON0) * WIDTH * SS
    y = (LAT1 - lat) / (LAT1 - LAT0) * HEIGHT * SS
    return (x, y)

def overlaps(bbox):
    return not (bbox[2] < LON0 - 1 or bbox[0] > LON1 + 1 or bbox[3] < LAT0 - 1 or bbox[1] > LAT1 + 1)

def main(path):
    data = json.load(open(path))
    img = Image.new('L', (WIDTH * SS, HEIGHT * SS), 0)
    draw = ImageDraw.Draw(img)
    for f in data['features']:
        g = f['geometry']
        polys = g['coordinates'] if g['type'] == 'MultiPolygon' else [g['coordinates']]
        for poly in polys:
            outer = poly[0]
            lons = [p[0] for p in outer]
            lats = [p[1] for p in outer]
            if not overlaps((min(lons), min(lats), max(lons), max(lats))):
                continue
            draw.polygon([to_px(*p) for p in outer], fill=255)
            for hole in poly[1:]:
                draw.polygon([to_px(*p) for p in hole], fill=0)
    img = img.resize((WIDTH, HEIGHT), Image.LANCZOS)
    img.save('src/assets/north-sea-mask.png', optimize=True)
    print(WIDTH, HEIGHT)

if __name__ == '__main__':
    main(sys.argv[1])

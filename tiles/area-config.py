"""Read an area config for build-trails.sh.

Prints shell assignments (SOURCES as Geofabrik paths, CLIP, TITLE) for `eval`, and when the area
has a circle, writes that circle as a GeoJSON polygon for `osmium extract -p`.

Usage: python3 -I area-config.py src/features/map/areas/<id>.json out-polygon.geojson
"""

import json
import math
import shlex
import sys

MILES_PER_DEGREE_LAT = 69.05
CIRCLE_POINTS = 96


def circle_polygon(center, radius_miles):
    lon, lat = center
    d_lat = radius_miles / MILES_PER_DEGREE_LAT
    d_lon = radius_miles / (MILES_PER_DEGREE_LAT * math.cos(math.radians(lat)))
    ring = [
        [
            round(lon + d_lon * math.cos(2 * math.pi * i / CIRCLE_POINTS), 6),
            round(lat + d_lat * math.sin(2 * math.pi * i / CIRCLE_POINTS), 6),
        ]
        for i in range(CIRCLE_POINTS)
    ]
    ring.append(ring[0])
    return {
        "type": "Feature",
        "properties": {},
        "geometry": {"type": "Polygon", "coordinates": [ring]},
    }


def main(config_path, polygon_path):
    with open(config_path, encoding="utf-8") as f:
        area = json.load(f)

    circle = area.get("circle")
    if circle:
        with open(polygon_path, "w", encoding="utf-8") as out:
            json.dump(circle_polygon(circle["center"], circle["radiusMiles"]), out)

    # A bare name is a US state; anything with a slash is a full Geofabrik path.
    paths = [s if "/" in s else f"north-america/us/{s}" for s in area["sources"]]
    print("SOURCES=(" + " ".join(shlex.quote(p) for p in paths) + ")")
    print(f"CLIP={1 if circle else 0}")
    print(f"TITLE={shlex.quote(area['title'])}")


if __name__ == "__main__":
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    main(*sys.argv[1:])

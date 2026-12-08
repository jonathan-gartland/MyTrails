"""Find trail junctions: vertices shared by two or more trail ways.

Reads trail LineStrings as GeoJSON text sequences (one feature per line) and
writes Point features with the names of the trails that meet there, so the
map can label forks.

Usage: python3 -I find-junctions.py trails.geojsonseq junctions.geojsonseq
"""

import json
import sys
from collections import defaultdict

# Junction points only appear when zoomed in close enough to pick a branch.
JUNCTION_MINZOOM = 13


def read_features(path):
    with open(path, encoding="utf-8") as f:
        for line in f:
            line = line.strip().lstrip("\x1e")
            if line:
                yield json.loads(line)


def main(src, dst):
    ways_at = defaultdict(set)
    names_at = defaultdict(set)

    for feature in read_features(src):
        geom = feature.get("geometry") or {}
        if geom.get("type") != "LineString":
            continue
        props = feature.get("properties", {})
        way_id = props.get("osm_id")
        name = props.get("name")
        for lon, lat in {tuple(c) for c in geom["coordinates"]}:
            key = (lon, lat)
            ways_at[key].add(way_id)
            if name:
                names_at[key].add(name)

    count = 0
    with open(dst, "w", encoding="utf-8") as out:
        for (lon, lat), ways in ways_at.items():
            if len(ways) < 2:
                continue
            names = sorted(names_at[(lon, lat)])
            feature = {
                "type": "Feature",
                "tippecanoe": {"minzoom": JUNCTION_MINZOOM},
                "geometry": {"type": "Point", "coordinates": [lon, lat]},
                "properties": {
                    "ways": len(ways),
                    "trails": " / ".join(names),
                },
            }
            out.write(json.dumps(feature, separators=(",", ":")) + "\n")
            count += 1

    print(f"Wrote {count} junctions to {dst}")


if __name__ == "__main__":
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    main(sys.argv[1], sys.argv[2])

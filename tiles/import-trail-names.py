"""Collect trail names from GPX files into tiles/local/trail-names.csv.

A one-time import per area: put GPX files (for example from Trailforks) in a
folder, run this, and it records which OpenStreetMap trail ways each named
track follows. Only the OSM way id and the name are kept; nothing from the GPX
files is stored, so they can be deleted afterwards. Rerunning adds new rows and
keeps the existing ones, so the CSV can be maintained over time (edit it by
hand to fix or remove names).

A way matches a track when at least 70% of points sampled along the way lie
within 20 m of the track.

CSV columns:
  osm_id    OpenStreetMap way id
  name      trail name to use
  osm_name  the way's name in OSM, if any (the build keeps OSM names; compare)
  source    GPX file the name came from

Usage:
  python3 -I import-trail-names.py GPX_DIR build/trails-named.geojsonseq local/trail-names.csv
"""

import csv
import json
import math
import sys
import xml.etree.ElementTree as ET
from collections import Counter, defaultdict
from pathlib import Path

MAX_DISTANCE_M = 20.0
MIN_SHARE = 0.7
SAMPLE_STEP_M = 20.0
CELL_DEG = 0.001  # ~100 m grid cells for the spatial index
FIELDS = ["osm_id", "name", "osm_name", "source"]


def local_name(tag):
    return tag.rsplit("}", 1)[-1]


def read_gpx_tracks(path):
    """Yield (name, [[(lon, lat), ...], ...]) for each named trk or rte."""
    root = ET.parse(path).getroot()
    for element in root:
        kind = local_name(element.tag)
        if kind not in ("trk", "rte"):
            continue
        name = next(
            (c.text.strip() for c in element if local_name(c.tag) == "name" and c.text),
            "",
        )
        if not name:
            continue
        lines = []
        if kind == "trk":
            for seg in element:
                if local_name(seg.tag) == "trkseg":
                    lines.append(points(seg, "trkpt"))
        else:
            lines.append(points(element, "rtept"))
        yield name, [line for line in lines if len(line) >= 2]


def points(parent, tag):
    return [
        (float(p.get("lon")), float(p.get("lat")))
        for p in parent
        if local_name(p.tag) == tag
    ]


def distance_m(p, a, b):
    """Distance in meters from point p to segment a-b (lon/lat)."""
    k = math.cos(math.radians(p[1]))
    ax, ay = (a[0] - p[0]) * k, a[1] - p[1]
    bx, by = (b[0] - p[0]) * k, b[1] - p[1]
    dx, dy = bx - ax, by - ay
    length2 = dx * dx + dy * dy
    t = 0.0 if length2 == 0 else max(0.0, min(1.0, -(ax * dx + ay * dy) / length2))
    return math.hypot(ax + t * dx, ay + t * dy) * 111_320


def cells_for(a, b):
    xs = range(int(min(a[0], b[0]) // CELL_DEG) - 1, int(max(a[0], b[0]) // CELL_DEG) + 2)
    ys = range(int(min(a[1], b[1]) // CELL_DEG) - 1, int(max(a[1], b[1]) // CELL_DEG) + 2)
    return ((x, y) for x in xs for y in ys)


def sample(coords):
    yield coords[0]
    for a, b in zip(coords, coords[1:]):
        steps = max(1, int(distance_m(a, a, b) // SAMPLE_STEP_M))
        for i in range(1, steps + 1):
            t = i / steps
            yield (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)


def build_index(gpx_dir):
    index = defaultdict(list)
    tracks = 0
    for path in sorted(Path(gpx_dir).glob("**/*.gpx")):
        for name, lines in read_gpx_tracks(path):
            tracks += 1
            for line in lines:
                for a, b in zip(line, line[1:]):
                    for cell in cells_for(a, b):
                        index[cell].append((a, b, name, path.name))
    return index, tracks


def match_ways(trails_path, index):
    """Yield (osm_id, name, osm_name, source) for ways that follow a track."""
    with open(trails_path, encoding="utf-8") as f:
        for line in f:
            line = line.strip().lstrip("\x1e")
            if not line:
                continue
            feature = json.loads(line)
            coords = feature.get("geometry", {}).get("coordinates") or []
            if len(coords) < 2:
                continue
            first = coords[0]
            if (int(first[0] // CELL_DEG), int(first[1] // CELL_DEG)) not in index:
                # Quick reject: the way doesn't start near any track.
                if not any(
                    (int(c[0] // CELL_DEG), int(c[1] // CELL_DEG)) in index
                    for c in coords[1:]
                ):
                    continue
            pts = list(sample(coords))
            hits, sources = Counter(), {}
            for pt in pts:
                near = set()
                for a, b, name, source in index.get(
                    (int(pt[0] // CELL_DEG), int(pt[1] // CELL_DEG)), ()
                ):
                    if name not in near and distance_m(pt, a, b) <= MAX_DISTANCE_M:
                        near.add(name)
                        sources[name] = source
                hits.update(near)
            if not hits:
                continue
            name, count = hits.most_common(1)[0]
            if count / len(pts) >= MIN_SHARE:
                props = feature.get("properties", {})
                yield props.get("osm_id"), name, props.get("name", ""), sources[name]


def main(gpx_dir, trails_path, csv_path):
    index, tracks = build_index(gpx_dir)
    if not tracks:
        sys.exit(f"No named tracks found in {gpx_dir}/**/*.gpx")

    csv_file = Path(csv_path)
    rows = {}
    if csv_file.exists():
        with csv_file.open(newline="", encoding="utf-8") as f:
            for row in csv.DictReader(f):
                rows[str(row["osm_id"])] = row
    existing = len(rows)

    added = differs = 0
    for osm_id, name, osm_name, source in match_ways(trails_path, index):
        if str(osm_id) in rows:
            continue  # keep the maintained row
        rows[str(osm_id)] = {
            "osm_id": osm_id,
            "name": name,
            "osm_name": osm_name,
            "source": source,
        }
        added += 1
        differs += bool(osm_name) and osm_name != name

    csv_file.parent.mkdir(parents=True, exist_ok=True)
    with csv_file.open("w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=FIELDS)
        writer.writeheader()
        for key in sorted(rows, key=lambda k: int(k)):
            writer.writerow({field: rows[key].get(field, "") for field in FIELDS})

    print(
        f"{tracks} named tracks; {added} ways added ({existing} kept) -> {csv_path}; "
        f"{differs} already have a different OSM name (OSM name is kept)"
    )


if __name__ == "__main__":
    if len(sys.argv) != 4:
        sys.exit(__doc__)
    main(*sys.argv[1:])

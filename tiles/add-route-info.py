"""Add route names and a bike flag to trail ways, and drop street footways.

Many trail segments in OpenStreetMap have no name of their own but belong to
a named route relation (a mountain-bike, bicycle or hiking route). This copies
the route name onto unnamed member ways, so the map can label them, and marks
ways that are meant for bikes.

Footways that are part of streets (sidewalks, crossings, ...) or paved are
dropped: in towns they would bury the real trails.

Reads:
  trails.geojsonseq   trail LineStrings from `osmium export` (osm_id property)
  routes.opl          route relations from `osmium cat -f opl`
  trail-names.csv     optional: osm_id,name rows kept locally (import-trail-names.py)
Writes:
  trails-out.geojsonseq with these extra properties:
    name         for an unnamed way: the local CSV name (name_from=local),
                 else the route name (name_from=route)
    routes       names of every route the way belongs to, " / "-joined
    bike         1 when the way is meant for bikes

Usage: python3 -I add-route-info.py trails.geojsonseq routes.opl out.geojsonseq [trail-names.csv]
"""

import csv
import json
import re
import sys
from collections import defaultdict

# Mountain-bike routes name a trail best, then bicycle routes, then hiking.
ROUTE_PRIORITY = {"mtb": 0, "bicycle": 1, "hiking": 2, "foot": 3}
BIKE_ROUTES = {"mtb", "bicycle"}
BIKE_ACCESS = {"designated", "yes", "permissive"}

# footway=* values that mark a street feature rather than a trail.
STREET_FOOTWAYS = {"sidewalk", "crossing", "access_aisle", "traffic_island", "link"}
PAVED = {"concrete", "asphalt", "paved", "paving_stones", "sett", "concrete:plates"}

OPL_ESCAPE = re.compile(r"%([0-9a-fA-F]+)%")


def opl_unescape(text):
    return OPL_ESCAPE.sub(lambda m: chr(int(m.group(1), 16)), text)


def parse_opl_relation(line):
    """Return (tags, member way ids) for an OPL relation line, else None."""
    if not line.startswith("r"):
        return None
    tags, members = {}, []
    for field in line.rstrip("\n").split(" "):
        if field.startswith("T") and len(field) > 1:
            for pair in field[1:].split(","):
                key, _, value = pair.partition("=")
                tags[opl_unescape(key)] = opl_unescape(value)
        elif field.startswith("M") and len(field) > 1:
            for member in field[1:].split(","):
                ref = member.split("@", 1)[0]
                if ref.startswith("w") and ref[1:].isdigit():
                    members.append(int(ref[1:]))
    return tags, members


def load_routes(path):
    """Map way id -> list of (priority, route type, name)."""
    routes_of = defaultdict(list)
    with open(path, encoding="utf-8") as f:
        for line in f:
            parsed = parse_opl_relation(line)
            if not parsed:
                continue
            tags, members = parsed
            kind = tags.get("route")
            name = tags.get("name")
            if kind not in ROUTE_PRIORITY or not name:
                continue
            for way_id in members:
                routes_of[way_id].append((ROUTE_PRIORITY[kind], kind, name))
    return routes_of


def is_bike_way(props, route_kinds):
    if route_kinds & BIKE_ROUTES:
        return True
    if props.get("highway") == "cycleway":
        return True
    if props.get("bicycle") in BIKE_ACCESS:
        return True
    return any(key.startswith("mtb:scale") for key in props)


def is_street_footway(props):
    if props.get("highway") != "footway":
        return False
    return props.get("footway") in STREET_FOOTWAYS or props.get("surface") in PAVED


def load_local_names(path):
    """Map way id -> name from the locally maintained CSV."""
    if not path:
        return {}
    with open(path, newline="", encoding="utf-8") as f:
        return {
            int(row["osm_id"]): row["name"].strip()
            for row in csv.DictReader(f)
            if row.get("osm_id", "").strip().isdigit() and row.get("name", "").strip()
        }


def main(trails_path, routes_path, out_path, names_path=None):
    routes_of = load_routes(routes_path)
    local_names = load_local_names(names_path)
    total = named_before = named_from_local = named_from_route = bike = dropped = 0

    with open(trails_path, encoding="utf-8") as src, open(
        out_path, "w", encoding="utf-8"
    ) as out:
        for line in src:
            line = line.strip().lstrip("\x1e")
            if not line:
                continue
            feature = json.loads(line)
            props = feature.setdefault("properties", {})
            if is_street_footway(props):
                dropped += 1
                continue
            routes = sorted(set(routes_of.get(props.get("osm_id"), [])))
            total += 1

            if props.get("name"):
                named_before += 1
            elif props.get("osm_id") in local_names:
                props["name"] = local_names[props["osm_id"]]
                props["name_from"] = "local"
                named_from_local += 1
            elif routes:
                props["name"] = routes[0][2]
                props["name_from"] = "route"
                named_from_route += 1

            if routes:
                names = []
                for _, _, name in routes:
                    if name not in names:
                        names.append(name)
                props["routes"] = " / ".join(names)

            if is_bike_way(props, {kind for _, kind, _ in routes}):
                props["bike"] = 1
                bike += 1

            out.write(json.dumps(feature, separators=(",", ":")) + "\n")

    named = named_before + named_from_local + named_from_route
    print(
        f"{total} trail ways: {named_before} named in OSM, "
        f"{named_from_local} from local names, {named_from_route} from routes ({named / max(total, 1):.0%} named), "
        f"{bike} for bikes; dropped {dropped} street footways"
    )


if __name__ == "__main__":
    if len(sys.argv) not in (4, 5):
        sys.exit(__doc__)
    main(*sys.argv[1:])

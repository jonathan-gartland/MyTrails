"""Write areas.json for the app's Areas screen.

Merges each published area's config with its trails file name, size and build
time. When the folder already has an areas.json, areas not rebuilt this time
are kept, so publishing one area doesn't drop the others.

Usage: python3 -I make-manifest.py OUT_DIR AREAS_CONFIG_DIR area [area ...]
"""

import json
import os
import sys
from datetime import datetime, timezone

ATTRIBUTION = "Trail data © OpenStreetMap contributors (ODbL)"


def main(out_dir, config_dir, *area_ids):
    manifest_path = os.path.join(out_dir, "areas.json")
    areas = {}
    if os.path.exists(manifest_path):
        with open(manifest_path, encoding="utf-8") as f:
            areas = {a["id"]: a for a in json.load(f).get("areas", [])}

    for area_id in area_ids:
        with open(os.path.join(config_dir, f"{area_id}.json"), encoding="utf-8") as f:
            config = json.load(f)
        config.pop("$schema", None)
        file_name = f"trails-{area_id}.pmtiles"
        path = os.path.join(out_dir, file_name)
        built = datetime.fromtimestamp(os.path.getmtime(path), timezone.utc)
        areas[area_id] = {
            **config,
            "file": file_name,
            "bytes": os.path.getsize(path),
            "builtAt": built.strftime("%Y-%m-%dT%H:%M:%SZ"),
        }

    manifest = {
        "version": 1,
        "attribution": ATTRIBUTION,
        "areas": sorted(areas.values(), key=lambda a: a["title"]),
    }
    with open(manifest_path, "w", encoding="utf-8") as f:
        json.dump(manifest, f, indent=2, ensure_ascii=False)
        f.write("\n")
    for a in manifest["areas"]:
        print(f"  {a['id']:16s} {a['bytes'] / 1e6:6.1f} MB  {a['builtAt']}")


if __name__ == "__main__":
    if len(sys.argv) < 4:
        sys.exit(__doc__)
    main(*sys.argv[1:])

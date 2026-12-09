#!/usr/bin/env bash
# Build assets/maps/maine-trails.pmtiles from OpenStreetMap data.
# The app bundles that file, so run this before `bun run ios/android` or an EAS build.
#
# Requires: curl, osmium-tool, tippecanoe, python3
#   brew install osmium-tool tippecanoe
#
# Layers:
#   trails     highway=path|track|cycleway|footway|bridleway lines with name, mtb:scale, oneway:bicycle, ...
#              plus routes (names of OSM route relations the way is in), bike=1 for
#              ways meant for bikes, and name_from=route when the name came from a route.
#              Sidewalks, crossings and paved footways are dropped (town streets, not trails).
#   junctions  points where 2+ trail ways meet (z13+), with the trail names there
#
# Map data (c) OpenStreetMap contributors, ODbL.

set -euo pipefail

cd "$(dirname "$0")"
mkdir -p build

PBF_URL="https://download.geofabrik.de/north-america/us/maine-latest.osm.pbf"
PBF=build/maine-latest.osm.pbf

echo "==> Downloading Maine extract (skipped if unchanged)"
if [[ -f "$PBF" ]]; then
  curl -fL --progress-bar -z "$PBF" -o "$PBF" "$PBF_URL"
else
  curl -fL --progress-bar -o "$PBF" "$PBF_URL"
fi

echo "==> Filtering to bikeable trails"
osmium tags-filter "$PBF" w/highway=path,track,cycleway,footway,bridleway \
  --overwrite -o build/trails.osm.pbf

echo "==> Exporting trail lines"
osmium export build/trails.osm.pbf \
  -c export-config.json \
  --geometry-types=linestring \
  -f geojsonseq --overwrite -o build/trails.geojsonseq

echo "==> Adding route names and bike flags"
osmium tags-filter "$PBF" r/route=mtb,bicycle,hiking,foot -R \
  --overwrite -o build/routes.osm.pbf
osmium cat build/routes.osm.pbf -f opl --overwrite -o build/routes.opl
# Local trail names (gitignored), collected with import-trail-names.py.
LOCAL_NAMES=local/trail-names.csv
python3 -I add-route-info.py build/trails.geojsonseq build/routes.opl build/trails-named.geojsonseq \
  $([[ -f "$LOCAL_NAMES" ]] && echo "$LOCAL_NAMES")

echo "==> Finding junctions"
python3 -I find-junctions.py build/trails-named.geojsonseq build/junctions.geojsonseq

echo "==> Building PMTiles"
tippecanoe \
  -o build/maine-trails.pmtiles --force \
  -n "Maine trails" \
  -A '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>' \
  -Z 8 -z 14 \
  -P \
  --drop-densest-as-needed \
  --extend-zooms-if-still-dropping \
  -L trails:build/trails-named.geojsonseq \
  -L junctions:build/junctions.geojsonseq

echo "==> Copying into the app bundle"
mkdir -p ../assets/maps
cp build/maine-trails.pmtiles ../assets/maps/maine-trails.pmtiles

ls -lh ../assets/maps/maine-trails.pmtiles

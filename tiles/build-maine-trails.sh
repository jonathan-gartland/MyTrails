#!/usr/bin/env bash
# Build build/maine-trails.pmtiles from OpenStreetMap data.
#
# Requires: curl, osmium-tool, tippecanoe, python3
#   brew install osmium-tool tippecanoe
#
# Layers:
#   trails     highway=path|track|cycleway lines with name, mtb:scale, oneway:bicycle, ...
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
osmium tags-filter "$PBF" w/highway=path,track,cycleway \
  --overwrite -o build/trails.osm.pbf

echo "==> Exporting trail lines"
osmium export build/trails.osm.pbf \
  -c export-config.json \
  --geometry-types=linestring \
  -f geojsonseq --overwrite -o build/trails.geojsonseq

echo "==> Finding junctions"
python3 -I find-junctions.py build/trails.geojsonseq build/junctions.geojsonseq

echo "==> Building PMTiles"
tippecanoe \
  -o build/maine-trails.pmtiles --force \
  -n "Maine trails" \
  -A '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>' \
  -Z 8 -z 14 \
  -P \
  --drop-densest-as-needed \
  --extend-zooms-if-still-dropping \
  -L trails:build/trails.geojsonseq \
  -L junctions:build/junctions.geojsonseq

ls -lh build/maine-trails.pmtiles

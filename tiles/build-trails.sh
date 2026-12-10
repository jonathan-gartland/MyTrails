#!/usr/bin/env bash
# Build assets/maps/trails.pmtiles from OpenStreetMap data for one map area.
#
# Usage: ./tiles/build-trails.sh [area] [--no-install]     (default area: me-nh-ma)
#
# --no-install only builds tiles/build/trails-<area>.pmtiles, leaving the app's
# bundled tiles and .env.local alone (for checking an area or publishing it).
#
# Areas are configs in src/features/map/areas/<area>.json: the Geofabrik
# extracts to use (sources) and, optionally, a circle to clip trails to. The
# script also writes EXPO_PUBLIC_AREA=<area> to .env.local so the app is
# built for the same area; restart the dev server with -c after switching.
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

AREA=me-nh-ma
INSTALL=1
for arg in "$@"; do
  case "$arg" in
    --no-install) INSTALL=0 ;;
    -*) echo "Unknown option $arg" >&2; exit 1 ;;
    *) AREA="$arg" ;;
  esac
done
AREA_CONFIG="../src/features/map/areas/$AREA.json"
if [[ ! -f "$AREA_CONFIG" ]]; then
  echo "Unknown area '$AREA'. Areas:" $(ls ../src/features/map/areas | sed 's/\.json$//') >&2
  exit 1
fi
AREA_POLYGON="build/area-$AREA.geojson"
eval "$(python3 -I area-config.py "$AREA_CONFIG" "$AREA_POLYGON")"
echo "==> Area: $TITLE ($AREA)"

trail_parts=()
route_parts=()
for source in "${SOURCES[@]}"; do
  region="${source##*/}"
  pbf="build/$region-latest.osm.pbf"
  url="https://download.geofabrik.de/$source-latest.osm.pbf"
  echo "==> Downloading $region extract (skipped if unchanged)"
  if [[ -f "$pbf" ]]; then
    curl -fL --progress-bar -z "$pbf" -o "$pbf" "$url"
  else
    curl -fL --progress-bar -o "$pbf" "$url"
  fi

  echo "==> Filtering $region to trails and trail routes"
  osmium tags-filter "$pbf" w/highway=path,track,cycleway,footway,bridleway \
    --overwrite -o "build/$region-trails.osm.pbf"
  osmium tags-filter "$pbf" r/route=mtb,bicycle,hiking,foot -R \
    --overwrite -o "build/$region-routes.osm.pbf"
  trail_parts+=("build/$region-trails.osm.pbf")
  route_parts+=("build/$region-routes.osm.pbf")
done

# Ways and routes that cross a state line are in both extracts; merge keeps one copy.
echo "==> Merging states"
osmium merge "${trail_parts[@]}" --overwrite -o build/trails.osm.pbf
osmium merge "${route_parts[@]}" --overwrite -o build/routes.osm.pbf

if [[ "$CLIP" == 1 ]]; then
  # "smart" keeps whole ways that cross the circle, so trails aren't cut mid-way.
  echo "==> Clipping trails to the area"
  osmium extract -p "$AREA_POLYGON" --strategy smart \
    build/trails.osm.pbf --overwrite -o build/trails-area.osm.pbf
  mv build/trails-area.osm.pbf build/trails.osm.pbf
fi

echo "==> Exporting trail lines"
osmium export build/trails.osm.pbf \
  -c export-config.json \
  --geometry-types=linestring \
  -f geojsonseq --overwrite -o build/trails.geojsonseq

echo "==> Adding route names and bike flags"
osmium cat build/routes.osm.pbf -f opl --overwrite -o build/routes.opl
# Local trail names (gitignored), collected with import-trail-names.py. These
# are personal, so publish-areas.sh sets NO_LOCAL_NAMES=1 to leave them out.
LOCAL_NAMES=local/trail-names.csv
python3 -I add-route-info.py build/trails.geojsonseq build/routes.opl build/trails-named.geojsonseq \
  $([[ -f "$LOCAL_NAMES" && "${NO_LOCAL_NAMES:-0}" != 1 ]] && echo "$LOCAL_NAMES")

echo "==> Finding junctions"
python3 -I find-junctions.py build/trails-named.geojsonseq build/junctions.geojsonseq

echo "==> Building PMTiles"
tippecanoe \
  -o "build/trails-$AREA.pmtiles" --force \
  -n "Trails: $TITLE" \
  -A '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>' \
  -Z 8 -z 14 \
  -P \
  --drop-densest-as-needed \
  --extend-zooms-if-still-dropping \
  -L trails:build/trails-named.geojsonseq \
  -L junctions:build/junctions.geojsonseq

if [[ "$INSTALL" == 0 ]]; then
  ls -lh "build/trails-$AREA.pmtiles"
  echo "Built tiles/build/trails-$AREA.pmtiles (not installed into the app)."
  exit 0
fi

echo "==> Copying into the app bundle"
mkdir -p ../assets/maps
cp "build/trails-$AREA.pmtiles" ../assets/maps/trails.pmtiles

ls -lh ../assets/maps/trails.pmtiles

echo "==> Setting EXPO_PUBLIC_AREA=$AREA in .env.local"
ENV_LOCAL=../.env.local
touch "$ENV_LOCAL"
grep -v '^EXPO_PUBLIC_AREA=' "$ENV_LOCAL" > "$ENV_LOCAL.tmp" || true
echo "EXPO_PUBLIC_AREA=$AREA" >> "$ENV_LOCAL.tmp"
mv "$ENV_LOCAL.tmp" "$ENV_LOCAL"
echo "Restart the dev server with a clean cache (npx expo start --dev-client -c) to use this area."

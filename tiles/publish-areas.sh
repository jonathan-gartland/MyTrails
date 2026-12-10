#!/usr/bin/env bash
# Build every map area and publish it for the app's Areas screen.
#
# Usage: ./tiles/publish-areas.sh [--upload] [area ...]
#
# Builds each area's trails (build-trails.sh --no-install) into
# tiles/build/publish/ with an areas.json manifest. Without --upload that's all:
# serve the folder locally to test, e.g.
#   python3 -m http.server -d tiles/build/publish 8000
#   EXPO_PUBLIC_AREAS_URL=http://<mac-ip>:8000/areas.json npx expo start --dev-client -c
# With --upload, the files go to the "areas" GitHub release of this repo
# (created if missing), which is where the app looks by default. That makes
# them public.
#
# Map data (c) OpenStreetMap contributors, ODbL.

set -euo pipefail
cd "$(dirname "$0")"

UPLOAD=0
AREAS=()
for arg in "$@"; do
  case "$arg" in
    --upload) UPLOAD=1 ;;
    -*) echo "Unknown option $arg" >&2; exit 1 ;;
    *) AREAS+=("$arg") ;;
  esac
done
if [[ ${#AREAS[@]} -eq 0 ]]; then
  for config in ../src/features/map/areas/*.json; do
    name="$(basename "$config" .json)"
    [[ "$name" == area.schema ]] && continue
    AREAS+=("$name")
  done
fi

OUT=build/publish
mkdir -p "$OUT"

for area in "${AREAS[@]}"; do
  # Published files are public: never include personal names from tiles/local/.
  NO_LOCAL_NAMES=1 ./build-trails.sh "$area" --no-install
  cp "build/trails-$area.pmtiles" "$OUT/trails-$area.pmtiles"
done

echo "==> Writing $OUT/areas.json"
python3 -I make-manifest.py "$OUT" ../src/features/map/areas "${AREAS[@]}"

if [[ "$UPLOAD" == 0 ]]; then
  echo "Built $OUT (not uploaded). Run with --upload to publish."
  exit 0
fi

TAG=areas
if ! gh release view "$TAG" >/dev/null 2>&1; then
  gh release create "$TAG" --title "Map areas" --notes "Trail files for the MyTrails Areas screen, built from OpenStreetMap. Map data © OpenStreetMap contributors, available under the Open Database License (ODbL): https://www.openstreetmap.org/copyright"
fi
echo "==> Uploading to the $TAG release"
gh release upload "$TAG" "$OUT"/areas.json "$OUT"/trails-*.pmtiles --clobber
echo "Published: $(gh release view "$TAG" --json url -q .url)"

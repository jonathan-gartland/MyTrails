<h1 align="center">
  <img alt="MyTrails icon" src="./assets/icon.png" width="124px" style="border-radius:22px"/><br/>
  MyTrails
</h1>

An offline trail map for mountain biking in Maine, New Hampshire and Massachusetts. It's for
riding, not logging: no accounts, no social feed, no tracking. Just the map, your position, and
the trail names at each fork.

- **Trails offline everywhere:** bike trails, paths and tracks from OpenStreetMap ship inside the
  app as one vector tile file. Bike trails are green with bold names; junctions are labelled with
  the trails that meet there.
- **Base map offline:** the region's base map (to zoom 11), its style and fonts download on first
  launch. "Save this area" keeps full detail for a trail system you're heading to.
- **GPS:** follows you at trail zoom with your heading; pinch out freely, tap "Follow my location"
  to come back.
- **Trail names you add yourself:** long-press a trail to see its OpenStreetMap id, and keep extra
  names in a local CSV that fills in unnamed trails (see `tiles/import-trail-names.py`).

## Requirements

- [React Native dev environment](https://reactnative.dev/docs/environment-setup) (Xcode, Android Studio)
- [Bun](https://bun.sh/docs/installation)
- `brew install osmium-tool tippecanoe` for building the trail tiles
- JDK 17 for Android builds (see `claude.md`, "Known local-environment issues")

## Quick start

```sh
bun install

# Build the offline trail tiles (assets/maps/trails.pmtiles). Too large for git, so this is
# required before the first run or an EAS build, and refreshes trail data from OpenStreetMap.
./tiles/build-trails.sh

bun run ios       # or: bun run android
```

MapLibre and the GPS code are native, so use a development build, not Expo Go.

## Checks

```sh
bun run lint
bun run type-check
bun run test
```

## Data and credits

- Trail and base map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL.
  Base map style and tiles from [OpenFreeMap](https://openfreemap.org).
- App icon shapes from [Tabler Icons](https://tabler.io/icons), MIT (see `branding/README.md`).
- Built on the [Obytes React Native Template](https://github.com/obytes/react-native-template-obytes),
  MIT (see `LICENSE`).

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
./tiles/build-trails.sh                     # Maine, New Hampshire, Massachusetts (63 MB)
./tiles/build-trails.sh greater-portland    # or one area: 18 miles around Portland (1.6 MB)
                                            # also: north-conway, kingdom-trails, cape-breton

bun run ios       # or: bun run android
```

MapLibre and the GPS code are native, so use a development build, not Expo Go.

## Map areas

A build covers one area, configured in `src/features/map/areas/`. An area lists the
OpenStreetMap extracts to use and, optionally, a circle to clip trails to. Small areas also
save the whole base map at full detail for offline use. `build-trails.sh <area>` records the
area in `.env.local`, so restart the dev server with `-c` after switching.

### Downloading areas in the app

The **Areas** button on the map lists published areas. Download one and the app switches to it:
trails, offline base map and opening view. Downloaded areas work offline, and you can switch
back to the built-in area any time. Areas are published as files on this repo's `areas` GitHub
release with `./tiles/publish-areas.sh --upload`.

To add your own area, copy a config (for example `kingdom-trails.json`), change the id, title,
sources and circle, and register it in `src/features/map/area.ts`. `area.schema.json` describes
every field, and `./tiles/build-trails.sh <area> --no-install` builds just the trail file so you
can check it without changing your app.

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

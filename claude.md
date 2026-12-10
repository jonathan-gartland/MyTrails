> This project was generated from the [Obytes React Native Template](https://github.com/obytes/react-native-template-obytes), a production-ready React Native starter with modern tooling and best practices.

## What: Technology Stack

- **Expo SDK 57** with React Native 0.86.3 and React 19.2 - Managed React Native development
- **TypeScript 6** - Strict type safety throughout (no `baseUrl`; test globals come from `"types": ["jest", "node"]`)
- **Expo Router 6** - File-based routing (like Next.js)
- **TailwindCSS** via Uniwind/Nativewind - Utility-first styling for React Native
- **Zustand** - Lightweight global state management
- **Jest + React Testing Library** - Unit testing
- **MapLibre React Native v11** + **expo-location** - Offline-capable vector maps and GPS. Native code, so use a development build (`bun run prebuild` + `bun run ios/android`), not Expo Go

## What: Project Structure

```
src/
├── app/              # Expo Router file-based routes (add new routes here)
├── features/         # Feature modules (map/ is the main trail map screen)
├── components/ui/    # Shared UI: Button, Text, FocusAwareStatusBar, theme colors
├── lib/              # Utilities (createSelectors, test-utils)
└── global.css        # TailwindCSS configuration

Root Files:
├── env.ts           # Environment config (app name, bundle IDs, schemes)
├── app.config.ts    # Expo configuration
└── README.md        # Project-specific documentation
```

## How: Development Workflow

**Essential Commands:**
```bash
./tiles/build-trails.sh [area] # Build assets/maps/trails.pmtiles for an area (default me-nh-ma; required before bundling; gitignored)
bun run start          # Start dev server
bun run ios/android    # Run on platform
bun run lint           # ESLint check
bun run type-check     # TypeScript validation
bun run test           # Run Jest tests
bun run check-all      # All quality checks
```

**Environment-Specific:**
```bash
bun run start:preview          # Preview environment
bun run ios:production         # Production iOS
bun run build:production:ios   # EAS production build
```

## How: Key Patterns

- **Create features**: New folder in `src/features/[your-feature]/` with screens, components, API hooks
- **Add routes**: Create files in `src/app/` (file-based routing)
- **Global state**: Use Zustand (`createSelectors` helper in `src/lib/utils.ts`)
- **Styling**: NativeWind/Tailwind classes (see `src/components/ui/button.tsx`)
- **Imports**: Always use `@/` prefix, never relative imports (`@assets/` for files in `assets/`)
- **Trail map**: Offline trails come from the bundled PMTiles (`src/features/map/use-trails-tiles-url.ts`) and are styled in `src/features/map/trail-layers.tsx` (layers: `trails`, `junctions`). `tiles/add-route-info.py` names unnamed ways from OSM route relations and sets `bike=1` on ways meant for bikes, which are drawn green with bold labels. Extra names: put GPX files in `tiles/local/gpx/`, run `python3 -I tiles/import-trail-names.py tiles/local/gpx tiles/build/trails-named.geojsonseq tiles/local/trail-names.csv`, then rebuild; the CSV (`osm_id,name,osm_name,source`) is kept and edited locally (gitignored) and only fills unnamed ways. To find a way's `osm_id`, long-press a trail on the map (`trail-info.tsx`, `trail-picker.ts`): it shows the id and can share a ready CSV row If you add files to `.gitignore`, mirror them in `.easignore`
- **Offline base map**: `src/features/map/offline-pack.ts` downloads a MapLibre offline pack for the covered states (`REGION_BOUNDS`) (style, sprites, glyphs, base tiles z0–11). Bump `BASE_PACK.version` when changing the style URL, zoom range or region; areas are configs in `src/features/map/areas/` (see **Map areas**); keep trail-layer `text-font` values to fonts the base style uses (Noto Sans Regular/Bold), or their glyphs won't be saved offline. "Save this area" creates extra packs (`AREA_PACK`: z12–14, max 2,000 tiles) for full-detail base map; the Saved areas screen (`src/app/saved-areas.tsx`) lists, shows (via the `useMapFocus` store), and deletes them

## How: Map areas

Each build is for one map area, a JSON config in `src/features/map/areas/` (registered in `src/features/map/area.ts`; `area.schema.json` documents the fields and gives editors validation; `area.test.ts` fails if a config file isn't registered). Areas: `me-nh-ma` (default), `greater-portland`, `north-conway`, `kingdom-trails`, `cape-breton` (whole island, base map to z12 so "Save this area" adds detail).

- `sources`: Geofabrik extracts to read: a US state (`maine`, `vermont`) or a full Geofabrik path (`north-america/canada/nova-scotia`). List every state the area touches (North Conway reads `new-hampshire` and `maine`).
- `circle` (`center` [lon, lat], `radiusMiles`): trails are clipped to the circle (whole ways crossing the edge are kept) and the camera starts at its center. Or `bbox` + `center` to use whole sources.
- `zoom`: opening zoom. `followOnOpen: false` opens on the whole area instead of following GPS ("Follow my location" starts it; iOS zooms to street level whenever following starts). `baseMaxZoom`: base map saved offline; 14 is full detail and hides "Save this area".

`./tiles/build-trails.sh greater-portland` builds that area's trails and writes `EXPO_PUBLIC_AREA=greater-portland` to `.env.local` (gitignored, but uploaded to EAS) so the app matches; restart the dev server with `-c`. With no `.env.local`, the app uses `me-nh-ma`. `--no-install` only builds `tiles/build/trails-<area>.pmtiles` (for checking an area or publishing it) and leaves the app's tiles and `.env.local` alone. The base offline pack is tagged with the area, so switching areas replaces it.

### Downloadable areas

The app ships with one built-in area (the bundled `trails.pmtiles`) and can download others from the Areas screen (`src/app/areas.tsx`, `src/features/areas/`):

- `manifest.ts`: the published list, `areas.json`, at `AREAS_MANIFEST_URL` (the `areas` GitHub release of this repo; override with `EXPO_PUBLIC_AREAS_URL`). Each entry is an area config plus `file`, `bytes`, `builtAt`.
- `area-storage.ts`: downloads to `<documents>/areas/<id>.pmtiles` + `<id>.json` (expo-file-system), and remembers the chosen area in `selected.json`.
- `use-active-area.ts`: Zustand store of the area in use (`area`, `tilesUri`: null means built-in). The trail layer, base offline pack (`useBasePack(area)`), opening view and save buttons all follow it; switching uses `useMapFocus` to fly the camera.
- Publishing: `./tiles/publish-areas.sh [area ...]` builds into `tiles/build/publish/` with `areas.json` (`make-manifest.py`); `--upload` pushes to the `areas` release (public). To test locally, serve that folder (`python3 -m http.server -d tiles/build/publish 8000`) and start the dev server with `EXPO_PUBLIC_AREAS_URL=http://<mac-ip>:8000/areas.json`.

## How: Essential Rules

- ✅ **DO** use absolute imports: `@/components/ui/button`
- ✅ **DO** follow feature-based structure: `src/features/[name]/`
- ✅ **DO** use EAS Build for production: `bun run build:production:ios`
- ✅ **DO** prefix env vars with `EXPO_PUBLIC_*` for app access
- ❌ **DO NOT** modify `android/` or `ios/` directly (use Expo config plugins)

## Known local-environment issues (Xcode 27)

- Xcode 27 replaced Simulator.app with DeviceHub. Expo CLI 57 finds DeviceHub, so `bun run ios` works
  (SDK 54's CLI fails with "Can't determine id of Simulator app"). If `run:ios` treats a simulator as a
  physical device (fixed in SDK 58), pass `--device <udid>` (from `xcrun simctl list devices available`).
- Building with the iOS 27 SDK requires iOS scene support; `expo-build-properties`
  (`ios.enableSceneSupport`) in `app.config.ts` turns it on.
- Xcode 27 requires pod deployment targets ≥ iOS 15; `plugins/with-ios-pods-deployment-target.js` handles it.
- Xcode 27's clang can't compile fmt 11 (React Native 0.76.9+) as C++20;
  `plugins/with-ios-fmt-cxx17.js` builds that one pod as C++17.
- Navigation imports come from `expo-router/react-navigation`, not `@react-navigation/native`.

## Known local-environment issues (Android)

- Build with JDK 17 (`JAVA_HOME=~/.sdkman/candidates/java/17.0.14-jbr bun run android`). IntelliJ's
  bundled JBR has no `jlink`, and JDK 27's `jlink` can't process the Android 36 `core-for-system-modules.jar`.
- React Native 0.86 needs NDK 27.1. A download interrupted by a full disk leaves a broken folder
  ("did not have a source.properties file"); reinstall it with
  `sdkmanager --install "ndk;27.1.12297006"`. A first Android build needs roughly 8 GB free.
- `adb emu geo fix` may silently do nothing. Set the emulator GPS with a test provider instead:
  `adb shell cmd location providers add-test-provider gps`, `... set-test-provider-enabled gps true`,
  `... set-test-provider-location gps --location 44.3386,-68.2733`.
- MapLibre Android stops GPS following on any camera command; `use-map-camera.ts` pauses and resumes
  following around its one-time trail zoom so the "Follow my location" button doesn't appear.

> This project was generated from the [Obytes React Native Template](https://github.com/obytes/react-native-template-obytes), a production-ready React Native starter with modern tooling and best practices.

## What: Technology Stack

- **Expo SDK 54** with React Native 0.81.5 - Managed React Native development
- **TypeScript** - Strict type safety throughout
- **Expo Router 6** - File-based routing (like Next.js)
- **TailwindCSS** via Uniwind/Nativewind - Utility-first styling for React Native
- **Zustand** - Lightweight global state management
- **React Query** - Server state and data fetching
- **TanStack Form + Zod** - Type-safe form handling and validation
- **MMKV** - Encrypted local storage
- **Jest + React Testing Library** - Unit testing
- **MapLibre React Native v11** + **expo-location** - Offline-capable vector maps and GPS. Native code, so use a development build (`bun run prebuild` + `bun run ios/android`), not Expo Go

## What: Project Structure

```
src/
├── app/              # Expo Router file-based routes (add new routes here)
├── features/         # Feature modules (map/ is the main trail map screen)
├── components/ui/    # Pre-built UI components (button, input, modal, etc.)
├── lib/              # Pre-configured utilities (api, storage)
└── global.css        # TailwindCSS configuration

Root Files:
├── env.ts           # Environment config (CUSTOMIZE bundle IDs, API URLs)
├── app.config.ts    # Expo configuration
└── README.md        # Project-specific documentation
```

## How: Development Workflow

**Essential Commands:**
```bash
./tiles/build-maine-trails.sh  # Build assets/maps/maine-trails.pmtiles (required before bundling; gitignored)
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
- **Forms**: Use TanStack Form + Zod
- **Data fetching**: Use React Query with the client in `src/lib/api/`
- **Global state**: Use Zustand (`createSelectors` helper in `src/lib/utils.ts`)
- **Styling**: NativeWind/Tailwind classes (see `src/components/ui/button.tsx`)
- **Storage**: Use MMKV via `src/lib/storage.tsx` for sensitive data
- **Imports**: Always use `@/` prefix, never relative imports (`@assets/` for files in `assets/`)
- **Trail map**: Offline trails come from the bundled PMTiles (`src/features/map/use-trails-tiles-url.ts`) and are styled in `src/features/map/trail-layers.tsx` (layers: `trails`, `junctions`). If you add files to `.gitignore`, mirror them in `.easignore`
- **Offline base map**: `src/features/map/offline-pack.ts` downloads a statewide MapLibre offline pack (style, sprites, glyphs, base tiles z0–11). Bump `BASE_PACK.version` when changing the style URL or zoom range; keep trail-layer `text-font` values to fonts the base style uses (Noto Sans Regular/Bold), or their glyphs won't be saved offline. "Save this area" creates extra packs (`AREA_PACK`: z12–14, max 2,000 tiles) for full-detail base map; the Saved areas screen (`src/app/saved-areas.tsx`) lists, shows (via the `useMapFocus` store), and deletes them

## How: Essential Rules

- ✅ **DO** use absolute imports: `@/components/ui/button`
- ✅ **DO** follow feature-based structure: `src/features/[name]/`
- ✅ **DO** use TanStack Form for forms (not react-hook-form)
- ✅ **DO** use MMKV storage for sensitive data (not AsyncStorage)
- ✅ **DO** use EAS Build for production: `bun run build:production:ios`
- ✅ **DO** prefix env vars with `EXPO_PUBLIC_*` for app access
- ❌ **DO NOT** modify `android/` or `ios/` directly (use Expo config plugins)

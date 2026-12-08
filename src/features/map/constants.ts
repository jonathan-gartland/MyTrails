import type { LngLat, LngLatBounds } from '@maplibre/maplibre-react-native';

// Free, keyless OSM vector base style. Its style, sprites, glyphs, and
// low-zoom tiles are saved for offline use by the base offline pack.
export const MAP_STYLE_URL = 'https://tiles.openfreemap.org/styles/liberty';

// Roughly the middle of Maine, used before the first GPS fix.
export const MAINE_CENTER: LngLat = [-69.2, 45.2];
export const MAINE_ZOOM = 6;

// Matches the bounds of the trails PMTiles (tiles/build-maine-trails.sh).
export const MAINE_BOUNDS: LngLatBounds = [-71.16, 42.97, -66.9, 47.46];

// Zoom used when GPS following starts. Following only zooms in when the
// map is further out than MIN_FOLLOW_ZOOM; otherwise it keeps your zoom.
export const TRAIL_ZOOM = 16;
export const MIN_FOLLOW_ZOOM = 13;

import type { LngLat, LngLatBounds } from '@maplibre/maplibre-react-native';

// Free, keyless OSM vector base style. Its style, sprites, glyphs, and
// low-zoom tiles are saved for offline use by the base offline pack.
export const MAP_STYLE_URL = 'https://tiles.openfreemap.org/styles/liberty';

// Covered states: Maine, New Hampshire and Massachusetts (tiles/build-trails.sh).
// The center is shown before the first GPS fix.
export const REGION_CENTER: LngLat = [-70.4, 44.2];
export const REGION_ZOOM = 5.5;

// Bounding box of the covered states, used for the base offline pack.
export const REGION_BOUNDS: LngLatBounds = [-73.51, 41.23, -66.9, 47.46];

// Zoom used when GPS following starts. Following only zooms in when the
// map is further out than MIN_FOLLOW_ZOOM; otherwise it keeps your zoom.
export const TRAIL_ZOOM = 16;
export const MIN_FOLLOW_ZOOM = 13;

import type { LngLat, LngLatBounds } from '@maplibre/maplibre-react-native';

import { AREA } from '@/features/map/area';

// Free, keyless OSM vector base style. Its style, sprites, glyphs, and
// low-zoom tiles are saved for offline use by the base offline pack.
export const MAP_STYLE_URL = 'https://tiles.openfreemap.org/styles/liberty';

// The area this build covers (see area.ts). The center is shown before the
// first GPS fix; the bounds limit the base offline pack.
export const REGION_CENTER: LngLat = AREA.center;
export const REGION_ZOOM = AREA.zoom;
export const REGION_BOUNDS: LngLatBounds = AREA.bbox;

// Zoom used when GPS following starts. Following only zooms in when the
// map is further out than MIN_FOLLOW_ZOOM; otherwise it keeps your zoom.
export const TRAIL_ZOOM = 16;
export const MIN_FOLLOW_ZOOM = 13;

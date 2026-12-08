import type { LngLat } from '@maplibre/maplibre-react-native';

// Free, keyless OSM vector style. Swap for the self-hosted Maine trails
// PMTiles style once the tile pipeline exists.
export const MAP_STYLE_URL = 'https://tiles.openfreemap.org/styles/liberty';

// Roughly the middle of Maine, used before the first GPS fix.
export const MAINE_CENTER: LngLat = [-69.2, 45.2];
export const MAINE_ZOOM = 6;

export const TRAIL_ZOOM = 16;

import type { LngLat, LngLatBounds } from '@maplibre/maplibre-react-native';

import capeBreton from '@/features/map/areas/cape-breton.json';
import greaterPortland from '@/features/map/areas/greater-portland.json';
import kingdomTrails from '@/features/map/areas/kingdom-trails.json';
import meNhMa from '@/features/map/areas/me-nh-ma.json';
import northConway from '@/features/map/areas/north-conway.json';

/**
 * An area config in src/features/map/areas/. Trails come from `sources`:
 * Geofabrik extracts, either a US state (`maine`) or a full Geofabrik path
 * (`north-america/canada/nova-scotia`). With `circle`, trails are clipped to that circle and
 * the camera starts at its center; with `bbox`, whole sources are used.
 * See tiles/build-trails.sh.
 */
export type AreaConfig = {
  /** Editor validation: ./area.schema.json */
  $schema?: string;
  id: string;
  title: string;
  sources: string[];
  circle?: { center: LngLat; radiusMiles: number };
  bbox?: LngLatBounds;
  center?: LngLat;
  zoom: number;
  /**
   * Follow GPS as soon as the app opens (the default). With false, the app
   * opens on the whole area at `zoom`; "Follow my location" starts following.
   */
  followOnOpen?: boolean;
  /**
   * Highest zoom of the base map saved for offline use. Small areas use 14
   * (full detail), which makes "Save this area" unnecessary.
   */
  baseMaxZoom: number;
};

/** An area with its bounding box and center worked out. */
export type Area = AreaConfig & { bbox: LngLatBounds; center: LngLat };

const MILES_PER_DEGREE_LAT = 69.05;

/** Bounding box of a circle, as [west, south, east, north]. */
export function circleBounds(center: LngLat, radiusMiles: number): LngLatBounds {
  const [lon, lat] = center;
  const dLat = radiusMiles / MILES_PER_DEGREE_LAT;
  const dLon = radiusMiles / (MILES_PER_DEGREE_LAT * Math.cos((lat * Math.PI) / 180));
  return [lon - dLon, lat - dLat, lon + dLon, lat + dLat];
}

export function resolveArea(config: AreaConfig): Area {
  if (config.circle) {
    const { center, radiusMiles } = config.circle;
    return { ...config, center, bbox: circleBounds(center, radiusMiles) };
  }
  if (!config.bbox) {
    throw new Error(`Area "${config.id}" needs a circle or a bbox`);
  }
  const [west, south, east, north] = config.bbox;
  return {
    ...config,
    bbox: config.bbox,
    center: config.center ?? [(west + east) / 2, (south + north) / 2],
  };
}

export const AREAS: Record<string, AreaConfig> = {
  'me-nh-ma': meNhMa as AreaConfig,
  'greater-portland': greaterPortland as AreaConfig,
  'north-conway': northConway as AreaConfig,
  'kingdom-trails': kingdomTrails as AreaConfig,
  'cape-breton': capeBreton as AreaConfig,
};

export const DEFAULT_AREA_ID = 'me-nh-ma';

export function getArea(id: string | undefined): Area {
  const config = AREAS[id || DEFAULT_AREA_ID];
  if (!config) {
    throw new Error(
      `Unknown map area "${id}". Known areas: ${Object.keys(AREAS).join(', ')}`,
    );
  }
  return resolveArea(config);
}

/**
 * The area this build is for. tiles/build-trails.sh writes EXPO_PUBLIC_AREA to
 * .env.local so the app matches the bundled trail tiles.
 */
export const AREA = getArea(process.env.EXPO_PUBLIC_AREA);

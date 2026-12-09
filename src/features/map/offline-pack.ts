import type {
  LngLatBounds,
  OfflinePack,
  OfflinePackErrorListener,
  OfflinePackProgressListener,
  OfflinePackStatus,
} from '@maplibre/maplibre-react-native';
import { OfflineManager } from '@maplibre/maplibre-react-native';

import { AREA } from '@/features/map/area';
import { MAP_STYLE_URL, REGION_BOUNDS } from '@/features/map/constants';

/**
 * Base pack for the build's area: style, sprites, and font glyphs (so trail
 * names and one-way arrows render offline) plus base map tiles up to the
 * area's `baseMaxZoom` (11 for the three states, ~2,700 tiles; 14, full
 * detail, for a small area like Greater Portland, ~1,000 tiles). A pack is
 * kept only while its area and `version` match; bump `version` when the style
 * URL changes so installed apps replace their old pack.
 */
export const BASE_PACK = {
  name: 'base',
  version: 3,
  area: AREA.id,
  minZoom: 0,
  maxZoom: AREA.baseMaxZoom,
} as const;

// Base pack names used by earlier versions, deleted when found.
const LEGACY_BASE_PACK_NAMES = ['maine-base'];

function isBasePack(name: unknown) {
  return name === BASE_PACK.name || LEGACY_BASE_PACK_NAMES.includes(name as string);
}

function isCurrentBasePack(metadata: Record<string, unknown>) {
  return (
    metadata.name === BASE_PACK.name
    && metadata.version === BASE_PACK.version
    && metadata.area === BASE_PACK.area
  );
}

type Listeners = {
  onProgress: OfflinePackProgressListener;
  onError: OfflinePackErrorListener;
};

export function isPackComplete(status: OfflinePackStatus) {
  return status.state === 'complete' || status.percentage >= 100;
}

/**
 * Makes sure the current base pack exists and is downloading or done.
 * Deletes base packs from older versions, resumes an unfinished download,
 * and reports a finished pack straight to `onProgress`.
 */
export async function ensureBasePack({
  onProgress,
  onError,
}: Listeners): Promise<OfflinePack> {
  const packs = await OfflineManager.getPacks();
  const basePacks = packs.filter(p => isBasePack(p.metadata.name));
  const current = basePacks.find(p => isCurrentBasePack(p.metadata));

  for (const pack of basePacks) {
    if (pack !== current) {
      await OfflineManager.deletePack(pack.id);
    }
  }

  if (current) {
    await OfflineManager.addListener(current.id, onProgress, onError);
    const status = await current.status();
    if (isPackComplete(status)) {
      onProgress(current, status);
    }
    else {
      await current.resume();
    }
    return current;
  }

  return OfflineManager.createPack(
    {
      mapStyle: MAP_STYLE_URL,
      bounds: REGION_BOUNDS,
      minZoom: BASE_PACK.minZoom,
      maxZoom: BASE_PACK.maxZoom,
      metadata: {
        name: BASE_PACK.name,
        version: BASE_PACK.version,
        area: BASE_PACK.area,
      },
    },
    onProgress,
    onError,
  );
}

/**
 * "Save this area" packs: full-detail base map for the visible area.
 * OpenFreeMap vector tiles stop at z14 (MapLibre overzooms past it), so z14
 * already gives full detail. `maxTiles` keeps one area under roughly 50 MB.
 */
export const AREA_PACK = {
  name: 'area',
  minZoom: 12,
  maxZoom: 14,
  maxTiles: 2000,
} as const;

const MAX_MERCATOR_LAT = 85.0511;

function tileXY(lon: number, lat: number, zoom: number) {
  const n = 2 ** zoom;
  const clampedLat = Math.max(-MAX_MERCATOR_LAT, Math.min(MAX_MERCATOR_LAT, lat));
  const rad = (clampedLat * Math.PI) / 180;
  const x = Math.floor(((lon + 180) / 360) * n);
  const y = Math.floor(
    ((1 - Math.log(Math.tan(rad) + 1 / Math.cos(rad)) / Math.PI) / 2) * n,
  );
  return {
    x: Math.min(Math.max(x, 0), n - 1),
    y: Math.min(Math.max(y, 0), n - 1),
  };
}

/** Number of tiles covering `bounds` across a zoom range (one source). */
export function countTiles(
  [west, south, east, north]: LngLatBounds,
  minZoom: number,
  maxZoom: number,
) {
  let total = 0;
  for (let z = minZoom; z <= maxZoom; z++) {
    const topLeft = tileXY(west, north, z);
    const bottomRight = tileXY(east, south, z);
    total += (bottomRight.x - topLeft.x + 1) * (bottomRight.y - topLeft.y + 1);
  }
  return total;
}

/** Starts downloading full-detail base map tiles for `bounds`. */
export function saveAreaPack(
  bounds: LngLatBounds,
  { onProgress, onError }: Listeners,
): Promise<OfflinePack> {
  return OfflineManager.createPack(
    {
      mapStyle: MAP_STYLE_URL,
      bounds,
      minZoom: AREA_PACK.minZoom,
      maxZoom: AREA_PACK.maxZoom,
      metadata: { name: AREA_PACK.name, savedAt: new Date().toISOString() },
    },
    onProgress,
    onError,
  );
}

export type SavedArea = {
  id: string;
  bounds: LngLatBounds;
  savedAt: string | null;
  status: OfflinePackStatus;
};

/** Areas saved with "Save this area", newest first. */
export async function listSavedAreas(): Promise<SavedArea[]> {
  const packs = await OfflineManager.getPacks();
  const areas = await Promise.all(
    packs
      .filter(p => p.metadata.name === AREA_PACK.name)
      .map(async p => ({
        id: p.id,
        bounds: p.bounds,
        savedAt: typeof p.metadata.savedAt === 'string' ? p.metadata.savedAt : null,
        status: await p.status(),
      })),
  );
  return areas.sort((a, b) => (b.savedAt ?? '').localeCompare(a.savedAt ?? ''));
}

/** Deletes a saved area. Tiles still used by other packs are kept. */
export function deleteSavedArea(id: string) {
  return OfflineManager.deletePack(id);
}

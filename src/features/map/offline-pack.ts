import type {
  OfflinePack,
  OfflinePackErrorListener,
  OfflinePackProgressListener,
  OfflinePackStatus,
} from '@maplibre/maplibre-react-native';
import { OfflineManager } from '@maplibre/maplibre-react-native';

import { MAINE_BOUNDS, MAP_STYLE_URL } from '@/features/map/constants';

/**
 * Statewide base pack: style, sprites, and font glyphs (so trail names and
 * one-way arrows render offline) plus base map tiles up to zoom 11
 * (~2,600 tiles). Bump `version` when the style or zoom range changes so
 * installed apps replace their old pack.
 */
export const BASE_PACK = {
  name: 'maine-base',
  version: 1,
  minZoom: 0,
  maxZoom: 11,
} as const;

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
  const basePacks = packs.filter(p => p.metadata.name === BASE_PACK.name);
  const current = basePacks.find(
    p => p.metadata.version === BASE_PACK.version,
  );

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
      bounds: MAINE_BOUNDS,
      minZoom: BASE_PACK.minZoom,
      maxZoom: BASE_PACK.maxZoom,
      metadata: { name: BASE_PACK.name, version: BASE_PACK.version },
    },
    onProgress,
    onError,
  );
}

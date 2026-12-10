import type { AreaConfig } from '@/features/map/area';

/**
 * Where published areas are listed. tiles/publish-areas.sh uploads areas.json
 * and each area's trails file to this GitHub release. Override with
 * EXPO_PUBLIC_AREAS_URL (for example a local server while testing).
 */
export const AREAS_MANIFEST_URL
  = process.env.EXPO_PUBLIC_AREAS_URL
    || 'https://github.com/jonathan-gartland/MyTrails/releases/download/areas/areas.json';

/** An area in the manifest: its config plus the trails file to download. */
export type ManifestArea = AreaConfig & {
  /** Trails PMTiles file name, relative to the manifest URL. */
  file: string;
  bytes: number;
  /** When the trails file was built (ISO date); a newer one is an update. */
  builtAt: string;
};

export type AreasManifest = {
  version: 1;
  attribution: string;
  areas: ManifestArea[];
};

function isManifestArea(value: unknown): value is ManifestArea {
  const area = value as Partial<ManifestArea> | null;
  return (
    typeof area?.id === 'string'
    && typeof area.title === 'string'
    && typeof area.file === 'string'
    && typeof area.bytes === 'number'
    && typeof area.builtAt === 'string'
    && typeof area.zoom === 'number'
    && typeof area.baseMaxZoom === 'number'
    && (Array.isArray(area.bbox) || Boolean(area.circle))
  );
}

/** Checks a downloaded manifest; areas that don't parse are skipped. */
export function parseManifest(json: unknown): AreasManifest {
  const manifest = json as Partial<AreasManifest> | null;
  if (manifest?.version !== 1 || !Array.isArray(manifest.areas)) {
    throw new Error('Unrecognized areas list');
  }
  return {
    version: 1,
    attribution: manifest.attribution ?? '',
    areas: manifest.areas.filter(isManifestArea),
  };
}

/** URL of a file listed in the manifest (files sit next to areas.json). */
export function fileUrl(manifestUrl: string, file: string) {
  return manifestUrl.slice(0, manifestUrl.lastIndexOf('/') + 1) + encodeURIComponent(file);
}

export async function fetchManifest(url = AREAS_MANIFEST_URL): Promise<AreasManifest> {
  const response = await fetch(url, { headers: { 'Cache-Control': 'no-cache' } });
  if (!response.ok) {
    throw new Error(`Areas list unavailable (HTTP ${response.status})`);
  }
  return parseManifest(await response.json());
}

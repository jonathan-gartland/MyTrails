import type { ManifestArea } from '@/features/areas/manifest';
import { Directory, File, Paths } from 'expo-file-system';

import { fileUrl } from '@/features/areas/manifest';

/**
 * Downloaded areas live in <documents>/areas: <id>.pmtiles (trails) and
 * <id>.json (the manifest entry). selected.json remembers the area in use.
 */
function areasDir() {
  return new Directory(Paths.document, 'areas');
}

const SELECTED = 'selected.json';

export type InstalledArea = {
  entry: ManifestArea;
  /** file:// URI of the trails PMTiles. */
  tilesUri: string;
};

function tilesFile(id: string) {
  return new File(areasDir(), `${id}.pmtiles`);
}

function entryFile(id: string) {
  return new File(areasDir(), `${id}.json`);
}

export function listInstalled(): InstalledArea[] {
  const dir = areasDir();
  if (!dir.exists) {
    return [];
  }
  const installed: InstalledArea[] = [];
  for (const item of dir.list()) {
    if (!(item instanceof File) || !item.name.endsWith('.json') || item.name === SELECTED) {
      continue;
    }
    try {
      const entry = JSON.parse(item.textSync()) as ManifestArea;
      const tiles = tilesFile(entry.id);
      if (tiles.exists) {
        installed.push({ entry, tilesUri: tiles.uri });
      }
    }
    catch (error) {
      console.warn(`Skipping unreadable area ${item.name}`, error);
    }
  }
  return installed.sort((a, b) => a.entry.title.localeCompare(b.entry.title));
}

export function getInstalled(id: string): InstalledArea | undefined {
  return listInstalled().find(a => a.entry.id === id);
}

/**
 * Downloads an area's trails file and records its entry. The file downloads
 * to a temporary name first, so a failed download never replaces a working one.
 */
export async function installArea(
  entry: ManifestArea,
  manifestUrl: string,
  onProgress?: (fraction: number) => void,
): Promise<InstalledArea> {
  const dir = areasDir();
  dir.create({ intermediates: true, idempotent: true });

  const partial = new File(dir, `${entry.id}.pmtiles.part`);
  if (partial.exists) {
    partial.delete();
  }
  await File.downloadFileAsync(fileUrl(manifestUrl, entry.file), partial, {
    idempotent: true,
    onProgress: ({ bytesWritten, totalBytes }) => {
      onProgress?.(bytesWritten / (totalBytes > 0 ? totalBytes : entry.bytes));
    },
  });

  const tiles = tilesFile(entry.id);
  if (tiles.exists) {
    tiles.delete();
  }
  partial.move(tiles);
  entryFile(entry.id).write(JSON.stringify(entry));
  return { entry, tilesUri: tiles.uri };
}

export function removeArea(id: string) {
  for (const file of [tilesFile(id), entryFile(id)]) {
    if (file.exists) {
      file.delete();
    }
  }
}

/** The id of the downloaded area in use, or null for the built-in area. */
export function readSelectedId(): string | null {
  try {
    const file = new File(areasDir(), SELECTED);
    return file.exists ? (JSON.parse(file.textSync()).id ?? null) : null;
  }
  catch {
    return null;
  }
}

export function writeSelectedId(id: string | null) {
  const dir = areasDir();
  dir.create({ intermediates: true, idempotent: true });
  new File(dir, SELECTED).write(JSON.stringify({ id }));
}

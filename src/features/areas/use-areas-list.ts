import type { InstalledArea } from '@/features/areas/area-storage';
import type { AreasManifest, ManifestArea } from '@/features/areas/manifest';
import * as React from 'react';

import { installArea, listInstalled, removeArea } from '@/features/areas/area-storage';
import { AREAS_MANIFEST_URL, fetchManifest } from '@/features/areas/manifest';

export type ManifestState
  = | { status: 'loading' }
    | { status: 'ready'; manifest: AreasManifest }
    | { status: 'error'; message: string };

/** One row on the areas screen: published, downloaded, or both. */
export type AreaRow = {
  id: string;
  title: string;
  published?: ManifestArea;
  installed?: InstalledArea;
  /** The published file is newer than the downloaded one. */
  hasUpdate: boolean;
};

export function mergeRows(published: ManifestArea[], installed: InstalledArea[]): AreaRow[] {
  const rows = new Map<string, AreaRow>();
  for (const entry of published) {
    rows.set(entry.id, { id: entry.id, title: entry.title, published: entry, hasUpdate: false });
  }
  for (const item of installed) {
    const row = rows.get(item.entry.id);
    if (row) {
      row.installed = item;
      row.hasUpdate = row.published!.builtAt > item.entry.builtAt;
    }
    else {
      rows.set(item.entry.id, {
        id: item.entry.id,
        title: item.entry.title,
        installed: item,
        hasUpdate: false,
      });
    }
  }
  return [...rows.values()].sort((a, b) => a.title.localeCompare(b.title));
}

/**
 * Published areas (fetched) merged with downloaded ones (on the device), plus
 * download and delete actions. Works offline: downloaded areas still list.
 */
export function useAreasList() {
  const [manifest, setManifest] = React.useState<ManifestState>({ status: 'loading' });
  const [installed, setInstalled] = React.useState(listInstalled);
  const [progress, setProgress] = React.useState<Record<string, number>>({});
  const [failed, setFailed] = React.useState<Record<string, string>>({});

  React.useEffect(() => {
    fetchManifest()
      .then((result): ManifestState => ({ status: 'ready', manifest: result }))
      .catch((error: unknown): ManifestState => ({ status: 'error', message: String(error) }))
      .then(setManifest);
  }, []);

  const download = React.useCallback(async (entry: ManifestArea) => {
    setFailed(({ [entry.id]: _, ...rest }) => rest);
    setProgress(p => ({ ...p, [entry.id]: 0 }));
    try {
      const result = await installArea(entry, AREAS_MANIFEST_URL, (fraction) => {
        setProgress(p => ({ ...p, [entry.id]: fraction }));
      });
      setInstalled(listInstalled());
      return result;
    }
    catch (error) {
      console.warn(`Download of ${entry.id} failed`, error);
      setFailed(f => ({ ...f, [entry.id]: 'Download failed. Check your connection and try again.' }));
      return null;
    }
    finally {
      setProgress(({ [entry.id]: _, ...rest }) => rest);
    }
  }, []);

  const remove = React.useCallback((id: string) => {
    removeArea(id);
    setInstalled(listInstalled());
  }, []);

  const published = manifest.status === 'ready' ? manifest.manifest.areas : [];
  return {
    manifest,
    rows: mergeRows(published, installed),
    progress,
    failed,
    download,
    remove,
  };
}

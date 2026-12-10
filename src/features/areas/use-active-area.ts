import type { InstalledArea } from '@/features/areas/area-storage';
import type { Area } from '@/features/map/area';
import { create } from 'zustand';

import { getInstalled, readSelectedId, writeSelectedId } from '@/features/areas/area-storage';
import { AREA, resolveArea } from '@/features/map/area';
import { createSelectors } from '@/lib/utils';

type ActiveArea = {
  area: Area;
  /**
   * file:// URI of a downloaded area's trails, or null for the trails built
   * into the app (assets/maps/trails.pmtiles).
   */
  tilesUri: string | null;
};

type ActiveAreaState = ActiveArea & {
  /** Use a downloaded area, or null for the built-in one; remembered across launches. */
  select: (installed: InstalledArea | null) => void;
};

const BUILT_IN: ActiveArea = { area: AREA, tilesUri: null };

function fromInstalled(installed: InstalledArea): ActiveArea {
  return { area: resolveArea(installed.entry), tilesUri: installed.tilesUri };
}

/** The area picked last time, if it's still downloaded; otherwise built-in. */
function initialArea(): ActiveArea {
  try {
    const id = readSelectedId();
    const installed = id ? getInstalled(id) : undefined;
    return installed ? fromInstalled(installed) : BUILT_IN;
  }
  catch (error) {
    console.warn('Could not read the selected area', error);
    return BUILT_IN;
  }
}

const _useActiveArea = create<ActiveAreaState>(set => ({
  ...initialArea(),
  select: (installed) => {
    writeSelectedId(installed?.entry.id ?? null);
    set(installed ? fromInstalled(installed) : BUILT_IN);
  },
}));

/** The map area in use: the built-in one or a downloaded area. */
export const useActiveArea = createSelectors(_useActiveArea);

export const BUILT_IN_AREA = AREA;

import type { OfflinePackStatus } from '@maplibre/maplibre-react-native';
import { OfflineManager } from '@maplibre/maplibre-react-native';

import { getArea } from '@/features/map/area';
import { MAP_STYLE_URL } from '@/features/map/constants';
import {
  AREA_PACK,
  BASE_PACK,
  countTiles,
  deleteSavedArea,
  ensureBasePack,
  isPackComplete,
  listSavedAreas,
  saveAreaPack,
} from '@/features/map/offline-pack';

jest.mock('@maplibre/maplibre-react-native', () => ({
  OfflineManager: {
    getPacks: jest.fn(),
    deletePack: jest.fn(),
    addListener: jest.fn(),
    createPack: jest.fn(),
  },
}));

const manager = jest.mocked(OfflineManager);

// The three-state area: its bounds give the tile counts below.
const TEST_AREA = getArea('me-nh-ma');

function status(overrides: Partial<OfflinePackStatus> = {}): OfflinePackStatus {
  return {
    id: 'pack',
    state: 'active',
    percentage: 40,
    completedResourceCount: 0,
    completedResourceSize: 0,
    completedTileCount: 0,
    completedTileSize: 0,
    requiredResourceCount: 0,
    ...overrides,
  };
}

// A base pack for the current area and version unless `metadata` says otherwise.
function fakePack(
  id: string,
  packStatus: OfflinePackStatus,
  metadata: Record<string, unknown> = {},
) {
  return {
    id,
    metadata: {
      name: BASE_PACK.name,
      version: BASE_PACK.version,
      area: TEST_AREA.id,
      ...metadata,
    },
    bounds: TEST_AREA.bbox,
    status: jest.fn().mockResolvedValue(packStatus),
    resume: jest.fn().mockResolvedValue(undefined),
    pause: jest.fn(),
  };
}

const listeners = () => ({ onProgress: jest.fn(), onError: jest.fn() });

beforeEach(() => {
  jest.clearAllMocks();
});

describe('ensureBasePack', () => {
  it('creates the base pack when none exists', async () => {
    manager.getPacks.mockResolvedValue([]);
    const l = listeners();

    await ensureBasePack(TEST_AREA, l);

    expect(manager.createPack).toHaveBeenCalledWith(
      {
        mapStyle: MAP_STYLE_URL,
        bounds: TEST_AREA.bbox,
        minZoom: BASE_PACK.minZoom,
        maxZoom: TEST_AREA.baseMaxZoom,
        metadata: {
          name: BASE_PACK.name,
          version: BASE_PACK.version,
          area: TEST_AREA.id,
        },
      },
      l.onProgress,
      l.onError,
    );
  });

  it('resumes an unfinished pack instead of creating a new one', async () => {
    const pack = fakePack('current', status());
    manager.getPacks.mockResolvedValue([pack as never]);
    const l = listeners();

    const result = await ensureBasePack(TEST_AREA, l);

    expect(result).toBe(pack);
    expect(manager.addListener).toHaveBeenCalledWith('current', l.onProgress, l.onError);
    expect(pack.resume).toHaveBeenCalled();
    expect(manager.createPack).not.toHaveBeenCalled();
  });

  it('reports a finished pack without resuming it', async () => {
    const done = status({ state: 'complete', percentage: 100 });
    const pack = fakePack('current', done);
    manager.getPacks.mockResolvedValue([pack as never]);
    const l = listeners();

    await ensureBasePack(TEST_AREA, l);

    expect(pack.resume).not.toHaveBeenCalled();
    expect(l.onProgress).toHaveBeenCalledWith(pack, done);
  });

  it('replaces packs from an older version', async () => {
    const old = fakePack('old', status(), { version: BASE_PACK.version - 1 });
    manager.getPacks.mockResolvedValue([old as never]);

    await ensureBasePack(TEST_AREA, listeners());

    expect(manager.deletePack).toHaveBeenCalledWith('old');
    expect(manager.createPack).toHaveBeenCalled();
  });

  it('replaces a pack built for another area', async () => {
    const other = fakePack('other', status(), { area: 'somewhere-else' });
    manager.getPacks.mockResolvedValue([other as never]);

    await ensureBasePack(TEST_AREA, listeners());

    expect(manager.deletePack).toHaveBeenCalledWith('other');
    expect(manager.createPack).toHaveBeenCalled();
  });

  it('deletes the Maine-only pack from earlier versions', async () => {
    const legacy = fakePack('legacy', status(), { name: 'maine-base', version: 2, area: undefined });
    manager.getPacks.mockResolvedValue([legacy as never]);

    await ensureBasePack(TEST_AREA, listeners());

    expect(manager.deletePack).toHaveBeenCalledWith('legacy');
  });
});

describe('isPackComplete', () => {
  it('is true when the state is complete or progress reaches 100%', () => {
    expect(isPackComplete(status({ state: 'complete' }))).toBe(true);
    expect(isPackComplete(status({ state: 'inactive', percentage: 100 }))).toBe(true);
    expect(isPackComplete(status({ state: 'active', percentage: 99.9 }))).toBe(false);
  });
});

describe('countTiles', () => {
  it('counts tiles across a zoom range', () => {
    // Same figures as the Python estimate used to size the base pack.
    expect(countTiles(TEST_AREA.bbox, 0, 14)).toBe(160783);
    expect(countTiles(TEST_AREA.bbox, 11, 11)).toBe(1989);
  });

  it('counts a single tile for a tiny area', () => {
    expect(countTiles([-70.001, 44.0, -70.0, 44.001], 12, 12)).toBe(1);
  });
});

describe('saveAreaPack', () => {
  it('creates a detail pack for the given bounds', async () => {
    const bounds: [number, number, number, number] = [-70.3, 43.6, -70.2, 43.7];
    const l = listeners();

    await saveAreaPack(bounds, l);

    expect(manager.createPack).toHaveBeenCalledWith(
      expect.objectContaining({
        mapStyle: MAP_STYLE_URL,
        bounds,
        minZoom: AREA_PACK.minZoom,
        maxZoom: AREA_PACK.maxZoom,
        metadata: expect.objectContaining({ name: AREA_PACK.name }),
      }),
      l.onProgress,
      l.onError,
    );
  });
});

describe('listSavedAreas', () => {
  it('returns only saved areas, newest first, with their status', async () => {
    const done = status({ state: 'complete', percentage: 100 });
    const area = (id: string, savedAt: string) => ({
      id,
      metadata: { name: AREA_PACK.name, savedAt },
      bounds: TEST_AREA.bbox,
      status: jest.fn().mockResolvedValue(done),
    });
    const base = fakePack('base', done);
    manager.getPacks.mockResolvedValue([
      area('older', '2026-12-01T10:00:00.000Z'),
      base,
      area('newer', '2026-12-08T10:00:00.000Z'),
    ] as never);

    const areas = await listSavedAreas();

    expect(areas.map(a => a.id)).toEqual(['newer', 'older']);
    expect(areas[0]).toMatchObject({ savedAt: '2026-12-08T10:00:00.000Z', status: done });
  });
});

describe('deleteSavedArea', () => {
  it('deletes the pack', async () => {
    await deleteSavedArea('area-1');
    expect(manager.deletePack).toHaveBeenCalledWith('area-1');
  });
});

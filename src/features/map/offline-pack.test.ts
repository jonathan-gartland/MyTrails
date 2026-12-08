import type { OfflinePackStatus } from '@maplibre/maplibre-react-native';
import { OfflineManager } from '@maplibre/maplibre-react-native';

import { MAINE_BOUNDS, MAP_STYLE_URL } from '@/features/map/constants';
import {
  BASE_PACK,
  ensureBasePack,
  isPackComplete,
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

function fakePack(id: string, version: number, packStatus: OfflinePackStatus) {
  return {
    id,
    metadata: { name: BASE_PACK.name, version },
    bounds: MAINE_BOUNDS,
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
  it('creates the Maine pack when none exists', async () => {
    manager.getPacks.mockResolvedValue([]);
    const l = listeners();

    await ensureBasePack(l);

    expect(manager.createPack).toHaveBeenCalledWith(
      {
        mapStyle: MAP_STYLE_URL,
        bounds: MAINE_BOUNDS,
        minZoom: BASE_PACK.minZoom,
        maxZoom: BASE_PACK.maxZoom,
        metadata: { name: BASE_PACK.name, version: BASE_PACK.version },
      },
      l.onProgress,
      l.onError,
    );
  });

  it('resumes an unfinished pack instead of creating a new one', async () => {
    const pack = fakePack('current', BASE_PACK.version, status());
    manager.getPacks.mockResolvedValue([pack as never]);
    const l = listeners();

    const result = await ensureBasePack(l);

    expect(result).toBe(pack);
    expect(manager.addListener).toHaveBeenCalledWith('current', l.onProgress, l.onError);
    expect(pack.resume).toHaveBeenCalled();
    expect(manager.createPack).not.toHaveBeenCalled();
  });

  it('reports a finished pack without resuming it', async () => {
    const done = status({ state: 'complete', percentage: 100 });
    const pack = fakePack('current', BASE_PACK.version, done);
    manager.getPacks.mockResolvedValue([pack as never]);
    const l = listeners();

    await ensureBasePack(l);

    expect(pack.resume).not.toHaveBeenCalled();
    expect(l.onProgress).toHaveBeenCalledWith(pack, done);
  });

  it('replaces packs from an older version', async () => {
    const old = fakePack('old', BASE_PACK.version - 1, status());
    manager.getPacks.mockResolvedValue([old as never]);

    await ensureBasePack(listeners());

    expect(manager.deletePack).toHaveBeenCalledWith('old');
    expect(manager.createPack).toHaveBeenCalled();
  });
});

describe('isPackComplete', () => {
  it('is true when the state is complete or progress reaches 100%', () => {
    expect(isPackComplete(status({ state: 'complete' }))).toBe(true);
    expect(isPackComplete(status({ state: 'inactive', percentage: 100 }))).toBe(true);
    expect(isPackComplete(status({ state: 'active', percentage: 99.9 }))).toBe(false);
  });
});

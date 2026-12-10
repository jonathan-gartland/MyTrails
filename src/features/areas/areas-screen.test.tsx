import type { InstalledArea } from '@/features/areas/area-storage';
import type { ManifestArea } from '@/features/areas/manifest';
import * as React from 'react';
import { Alert } from 'react-native';

import { installArea, listInstalled, removeArea } from '@/features/areas/area-storage';
import { AreasScreen } from '@/features/areas/areas-screen';
import { fetchManifest } from '@/features/areas/manifest';
import { useActiveArea } from '@/features/areas/use-active-area';
import { mergeRows } from '@/features/areas/use-areas-list';
import { useMapFocus } from '@/features/map/use-map-focus';
import { cleanup, screen, setup, waitFor } from '@/lib/test-utils';

const mockBack = jest.fn();

jest.mock('expo-router', () => ({
  // eslint-disable-next-line react/no-unnecessary-use-prefix
  useRouter: () => ({ back: mockBack }),
}));
jest.mock('@maplibre/maplibre-react-native', () => ({ OfflineManager: {} }));
jest.mock('@/features/areas/area-storage', () => ({
  listInstalled: jest.fn(() => []),
  getInstalled: jest.fn(),
  installArea: jest.fn(),
  removeArea: jest.fn(),
  readSelectedId: jest.fn(() => null),
  writeSelectedId: jest.fn(),
}));
jest.mock('@/features/areas/manifest', () => ({
  ...jest.requireActual('@/features/areas/manifest'),
  fetchManifest: jest.fn(),
}));

const KINGDOM: ManifestArea = {
  id: 'kingdom-trails',
  title: 'Kingdom Trails (East Burke, VT)',
  sources: ['vermont'],
  circle: { center: [-71.9476, 44.5895], radiusMiles: 10 },
  zoom: 10.95,
  baseMaxZoom: 14,
  file: 'trails-kingdom-trails.pmtiles',
  bytes: 365 * 1024,
  builtAt: '2026-12-09T13:10:00Z',
};
const KINGDOM_INSTALLED: InstalledArea = { entry: KINGDOM, tilesUri: 'file:///areas/kingdom-trails.pmtiles' };

const mockedFetch = jest.mocked(fetchManifest);
const mockedInstall = jest.mocked(installArea);
const mockedList = jest.mocked(listInstalled);

beforeEach(() => {
  jest.clearAllMocks();
  mockedList.mockReturnValue([]);
  useActiveArea.getState().select(null);
  useMapFocus.getState().clear();
});

afterEach(cleanup);

describe('mergeRows', () => {
  it('marks a newer published file as an update', () => {
    const old = { ...KINGDOM_INSTALLED, entry: { ...KINGDOM, builtAt: '2026-01-01T00:00:00Z' } };
    expect(mergeRows([KINGDOM], [old])[0].hasUpdate).toBe(true);
    expect(mergeRows([KINGDOM], [KINGDOM_INSTALLED])[0].hasUpdate).toBe(false);
  });

  it('keeps downloaded areas that are no longer published', () => {
    expect(mergeRows([], [KINGDOM_INSTALLED]).map(r => r.id)).toEqual(['kingdom-trails']);
  });
});

describe('areasScreen', () => {
  it('lists published areas with their size', async () => {
    mockedFetch.mockResolvedValue({ version: 1, attribution: 'OSM', areas: [KINGDOM] });
    setup(<AreasScreen />);

    expect(await screen.findByText('Kingdom Trails (East Burke, VT)')).toBeOnTheScreen();
    expect(screen.getByText('365 KB · Not downloaded')).toBeOnTheScreen();
    expect(screen.getByText('Built into the app · In use')).toBeOnTheScreen();
  });

  it('downloads an area, switches to it, and flies the map there', async () => {
    mockedFetch.mockResolvedValue({ version: 1, attribution: 'OSM', areas: [KINGDOM] });
    mockedInstall.mockResolvedValue(KINGDOM_INSTALLED);
    const { user } = setup(<AreasScreen />);

    await user.press(await screen.findByText('Download'));

    await waitFor(() => expect(mockBack).toHaveBeenCalled());
    expect(mockedInstall).toHaveBeenCalledWith(KINGDOM, expect.any(String), expect.any(Function));
    expect(useActiveArea.getState().area.id).toBe('kingdom-trails');
    expect(useActiveArea.getState().tilesUri).toBe(KINGDOM_INSTALLED.tilesUri);
    expect(useMapFocus.getState().bounds).toEqual(useActiveArea.getState().area.bbox);
  });

  it('still lists downloaded areas when offline', async () => {
    mockedFetch.mockRejectedValue(new Error('offline'));
    mockedList.mockReturnValue([KINGDOM_INSTALLED]);
    setup(<AreasScreen />);

    expect(await screen.findByText(/Can.t reach the areas list/)).toBeOnTheScreen();
    expect(screen.getByText('Kingdom Trails (East Burke, VT)')).toBeOnTheScreen();
    expect(screen.getByText('Use')).toBeOnTheScreen();
  });

  it('switches back to the built-in area when the area in use is deleted', async () => {
    mockedFetch.mockResolvedValue({ version: 1, attribution: 'OSM', areas: [KINGDOM] });
    mockedList.mockReturnValue([KINGDOM_INSTALLED]);
    useActiveArea.getState().select(KINGDOM_INSTALLED);
    const alert = jest.spyOn(Alert, 'alert');
    const { user } = setup(<AreasScreen />);

    await user.press(await screen.findByText('Delete'));
    alert.mock.calls[0][2]!.find(b => b.style === 'destructive')!.onPress!();

    expect(removeArea).toHaveBeenCalledWith('kingdom-trails');
    expect(useActiveArea.getState().tilesUri).toBeNull();
  });
});

import type { SavedArea } from '@/features/map/offline-pack';
import * as React from 'react';
import { Alert } from 'react-native';

import { deleteSavedArea, listSavedAreas } from '@/features/map/offline-pack';
import { SavedAreasScreen } from '@/features/map/saved-areas-screen';
import { useMapFocus } from '@/features/map/use-map-focus';
import { cleanup, screen, setup, waitFor } from '@/lib/test-utils';

const mockBack = jest.fn();

jest.mock('expo-router', () => ({
  // Mocks must keep expo-router's hook names.
  // eslint-disable-next-line react/no-unnecessary-use-prefix
  useRouter: () => ({ back: mockBack }),
  // Run the focus callback like a mount effect.
  useFocusEffect: (effect: () => void) =>
    jest.requireActual('react').useEffect(effect, [effect]),
}));

jest.mock('@maplibre/maplibre-react-native', () => ({ OfflineManager: {} }));

jest.mock('@/features/map/offline-pack', () => ({
  ...jest.requireActual('@/features/map/offline-pack'),
  listSavedAreas: jest.fn(),
  deleteSavedArea: jest.fn(),
}));

const mockedList = jest.mocked(listSavedAreas);
const mockedDelete = jest.mocked(deleteSavedArea);

const AREA: SavedArea = {
  id: 'area-1',
  bounds: [-70.1, 44.95, -70.0, 45.05],
  savedAt: '2026-12-08T19:15:00.000Z',
  status: {
    id: 'area-1',
    state: 'complete',
    percentage: 100,
    completedResourceCount: 10,
    completedResourceSize: 12.4 * 1024 * 1024,
    completedTileCount: 10,
    completedTileSize: 0,
    requiredResourceCount: 10,
  },
};

beforeEach(() => {
  jest.clearAllMocks();
  useMapFocus.getState().clear();
});

afterEach(cleanup);

describe('savedAreasScreen', () => {
  it('explains how to save an area when there are none', async () => {
    mockedList.mockResolvedValue([]);
    setup(<SavedAreasScreen />);

    expect(await screen.findByText(/No saved areas yet/)).toBeOnTheScreen();
  });

  it('lists saved areas with size and status', async () => {
    mockedList.mockResolvedValue([AREA]);
    setup(<SavedAreasScreen />);

    expect(await screen.findByText('7.9 × 11 km · 12.4 MB · Ready offline')).toBeOnTheScreen();
  });

  it('shows an area on the map and goes back', async () => {
    mockedList.mockResolvedValue([AREA]);
    const { user } = setup(<SavedAreasScreen />);

    await user.press(await screen.findByText('Show on map'));

    expect(useMapFocus.getState().bounds).toEqual(AREA.bounds);
    expect(mockBack).toHaveBeenCalled();
  });

  it('deletes an area after confirming and reloads the list', async () => {
    mockedList.mockResolvedValueOnce([AREA]).mockResolvedValueOnce([]);
    mockedDelete.mockResolvedValue(undefined);
    const alert = jest.spyOn(Alert, 'alert');
    const { user } = setup(<SavedAreasScreen />);

    await user.press(await screen.findByText('Delete'));
    const buttons = alert.mock.calls[0][2]!;
    buttons.find(b => b.style === 'destructive')!.onPress!();

    await waitFor(() => expect(mockedDelete).toHaveBeenCalledWith('area-1'));
    expect(await screen.findByText(/No saved areas yet/)).toBeOnTheScreen();
  });
});

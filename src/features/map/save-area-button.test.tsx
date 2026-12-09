import type { LngLatBounds } from '@maplibre/maplibre-react-native';
import * as React from 'react';

import { SaveAreaButton } from '@/features/map/save-area-button';
import { cleanup, render, screen, setup } from '@/lib/test-utils';

jest.mock('@maplibre/maplibre-react-native', () => ({ OfflineManager: {} }));

afterEach(cleanup);

// About a trail system's worth of map at zoom 13: well under the tile limit.
const SMALL: LngLatBounds = [-70.3, 43.6, -70.2, 43.7];
// All of Maine (still far over the limit for one area): far over the limit at zoom 12-14.
const LARGE: LngLatBounds = [-71.16, 42.97, -66.9, 47.46];

describe('saveAreaButton', () => {
  it('saves the visible bounds when the area is small enough', async () => {
    const onSave = jest.fn();
    const { user } = setup(
      <SaveAreaButton bounds={SMALL} state={{ status: 'idle' }} onSave={onSave} />,
    );

    expect(screen.getByText('Save this area')).toBeOnTheScreen();
    await user.press(screen.getByTestId('save-area-button'));
    expect(onSave).toHaveBeenCalledWith(SMALL);
  });

  it('asks to zoom in and is disabled when the area is too large', () => {
    render(
      <SaveAreaButton bounds={LARGE} state={{ status: 'idle' }} onSave={jest.fn()} />,
    );

    expect(screen.getByText('Zoom in to save this area')).toBeOnTheScreen();
    expect(screen.getByTestId('save-area-button')).toBeDisabled();
  });

  it('is disabled while saving', () => {
    render(
      <SaveAreaButton
        bounds={SMALL}
        state={{ status: 'saving', percentage: 10 }}
        onSave={jest.fn()}
      />,
    );

    expect(screen.getByText('Saving this area…')).toBeOnTheScreen();
    expect(screen.getByTestId('save-area-button')).toBeDisabled();
  });

  it('is disabled before the map reports its bounds', () => {
    render(<SaveAreaButton bounds={null} state={{ status: 'idle' }} onSave={jest.fn()} />);

    expect(screen.getByTestId('save-area-button')).toBeDisabled();
  });
});

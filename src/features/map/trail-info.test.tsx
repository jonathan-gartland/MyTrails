import type { PickedTrail } from '@/features/map/trail-picker';
import * as React from 'react';
import { Linking, Share } from 'react-native';

import { TrailInfoPanel } from '@/features/map/trail-info';
import { csvRow, pickTrails } from '@/features/map/trail-picker';
import { cleanup, screen, setup } from '@/lib/test-utils';

jest.mock('@maplibre/maplibre-react-native', () => ({}));

afterEach(cleanup);

function feature(properties: Record<string, unknown>): GeoJSON.Feature {
  return {
    type: 'Feature',
    geometry: { type: 'LineString', coordinates: [] },
    properties,
  };
}

describe('pickTrails', () => {
  it('keeps one entry per OSM way, in query order', () => {
    const trails = pickTrails([
      feature({ osm_id: 11, name: 'Bluff', highway: 'footway' }),
      feature({ osm_id: 11, name: 'Bluff', highway: 'footway' }),
      feature({ osm_id: 22, highway: 'path', bike: 1 }),
    ]);

    expect(trails).toEqual([
      { osmId: 11, name: 'Bluff', nameFrom: undefined, highway: 'footway', bike: false },
      { osmId: 22, name: undefined, nameFrom: undefined, highway: 'path', bike: true },
    ]);
  });

  it('skips features without an OSM id and caps the list at three', () => {
    const trails = pickTrails([
      feature({ name: 'no id' }),
      ...[1, 2, 3, 4].map(id => feature({ osm_id: id })),
    ]);

    expect(trails.map(t => t.osmId)).toEqual([1, 2, 3]);
  });
});

describe('csvRow', () => {
  it('leaves the name blank to fill in and records the OSM name', () => {
    expect(csvRow({ osmId: 5, name: 'Old, Road', bike: false })).toBe('5,,"Old, Road",map');
  });

  it('does not treat a name from a route or the local CSV as the OSM name', () => {
    expect(csvRow({ osmId: 6, name: 'Route', nameFrom: 'route', bike: true })).toBe('6,,,map');
  });
});

describe('trailInfoPanel', () => {
  const TRAIL: PickedTrail = { osmId: 144660497, highway: 'path', bike: true };

  it('shows the way id and shares a CSV row', async () => {
    const share = jest.spyOn(Share, 'share').mockResolvedValue({ action: 'sharedAction' });
    const { user } = setup(<TrailInfoPanel trails={[TRAIL]} top={0} onClose={jest.fn()} />);

    expect(screen.getByText('Unnamed')).toBeOnTheScreen();
    expect(screen.getByText('OSM way 144660497 · bike path')).toBeOnTheScreen();

    await user.press(screen.getByText('Share row'));
    expect(share).toHaveBeenCalledWith({ message: '144660497,,,map' });
  });

  it('opens the way on openstreetmap.org', async () => {
    const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(true);
    const { user } = setup(<TrailInfoPanel trails={[TRAIL]} top={0} onClose={jest.fn()} />);

    await user.press(screen.getByText('Open in OSM'));
    expect(open).toHaveBeenCalledWith('https://www.openstreetmap.org/way/144660497');
  });

  it('explains what to do when no trail was hit', () => {
    setup(<TrailInfoPanel trails={[]} top={0} onClose={jest.fn()} />);

    expect(screen.getByText(/No trail here/)).toBeOnTheScreen();
  });
});

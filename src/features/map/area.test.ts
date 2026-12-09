import type { LngLat } from '@maplibre/maplibre-react-native';

import * as fs from 'node:fs';
import * as path from 'node:path';

import { AREAS, circleBounds, DEFAULT_AREA_ID, getArea } from '@/features/map/area';
import { countTiles } from '@/features/map/offline-pack';

jest.mock('@maplibre/maplibre-react-native', () => ({ OfflineManager: {} }));

function milesBetween([lon1, lat1]: LngLat, [lon2, lat2]: LngLat) {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const a
    = Math.sin(toRad(lat2 - lat1) / 2) ** 2
      + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(toRad(lon2 - lon1) / 2) ** 2;
  return 2 * 3958.8 * Math.asin(Math.sqrt(a));
}

describe('getArea', () => {
  it('uses the default area when none is set', () => {
    expect(getArea(undefined).id).toBe(DEFAULT_AREA_ID);
    expect(getArea('').id).toBe(DEFAULT_AREA_ID);
  });

  it('rejects an unknown area', () => {
    expect(() => getArea('atlantis')).toThrow(/Unknown map area "atlantis"/);
  });

  it('resolves every area config to bounds that contain its center', () => {
    for (const id of Object.keys(AREAS)) {
      const { bbox, center } = getArea(id);
      const [west, south, east, north] = bbox;
      expect(west).toBeLessThan(center[0]);
      expect(east).toBeGreaterThan(center[0]);
      expect(south).toBeLessThan(center[1]);
      expect(north).toBeGreaterThan(center[1]);
    }
  });
});

describe('greater Portland', () => {
  const area = getArea('greater-portland');
  const radius = area.circle!.radiusMiles;

  it.each<[string, LngLat]>([
    ['Bradbury Mountain', [-70.18, 43.901]],
    ['Windham', [-70.4215, 43.8007]],
    ['South Windham', [-70.4245, 43.7365]],
    ['Gorham', [-70.4442, 43.6795]],
    ['Saco', [-70.4428, 43.5009]],
    ['Freeport', [-70.1031, 43.857]],
  ])('includes %s', (_name, place) => {
    expect(milesBetween(area.center, place)).toBeLessThan(radius);
  });

  it('starts the camera at the East End and saves full detail offline', () => {
    expect(area.center).toEqual([-70.241, 43.6625]);
    expect(area.baseMaxZoom).toBe(14);
  });
});

describe('circleBounds', () => {
  it('spans the radius in every direction', () => {
    const center: LngLat = [-70.241, 43.6625];
    const [west, south, east, north] = circleBounds(center, 18);

    expect(milesBetween(center, [center[0], north])).toBeCloseTo(18, 0);
    expect(milesBetween(center, [center[0], south])).toBeCloseTo(18, 0);
    expect(milesBetween(center, [east, center[1]])).toBeCloseTo(18, 0);
    expect(milesBetween(center, [west, center[1]])).toBeCloseTo(18, 0);
  });
});

describe('area configs', () => {
  const dir = path.join(__dirname, 'areas');
  const files = fs
    .readdirSync(dir)
    .filter(f => f.endsWith('.json') && f !== 'area.schema.json');

  it('registers every config file in area.ts under its own id', () => {
    const ids = files.map(f => f.replace(/\.json$/, ''));
    expect(Object.keys(AREAS).sort()).toEqual(ids.sort());
    for (const id of ids) {
      expect(AREAS[id].id).toBe(id);
    }
  });

  it.each(Object.keys(AREAS))('%s has sources, a shape, and a base map of sensible size', (id) => {
    const area = getArea(id);
    expect(area.sources.length).toBeGreaterThan(0);
    expect(Boolean(area.circle) || Boolean(AREAS[id].bbox)).toBe(true);
    expect(area.baseMaxZoom).toBeLessThanOrEqual(14);
    expect(countTiles(area.bbox, 0, area.baseMaxZoom)).toBeLessThan(6000);
  });
});

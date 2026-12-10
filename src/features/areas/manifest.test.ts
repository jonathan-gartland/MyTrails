import { fileUrl, parseManifest } from '@/features/areas/manifest';

jest.mock('@maplibre/maplibre-react-native', () => ({}));

const PORTLAND = {
  id: 'greater-portland',
  title: 'Greater Portland',
  sources: ['maine'],
  circle: { center: [-70.241, 43.6625], radiusMiles: 18 },
  zoom: 10.1,
  baseMaxZoom: 14,
  file: 'trails-greater-portland.pmtiles',
  bytes: 1_600_000,
  builtAt: '2026-12-09T12:32:00Z',
};

describe('parseManifest', () => {
  it('keeps well-formed areas and skips broken ones', () => {
    const manifest = parseManifest({
      version: 1,
      attribution: '© OpenStreetMap contributors',
      areas: [PORTLAND, { id: 'broken', title: 'No file' }],
    });

    expect(manifest.areas.map(a => a.id)).toEqual(['greater-portland']);
    expect(manifest.attribution).toBe('© OpenStreetMap contributors');
  });

  it('rejects an unknown format', () => {
    expect(() => parseManifest({ version: 2, areas: [] })).toThrow(/Unrecognized/);
    expect(() => parseManifest(null)).toThrow(/Unrecognized/);
  });
});

describe('fileUrl', () => {
  it('resolves files next to the manifest', () => {
    expect(fileUrl('https://example.com/releases/download/areas/areas.json', 'trails-x.pmtiles'))
      .toBe('https://example.com/releases/download/areas/trails-x.pmtiles');
  });
});

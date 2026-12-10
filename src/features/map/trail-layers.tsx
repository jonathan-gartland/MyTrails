import type {
  FilterSpecification,
  LayerProps,
  LineLayerSpecification,
} from '@maplibre/maplibre-react-native';
import { Layer, VectorSource } from '@maplibre/maplibre-react-native';
import * as React from 'react';

import { useActiveArea } from '@/features/areas/use-active-area';
import { useTrailsTilesUrl } from '@/features/map/use-trails-tiles-url';

// Fonts must exist on the base style's glyph server (OpenFreeMap: Noto Sans).
const FONT_REGULAR = ['Noto Sans Regular'];
const FONT_BOLD = ['Noto Sans Bold'];

const COLORS = {
  path: '#c2410c',
  cycleway: '#1d4ed8',
  track: '#7c5a2b',
  bike: '#15803d',
  bikeLabel: '#14532d',
  casing: '#ffffff',
  label: '#3b1d0a',
  junction: '#b91c1c',
};

type LineWidth = NonNullable<LineLayerSpecification['paint']>['line-width'];

const LINE_WIDTH: LineWidth = [
  'interpolate',
  ['linear'],
  ['zoom'],
  8,
  0.6,
  12,
  1.5,
  16,
  4,
];

const CASING_WIDTH: LineWidth = [
  'interpolate',
  ['linear'],
  ['zoom'],
  8,
  1.6,
  12,
  3,
  16,
  7,
];

// Ways meant for bikes (mtb:scale, bicycle=designated/yes, bike routes);
// bike=1 is set by tiles/add-route-info.py.
const IS_BIKE: FilterSpecification = ['==', ['get', 'bike'], 1];

const IS_TRACK: FilterSpecification = ['==', ['get', 'highway'], 'track'];
const NOT_TRACK: FilterSpecification = ['!=', ['get', 'highway'], 'track'];

// One-way for bikes: oneway:bicycle=yes, or oneway=yes unless bikes are exempt.
const IS_ONEWAY_FOR_BIKES: FilterSpecification = [
  'any',
  ['==', ['get', 'oneway:bicycle'], 'yes'],
  [
    'all',
    ['==', ['get', 'oneway'], 'yes'],
    ['!=', ['get', 'oneway:bicycle'], 'no'],
  ],
];

const HAS_JUNCTION_NAMES: FilterSpecification = ['!=', ['get', 'trails'], ''];

// Drawn bottom to top.
const TRAIL_LAYERS: LayerProps[] = [
  {
    'id': 'trails-casing',
    'type': 'line',
    'source-layer': 'trails',
    'layout': { 'line-cap': 'round', 'line-join': 'round' },
    'paint': {
      'line-color': COLORS.casing,
      'line-width': CASING_WIDTH,
      'line-opacity': 0.8,
    },
  },
  {
    'id': 'trails-track',
    'type': 'line',
    'source-layer': 'trails',
    'filter': IS_TRACK,
    'layout': { 'line-join': 'round' },
    'paint': {
      'line-color': ['case', IS_BIKE, COLORS.bike, COLORS.track],
      'line-width': LINE_WIDTH,
      'line-dasharray': [2, 1.5],
    },
  },
  {
    'id': 'trails-line',
    'type': 'line',
    'source-layer': 'trails',
    'filter': NOT_TRACK,
    'layout': { 'line-cap': 'round', 'line-join': 'round' },
    'paint': {
      'line-color': [
        'case',
        ['==', ['get', 'highway'], 'cycleway'],
        COLORS.cycleway,
        IS_BIKE,
        COLORS.bike,
        COLORS.path,
      ],
      'line-width': LINE_WIDTH,
    },
  },
  {
    'id': 'trails-oneway',
    'type': 'symbol',
    'source-layer': 'trails',
    'minzoom': 14,
    'filter': IS_ONEWAY_FOR_BIKES,
    'layout': {
      'symbol-placement': 'line',
      'symbol-spacing': 60,
      'text-field': '→',
      'text-font': FONT_BOLD,
      'text-size': 14,
      // Keep arrows pointing along the way's direction, not flipped upright.
      'text-keep-upright': false,
      'text-rotation-alignment': 'map',
      'text-allow-overlap': true,
    },
    'paint': {
      'text-color': COLORS.label,
      'text-halo-color': COLORS.casing,
      'text-halo-width': 1,
    },
  },
  {
    'id': 'trails-name',
    'type': 'symbol',
    'source-layer': 'trails',
    'minzoom': 12,
    'filter': ['has', 'name'],
    'layout': {
      'symbol-placement': 'line',
      'text-field': ['get', 'name'],
      'text-font': ['case', IS_BIKE, ['literal', FONT_BOLD], ['literal', FONT_REGULAR]],
      'text-size': ['interpolate', ['linear'], ['zoom'], 12, 10, 16, 13],
      'text-max-angle': 30,
    },
    'paint': {
      'text-color': ['case', IS_BIKE, COLORS.bikeLabel, COLORS.label],
      'text-halo-color': COLORS.casing,
      'text-halo-width': 1.5,
    },
  },
  {
    'id': 'junctions',
    'type': 'circle',
    'source-layer': 'junctions',
    'minzoom': 13,
    'paint': {
      'circle-radius': [
        'interpolate',
        ['linear'],
        ['zoom'],
        13,
        2.5,
        16,
        ['case', ['>=', ['get', 'ways'], 3], 6, 4.5],
      ],
      'circle-color': COLORS.casing,
      'circle-stroke-color': COLORS.junction,
      'circle-stroke-width': 1.5,
    },
  },
  {
    'id': 'junctions-label',
    'type': 'symbol',
    'source-layer': 'junctions',
    'minzoom': 16,
    'filter': HAS_JUNCTION_NAMES,
    'layout': {
      'text-field': ['get', 'trails'],
      'text-font': FONT_BOLD,
      'text-size': 11,
      'text-offset': [0, 1.2],
      'text-anchor': 'top',
      'text-max-width': 10,
      'text-optional': true,
    },
    'paint': {
      'text-color': COLORS.junction,
      'text-halo-color': COLORS.casing,
      'text-halo-width': 1.5,
    },
  },
];

/**
 * Offline trails overlay (Maine, New Hampshire, Massachusetts) from the bundled PMTiles: colored trail lines
 * (green for bike trails),
 * names along the lines, one-way arrows, and junction markers for picking a
 * branch at a fork.
 */
export function TrailLayers() {
  const area = useActiveArea.use.area();
  const downloadedTiles = useActiveArea.use.tilesUri();
  const builtInUrl = useTrailsTilesUrl();
  const url = downloadedTiles ? `pmtiles://${downloadedTiles}` : builtInUrl;
  if (!url) {
    return null;
  }

  // A source's id can't change, so each area gets its own (remounted) source.
  return (
    <VectorSource key={area.id} id={`trails-${area.id}`} url={url}>
      {TRAIL_LAYERS.map(layer => (
        <Layer key={layer.id} {...layer} />
      ))}
    </VectorSource>
  );
}

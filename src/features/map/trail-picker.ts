import type { MapRef, PressEvent } from '@maplibre/maplibre-react-native';
import type { NativeSyntheticEvent } from 'react-native';
import * as React from 'react';

// Trail line layers from trail-layers.tsx that a long-press can pick.
const PICKABLE_LAYERS = ['trails-line', 'trails-track'];
// Half-size of the touch box, in pixels, so a thin line is easy to hit.
const TOUCH_SLOP = 14;
const MAX_TRAILS = 3;

export type PickedTrail = {
  osmId: number;
  name?: string;
  nameFrom?: string;
  highway?: string;
  bike: boolean;
};

/** Distinct trails (by OSM way id) from features queried on the map. */
export function pickTrails(features: GeoJSON.Feature[]): PickedTrail[] {
  const trails = new Map<number, PickedTrail>();
  for (const feature of features) {
    const props = feature.properties ?? {};
    const osmId = Number(props.osm_id);
    if (!Number.isFinite(osmId) || trails.has(osmId)) {
      continue;
    }
    trails.set(osmId, {
      osmId,
      name: props.name ?? undefined,
      nameFrom: props.name_from ?? undefined,
      highway: props.highway ?? undefined,
      bike: props.bike === 1,
    });
  }
  return [...trails.values()].slice(0, MAX_TRAILS);
}

/** A row for tiles/local/trail-names.csv: osm_id,name,osm_name,source. */
export function csvRow(trail: PickedTrail) {
  const osmName = trail.name && !trail.nameFrom ? trail.name : '';
  const quote = (value: string) =>
    /[",\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;
  return `${trail.osmId},,${quote(osmName)},map`;
}

/** Long-press the map to see which trail is under your finger. */
export function useTrailPicker(mapRef: React.RefObject<MapRef | null>) {
  const [trails, setTrails] = React.useState<PickedTrail[] | null>(null);

  const onLongPress = React.useCallback(
    (event: NativeSyntheticEvent<PressEvent>) => {
      const [x, y] = event.nativeEvent.point;
      mapRef.current
        ?.queryRenderedFeatures(
          [[x - TOUCH_SLOP, y - TOUCH_SLOP], [x + TOUCH_SLOP, y + TOUCH_SLOP]],
          { layers: PICKABLE_LAYERS },
        )
        .then(features => setTrails(pickTrails(features)))
        .catch((error: unknown) => console.warn('Trail lookup failed', error));
    },
    [mapRef],
  );

  const clear = React.useCallback(() => setTrails(null), []);
  return { trails, onLongPress, clear };
}

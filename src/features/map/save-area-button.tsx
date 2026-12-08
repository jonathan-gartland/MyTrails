import type { LngLatBounds } from '@maplibre/maplibre-react-native';
import type { SaveAreaState } from '@/features/map/use-save-area';
import * as React from 'react';

import { Button } from '@/components/ui';
import { AREA_PACK, countTiles } from '@/features/map/offline-pack';

type Props = {
  bounds: LngLatBounds | null;
  state: SaveAreaState;
  onSave: (bounds: LngLatBounds) => void;
};

/**
 * Saves the visible area's full-detail base map for offline use. Disabled
 * while a save is running, and asks to zoom in when the view is too large.
 */
export function SaveAreaButton({ bounds, state, onSave }: Props) {
  const tiles = bounds
    ? countTiles(bounds, AREA_PACK.minZoom, AREA_PACK.maxZoom)
    : Infinity;
  const tooLarge = tiles > AREA_PACK.maxTiles;
  const saving = state.status === 'saving';

  let label = 'Save this area';
  if (saving) {
    label = 'Saving this area…';
  }
  else if (tooLarge) {
    label = 'Zoom in to save this area';
  }

  return (
    <Button
      testID="save-area-button"
      variant="outline"
      className="bg-white/90 dark:bg-charcoal-900/90"
      label={label}
      disabled={saving || tooLarge || !bounds}
      onPress={() => bounds && onSave(bounds)}
    />
  );
}

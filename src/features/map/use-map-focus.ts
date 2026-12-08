import type { LngLatBounds } from '@maplibre/maplibre-react-native';
import { create } from 'zustand';

import { createSelectors } from '@/lib/utils';

type MapFocusState = {
  /** Bounds the map should move to next, e.g. from the saved areas screen. */
  bounds: LngLatBounds | null;
  focus: (bounds: LngLatBounds) => void;
  clear: () => void;
};

const _useMapFocus = create<MapFocusState>(set => ({
  bounds: null,
  focus: bounds => set({ bounds }),
  clear: () => set({ bounds: null }),
}));

export const useMapFocus = createSelectors(_useMapFocus);

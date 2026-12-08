import type { LngLatBounds } from '@maplibre/maplibre-react-native';
import { OfflineManager } from '@maplibre/maplibre-react-native';
import * as React from 'react';

import { isPackComplete, saveAreaPack } from '@/features/map/offline-pack';

export type SaveAreaState
  = | { status: 'idle' }
    | { status: 'saving'; percentage: number }
    | { status: 'saved' }
    | { status: 'error'; message: string };

const SAVED_MESSAGE_MS = 4000;

/** Saves the given area as an offline pack and tracks its download. */
export function useSaveArea() {
  const [state, setState] = React.useState<SaveAreaState>({ status: 'idle' });
  const packIdRef = React.useRef<string | null>(null);
  const mountedRef = React.useRef(true);

  const stopListening = React.useCallback(() => {
    if (packIdRef.current) {
      OfflineManager.removeListener(packIdRef.current);
      packIdRef.current = null;
    }
  }, []);

  React.useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      stopListening();
    };
  }, [stopListening]);

  React.useEffect(() => {
    if (state.status !== 'saved') {
      return;
    }
    const timer = setTimeout(() => setState({ status: 'idle' }), SAVED_MESSAGE_MS);
    return () => clearTimeout(timer);
  }, [state.status]);

  const save = React.useCallback(
    (bounds: LngLatBounds) => {
      setState({ status: 'saving', percentage: 0 });
      saveAreaPack(bounds, {
        onProgress: (_pack, status) => {
          if (!mountedRef.current) {
            return;
          }
          if (isPackComplete(status)) {
            stopListening();
            setState({ status: 'saved' });
          }
          else {
            setState({ status: 'saving', percentage: Math.floor(status.percentage) });
          }
        },
        onError: (_pack, error) => {
          if (mountedRef.current) {
            setState({ status: 'error', message: error.message });
          }
        },
      })
        .then((pack) => {
          packIdRef.current = pack.id;
        })
        .catch((error: unknown) => {
          console.warn('Saving area failed', error);
          if (mountedRef.current) {
            setState({ status: 'error', message: String(error) });
          }
        });
    },
    [stopListening],
  );

  return { state, save };
}

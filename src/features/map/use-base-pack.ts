import { OfflineManager } from '@maplibre/maplibre-react-native';
import * as React from 'react';

import { ensureBasePack, isPackComplete } from '@/features/map/offline-pack';

export type BasePackState
  = | { status: 'checking' }
    | { status: 'downloading'; percentage: number }
    | { status: 'ready' }
    | { status: 'error'; message: string };

/** Starts or resumes the statewide offline base pack and tracks its progress. */
export function useBasePack(): BasePackState {
  const [state, setState] = React.useState<BasePackState>({
    status: 'checking',
  });

  React.useEffect(() => {
    let cancelled = false;
    let packId: string | undefined;

    ensureBasePack({
      onProgress: (_pack, status) => {
        if (cancelled) {
          return;
        }
        setState(
          isPackComplete(status)
            ? { status: 'ready' }
            : { status: 'downloading', percentage: Math.floor(status.percentage) },
        );
      },
      onError: (_pack, error) => {
        if (!cancelled) {
          setState({ status: 'error', message: error.message });
        }
      },
    })
      .then((pack) => {
        packId = pack.id;
        if (cancelled) {
          OfflineManager.removeListener(pack.id);
        }
      })
      .catch((error: unknown) => {
        console.warn('Offline base pack failed', error);
        if (!cancelled) {
          setState({ status: 'error', message: String(error) });
        }
      });

    return () => {
      cancelled = true;
      if (packId) {
        OfflineManager.removeListener(packId);
      }
    };
  }, []);

  return state;
}

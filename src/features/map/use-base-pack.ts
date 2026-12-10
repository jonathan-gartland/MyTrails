import type { Area } from '@/features/map/area';
import { OfflineManager } from '@maplibre/maplibre-react-native';
import * as React from 'react';

import { ensureBasePack, isPackComplete } from '@/features/map/offline-pack';

export type BasePackState
  = | { status: 'checking' }
    | { status: 'downloading'; percentage: number }
    | { status: 'ready' }
    | { status: 'error'; message: string };

/**
 * Starts or resumes the offline base pack for `area` and tracks its progress.
 * Switching areas replaces the pack; until the new one reports, the state is
 * 'checking'.
 */
export function useBasePack(area: Area): BasePackState {
  const [reported, setReported] = React.useState<{
    areaId: string;
    state: BasePackState;
  } | null>(null);

  React.useEffect(() => {
    let cancelled = false;
    let packId: string | undefined;
    const report = (state: BasePackState) => {
      if (!cancelled) {
        setReported({ areaId: area.id, state });
      }
    };

    ensureBasePack(area, {
      onProgress: (_pack, status) => {
        report(
          isPackComplete(status)
            ? { status: 'ready' }
            : { status: 'downloading', percentage: Math.floor(status.percentage) },
        );
      },
      onError: (_pack, error) => {
        report({ status: 'error', message: error.message });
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
        report({ status: 'error', message: String(error) });
      });

    return () => {
      cancelled = true;
      if (packId) {
        OfflineManager.removeListener(packId);
      }
    };
  }, [area]);

  return reported?.areaId === area.id ? reported.state : { status: 'checking' };
}

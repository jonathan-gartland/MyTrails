import trailsTiles from '@assets/maps/maine-trails.pmtiles';
import { Asset } from 'expo-asset';

import * as React from 'react';

/**
 * Unpacks the bundled Maine trails PMTiles to a local file and returns a
 * `pmtiles://file://…` URL for a MapLibre VectorSource. Returns null until the
 * file is ready, or if it could not be loaded.
 */
export function useTrailsTilesUrl() {
  const [url, setUrl] = React.useState<string | null>(null);

  React.useEffect(() => {
    let cancelled = false;
    Asset.fromModule(trailsTiles)
      .downloadAsync()
      .then((asset) => {
        if (!cancelled && asset.localUri) {
          setUrl(`pmtiles://${asset.localUri}`);
        }
      })
      .catch((error) => {
        console.warn('Could not load trail tiles', error);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return url;
}

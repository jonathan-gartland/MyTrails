import type {
  CameraRef,
  LngLatBounds,
  TrackUserLocation,
} from '@maplibre/maplibre-react-native';
import * as React from 'react';

import {
  MAINE_ZOOM,
  MIN_FOLLOW_ZOOM,
  TRAIL_ZOOM,
} from '@/features/map/constants';
import { useMapFocus } from '@/features/map/use-map-focus';

/**
 * Camera behavior for the map: GPS following, zooming to trail level when
 * following starts, and flying to areas picked on the saved areas screen.
 */
export function useMapCamera(hasLocation: boolean) {
  const cameraRef = React.useRef<CameraRef>(null);
  const zoomRef = React.useRef(MAINE_ZOOM);
  const [tracking, setTracking] = React.useState<TrackUserLocation | null>(
    'heading',
  );

  // Zoom to trail level once when following starts, then leave zoom to the
  // user. (A controlled zoom prop would snap every pinch-out back.) The zoom
  // runs on the next region change, because camera commands sent before the
  // native map has loaded are ignored.
  const wantsTrailZoom = React.useRef(false);
  React.useEffect(() => {
    wantsTrailZoom.current = hasLocation && tracking !== null;
  }, [hasLocation, tracking]);

  const pendingFocus = React.useRef<LngLatBounds | null>(null);
  const [focusRequest, setFocusRequest] = React.useState(0);

  // An area picked on the saved areas screen: stop following GPS so tracking
  // doesn't pull the camera back, then fly there once tracking is off.
  React.useEffect(
    () =>
      useMapFocus.subscribe(({ bounds: target, clear }) => {
        if (!target) {
          return;
        }
        pendingFocus.current = target;
        clear();
        setTracking(null);
        setFocusRequest(n => n + 1);
      }),
    [],
  );

  React.useEffect(() => {
    const target = pendingFocus.current;
    if (tracking === null && target) {
      pendingFocus.current = null;
      cameraRef.current?.fitBounds(target, { duration: 800, easing: 'fly' });
    }
  }, [tracking, focusRequest]);

  /** Call from the map's onRegionDidChange with the new zoom. */
  const onZoomChange = React.useCallback((zoom: number) => {
    zoomRef.current = zoom;
    if (wantsTrailZoom.current) {
      wantsTrailZoom.current = false;
      if (zoom < MIN_FOLLOW_ZOOM) {
        cameraRef.current?.zoomTo(TRAIL_ZOOM, { duration: 600 });
      }
    }
  }, []);

  return { cameraRef, tracking, setTracking, onZoomChange };
}

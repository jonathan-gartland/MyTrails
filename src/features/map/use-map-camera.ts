import type {
  CameraRef,
  LngLatBounds,
  TrackUserLocation,
} from '@maplibre/maplibre-react-native';
import { LocationManager } from '@maplibre/maplibre-react-native';
import * as React from 'react';

import {
  MIN_FOLLOW_ZOOM,
  REGION_ZOOM,
  TRAIL_ZOOM,
} from '@/features/map/constants';
import { useMapFocus } from '@/features/map/use-map-focus';

const TRAIL_ZOOM_MS = 600;

/** A ref that turns true once the first GPS position arrives. */
function useHasGpsFix(hasLocation: boolean) {
  const hasFix = React.useRef(false);
  React.useEffect(() => {
    if (!hasLocation) {
      return;
    }
    const onPosition = () => {
      hasFix.current = true;
      LocationManager.removeListener(onPosition);
    };
    LocationManager.addListener(onPosition);
    return () => LocationManager.removeListener(onPosition);
  }, [hasLocation]);
  return hasFix;
}

/**
 * Camera behavior for the map: GPS following, zooming to trail level when
 * following starts, and flying to areas picked on the saved areas screen.
 */
export function useMapCamera(hasLocation: boolean) {
  const cameraRef = React.useRef<CameraRef>(null);
  const zoomRef = React.useRef(REGION_ZOOM);
  const [tracking, setTracking] = React.useState<TrackUserLocation | null>(
    'heading',
  );

  // Zoom to trail level once when following starts, then leave zoom to the
  // user. (A controlled zoom prop would snap every pinch-out back.) The zoom
  // runs on the first region change after a GPS fix: camera commands sent
  // before the native map has loaded are ignored, and without a fix the
  // camera isn't on the user yet (a cold start, or Android's map loading first).
  const wantsTrailZoom = React.useRef(false);
  React.useEffect(() => {
    wantsTrailZoom.current = hasLocation && tracking !== null;
  }, [hasLocation, tracking]);

  const hasFix = useHasGpsFix(hasLocation);
  const trailZoomEndsAt = React.useRef(0);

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
    if (wantsTrailZoom.current && hasFix.current) {
      wantsTrailZoom.current = false;
      if (zoom < MIN_FOLLOW_ZOOM) {
        trailZoomEndsAt.current = Date.now() + TRAIL_ZOOM_MS + 400;
        cameraRef.current?.zoomTo(TRAIL_ZOOM, { duration: TRAIL_ZOOM_MS });
      }
    }
  }, [hasFix]);

  // Android stops following on any camera command, including the trail zoom.
  // Pause following for the zoom instead of dropping it, then resume, so the
  // "Follow my location" button doesn't appear for a zoom the app made.
  const [paused, setPaused] = React.useState(false);
  const pausedRef = React.useRef(false);
  React.useEffect(() => {
    pausedRef.current = paused;
    if (!paused) {
      return;
    }
    const timer = setTimeout(() => setPaused(false), TRAIL_ZOOM_MS);
    return () => clearTimeout(timer);
  }, [paused]);

  /** Call from the camera's onTrackUserLocationChange. */
  const onTrackingChange = React.useCallback((mode: TrackUserLocation | null) => {
    if (mode === null && Date.now() < trailZoomEndsAt.current) {
      trailZoomEndsAt.current = 0;
      pausedRef.current = true;
      setPaused(true);
      return;
    }
    // Pausing hands the camera back, which reports another stop; ignore it.
    if (mode === null && pausedRef.current) {
      return;
    }
    setTracking(mode);
  }, []);

  const trackUserLocation
    = hasLocation && !paused ? (tracking ?? undefined) : undefined;

  return {
    cameraRef,
    tracking,
    trackUserLocation,
    setTracking,
    onTrackingChange,
    onZoomChange,
  };
}

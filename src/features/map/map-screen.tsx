import type {
  CameraRef,
  LngLatBounds,
  TrackUserLocation,
} from '@maplibre/maplibre-react-native';
import {
  Camera,
  Map as MapView,
  NativeUserLocation,
} from '@maplibre/maplibre-react-native';
import * as Location from 'expo-location';
import { useRouter } from 'expo-router';
import * as React from 'react';
import { Linking, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button, FocusAwareStatusBar, Text, View } from '@/components/ui';
import {
  MAINE_CENTER,
  MAINE_ZOOM,
  MAP_STYLE_URL,
  TRAIL_ZOOM,
} from '@/features/map/constants';
import { OfflineStatus } from '@/features/map/offline-status';
import { SaveAreaButton } from '@/features/map/save-area-button';
import { TrailLayers } from '@/features/map/trail-layers';
import { useMapFocus } from '@/features/map/use-map-focus';
import { useSaveArea } from '@/features/map/use-save-area';

export function MapScreen() {
  const insets = useSafeAreaInsets();
  const [permission, requestPermission] = Location.useForegroundPermissions();
  const [tracking, setTracking] = React.useState<TrackUserLocation | null>(
    'heading',
  );

  React.useEffect(() => {
    if (permission && !permission.granted && permission.canAskAgain) {
      requestPermission();
    }
  }, [permission, requestPermission]);

  const hasLocation = permission?.granted === true;
  const [bounds, setBounds] = React.useState<LngLatBounds | null>(null);
  const saveArea = useSaveArea();
  const router = useRouter();
  const cameraRef = React.useRef<CameraRef>(null);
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

  return (
    <View className="flex-1">
      <FocusAwareStatusBar />
      <MapView
        style={styles.map}
        mapStyle={MAP_STYLE_URL}
        compass
        scaleBar
        onRegionDidChange={event => setBounds(event.nativeEvent.bounds)}
      >
        <Camera
          ref={cameraRef}
          initialViewState={{ center: MAINE_CENTER, zoom: MAINE_ZOOM }}
          zoom={hasLocation && tracking ? TRAIL_ZOOM : undefined}
          trackUserLocation={hasLocation ? tracking ?? undefined : undefined}
          onTrackUserLocationChange={event =>
            setTracking(event.nativeEvent.trackUserLocation)}
        />
        <TrailLayers />
        {hasLocation && <NativeUserLocation mode="heading" />}
      </MapView>

      <OfflineStatus area={saveArea.state} />

      <View
        className="absolute inset-x-4 gap-2"
        style={{ bottom: insets.bottom + 16 }}
        pointerEvents="box-none"
      >
        <View className="flex-row gap-2">
          <View className="flex-1">
            <SaveAreaButton
              bounds={bounds}
              state={saveArea.state}
              onSave={saveArea.save}
            />
          </View>
          <Button
            testID="saved-areas-button"
            variant="outline"
            className="bg-white/90 dark:bg-charcoal-900/90"
            label="Saved areas"
            onPress={() => router.push('/saved-areas')}
          />
        </View>
        {!hasLocation && permission && (
          <View className="rounded-lg bg-white/90 p-3 dark:bg-charcoal-900/90">
            <Text className="text-sm">
              Location access is off, so your position can&apos;t be shown.
            </Text>
          </View>
        )}
        {hasLocation && tracking === null && (
          <Button label="Follow my location" onPress={() => setTracking('heading')} />
        )}
        {!hasLocation && permission && !permission.canAskAgain && (
          <Button label="Open settings" onPress={() => Linking.openSettings()} />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  map: { flex: 1 },
});

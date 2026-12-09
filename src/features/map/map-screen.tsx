import type { LngLatBounds, MapRef } from '@maplibre/maplibre-react-native';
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
import { AREA } from '@/features/map/area';
import {
  MAP_STYLE_URL,
  REGION_CENTER,
  REGION_ZOOM,
} from '@/features/map/constants';
import { AREA_PACK } from '@/features/map/offline-pack';
import { OfflineStatus } from '@/features/map/offline-status';
import { SaveAreaButton } from '@/features/map/save-area-button';
import { TrailInfoPanel } from '@/features/map/trail-info';
import { TrailLayers } from '@/features/map/trail-layers';
import { useTrailPicker } from '@/features/map/trail-picker';
import { useMapCamera } from '@/features/map/use-map-camera';
import { useSaveArea } from '@/features/map/use-save-area';

// A small area's base pack already has full detail (z14), so there's nothing
// extra to save.
const CAN_SAVE_AREAS = AREA.baseMaxZoom < AREA_PACK.maxZoom;

export function MapScreen() {
  const insets = useSafeAreaInsets();
  const [permission, requestPermission] = Location.useForegroundPermissions();
  React.useEffect(() => {
    if (permission && !permission.granted && permission.canAskAgain) {
      requestPermission();
    }
  }, [permission, requestPermission]);

  const hasLocation = permission?.granted === true;
  const [bounds, setBounds] = React.useState<LngLatBounds | null>(null);
  const saveArea = useSaveArea();
  const router = useRouter();
  const {
    cameraRef,
    tracking,
    trackUserLocation,
    setTracking,
    onTrackingChange,
    onZoomChange,
  } = useMapCamera(hasLocation);
  const mapRef = React.useRef<MapRef>(null);
  const picker = useTrailPicker(mapRef);

  return (
    <View className="flex-1">
      <FocusAwareStatusBar />
      <MapView
        ref={mapRef}
        style={styles.map}
        mapStyle={MAP_STYLE_URL}
        compass
        scaleBar
        onLongPress={picker.onLongPress}
        onRegionDidChange={(event) => {
          onZoomChange(event.nativeEvent.zoom);
          setBounds(event.nativeEvent.bounds);
        }}
      >
        <Camera
          ref={cameraRef}
          initialViewState={{ center: REGION_CENTER, zoom: REGION_ZOOM }}
          trackUserLocation={trackUserLocation}
          onTrackUserLocationChange={event =>
            onTrackingChange(event.nativeEvent.trackUserLocation)}
        />
        <TrailLayers />
        {hasLocation && <NativeUserLocation mode="heading" />}
      </MapView>

      <OfflineStatus area={saveArea.state} />
      {picker.trails && (
        <TrailInfoPanel
          trails={picker.trails}
          top={insets.top + 56}
          onClose={picker.clear}
        />
      )}

      <View
        className="absolute inset-x-4 gap-2"
        style={{ bottom: insets.bottom + 16 }}
        pointerEvents="box-none"
      >
        {CAN_SAVE_AREAS && (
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
        )}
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

import type { LngLatBounds, MapRef } from '@maplibre/maplibre-react-native';
import {
  Camera,
  Map as MapView,
  NativeUserLocation,
} from '@maplibre/maplibre-react-native';
import * as Location from 'expo-location';
import * as React from 'react';
import { StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FocusAwareStatusBar, View } from '@/components/ui';
import { useActiveArea } from '@/features/areas/use-active-area';
import { MAP_STYLE_URL } from '@/features/map/constants';
import { MapControls } from '@/features/map/map-controls';
import { AREA_PACK } from '@/features/map/offline-pack';
import { OfflineStatus } from '@/features/map/offline-status';
import { TrailInfoPanel } from '@/features/map/trail-info';
import { TrailLayers } from '@/features/map/trail-layers';
import { useTrailPicker } from '@/features/map/trail-picker';
import { useMapCamera } from '@/features/map/use-map-camera';
import { useSaveArea } from '@/features/map/use-save-area';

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
  const area = useActiveArea.use.area();
  // The opening view; later area switches fly the camera (see the areas screen).
  const [initialView] = React.useState(() => ({ center: area.center, zoom: area.zoom }));
  const {
    cameraRef,
    tracking,
    trackUserLocation,
    setTracking,
    onTrackingChange,
    onZoomChange,
  } = useMapCamera(hasLocation, area);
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
          initialViewState={initialView}
          trackUserLocation={trackUserLocation}
          onTrackUserLocationChange={event =>
            onTrackingChange(event.nativeEvent.trackUserLocation)}
        />
        <TrailLayers />
        {hasLocation && <NativeUserLocation mode="heading" />}
      </MapView>

      <OfflineStatus mapArea={area} area={saveArea.state} />
      {picker.trails && (
        <TrailInfoPanel
          trails={picker.trails}
          top={insets.top + 56}
          onClose={picker.clear}
        />
      )}

      <MapControls
        // A small area's base pack already has full detail (z14), so there's
        // nothing extra to save.
        canSaveAreas={area.baseMaxZoom < AREA_PACK.maxZoom}
        bounds={bounds}
        saveArea={saveArea}
        permission={permission}
        tracking={tracking}
        onFollow={() => setTracking('heading')}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  map: { flex: 1 },
});

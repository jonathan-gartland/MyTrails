import type { LngLatBounds, TrackUserLocation } from '@maplibre/maplibre-react-native';
import type { LocationPermissionResponse } from 'expo-location';
import type { SaveAreaState } from '@/features/map/use-save-area';
import { useRouter } from 'expo-router';
import * as React from 'react';
import { Linking } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button, Text, View } from '@/components/ui';
import { SaveAreaButton } from '@/features/map/save-area-button';

type Props = {
  /** False when the area's base pack already has full detail. */
  canSaveAreas: boolean;
  bounds: LngLatBounds | null;
  saveArea: { state: SaveAreaState; save: (bounds: LngLatBounds) => void };
  permission: LocationPermissionResponse | null;
  tracking: TrackUserLocation | null;
  onFollow: () => void;
};

const OVERLAY = 'bg-white/90 dark:bg-charcoal-900/90';

/** Buttons and notices along the bottom of the map. */
export function MapControls({ canSaveAreas, bounds, saveArea, permission, tracking, onFollow }: Props) {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const hasLocation = permission?.granted === true;

  return (
    <View
      className="absolute inset-x-4 gap-2"
      style={{ bottom: insets.bottom + 16 }}
      pointerEvents="box-none"
    >
      <View className="flex-row justify-end gap-2" pointerEvents="box-none">
        {canSaveAreas && (
          <>
            <View className="flex-1">
              <SaveAreaButton bounds={bounds} state={saveArea.state} onSave={saveArea.save} />
            </View>
            <Button
              testID="saved-areas-button"
              variant="outline"
              className={OVERLAY}
              label="Saved"
              onPress={() => router.push('/saved-areas')}
            />
          </>
        )}
        <Button
          testID="areas-button"
          variant="outline"
          className={OVERLAY}
          label="Areas"
          onPress={() => router.push('/areas')}
        />
      </View>
      {!hasLocation && permission && (
        <View className={`rounded-lg p-3 ${OVERLAY}`}>
          <Text className="text-sm">
            Location access is off, so your position can&apos;t be shown.
          </Text>
        </View>
      )}
      {hasLocation && tracking === null && (
        <Button label="Follow my location" onPress={onFollow} />
      )}
      {!hasLocation && permission && !permission.canAskAgain && (
        <Button label="Open settings" onPress={() => Linking.openSettings()} />
      )}
    </View>
  );
}

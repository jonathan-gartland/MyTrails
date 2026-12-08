import type { SavedArea } from '@/features/map/offline-pack';
import { useFocusEffect, useRouter } from 'expo-router';
import * as React from 'react';
import { Alert } from 'react-native';

import { ActivityIndicator, Button, ScrollView, Text, View } from '@/components/ui';
import { formatAreaSize, formatBytes, formatSavedAt } from '@/features/map/format';
import {
  deleteSavedArea,
  isPackComplete,
  listSavedAreas,
} from '@/features/map/offline-pack';
import { useMapFocus } from '@/features/map/use-map-focus';

function statusText(area: SavedArea) {
  const size = formatBytes(area.status.completedResourceSize);
  if (isPackComplete(area.status)) {
    return `${size} · Ready offline`;
  }
  return `${size} · Downloading ${Math.floor(area.status.percentage)}%`;
}

type RowProps = {
  area: SavedArea;
  onShow: (area: SavedArea) => void;
  onDelete: (area: SavedArea) => void;
};

function SavedAreaRow({ area, onShow, onDelete }: RowProps) {
  return (
    <View
      testID="saved-area"
      className="rounded-xl border border-neutral-200 p-4 dark:border-neutral-700"
    >
      <Text className="font-semibold">{formatSavedAt(area.savedAt)}</Text>
      <Text className="text-sm text-neutral-500">
        {formatAreaSize(area.bounds)}
        {' · '}
        {statusText(area)}
      </Text>
      <View className="mt-2 flex-row gap-2">
        <Button
          className="flex-1"
          variant="outline"
          size="sm"
          label="Show on map"
          onPress={() => onShow(area)}
        />
        <Button
          className="flex-1"
          variant="destructive"
          size="sm"
          label="Delete"
          onPress={() => onDelete(area)}
        />
      </View>
    </View>
  );
}

/** Lists areas saved with "Save this area"; show one on the map or delete it. */
export function SavedAreasScreen() {
  const router = useRouter();
  const focus = useMapFocus.use.focus();
  const [areas, setAreas] = React.useState<SavedArea[] | null>(null);

  const load = React.useCallback(() => {
    listSavedAreas()
      .catch((error: unknown): SavedArea[] => {
        console.warn('Could not list saved areas', error);
        return [];
      })
      .then(result => setAreas(result));
  }, []);

  useFocusEffect(load);

  const show = (area: SavedArea) => {
    focus(area.bounds);
    router.back();
  };

  const confirmDelete = (area: SavedArea) => {
    Alert.alert(
      'Delete saved area?',
      'Its detailed base map will no longer be available offline. Trails stay available.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            deleteSavedArea(area.id)
              .catch((error: unknown) => console.warn('Delete failed', error))
              .finally(load);
          },
        },
      ],
    );
  };

  if (areas === null) {
    return (
      <View className="flex-1 items-center justify-center">
        <ActivityIndicator />
      </View>
    );
  }

  return (
    <ScrollView contentContainerClassName="gap-3 p-4">
      {areas.length === 0
        ? (
            <Text className="mt-8 text-center text-neutral-500">
              No saved areas yet. On the map, zoom into a trail system and tap
              {' '}
              &ldquo;Save this area&rdquo; to keep its detailed map for offline use.
            </Text>
          )
        : areas.map(area => (
            <SavedAreaRow
              key={area.id}
              area={area}
              onShow={show}
              onDelete={confirmDelete}
            />
          ))}
    </ScrollView>
  );
}

import type { Area } from '@/features/map/area';
import type { SaveAreaState } from '@/features/map/use-save-area';
import * as React from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Text, View } from '@/components/ui';
import { useBasePack } from '@/features/map/use-base-pack';

function areaMessage(area: SaveAreaState) {
  switch (area.status) {
    case 'saving':
      return `Saving this area · ${area.percentage}%`;
    case 'saved':
      return 'Area saved for offline use';
    case 'error':
      return 'Couldn\'t finish saving this area. It will retry when you\'re online.';
    default:
      return null;
  }
}

/**
 * Pill at the top of the map showing offline downloads: the base pack for the
 * map area (on first launch or after switching areas), and any "Save this
 * area" download.
 */
export function OfflineStatus({ mapArea, area }: { mapArea: Area; area: SaveAreaState }) {
  const insets = useSafeAreaInsets();
  const pack = useBasePack(mapArea);

  const messages: string[] = [];
  if (pack.status === 'downloading') {
    messages.push(`Saving base map for offline use · ${pack.percentage}%`);
  }
  else if (pack.status === 'error') {
    messages.push('Offline map download paused. It will continue when you\'re online.');
  }
  const areaText = areaMessage(area);
  if (areaText) {
    messages.push(areaText);
  }
  if (messages.length === 0) {
    return null;
  }

  return (
    <View
      className="absolute inset-x-0 items-center"
      style={{ top: insets.top + 8 }}
      pointerEvents="none"
    >
      <View className="items-center rounded-2xl bg-white/90 px-3 py-1.5 dark:bg-charcoal-900/90">
        {messages.map(message => (
          <Text key={message} className="text-xs" testID="offline-status">
            {message}
          </Text>
        ))}
      </View>
    </View>
  );
}

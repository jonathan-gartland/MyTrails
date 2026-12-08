import * as React from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Text, View } from '@/components/ui';
import { useBasePack } from '@/features/map/use-base-pack';

/** Small pill at the top of the map while the offline base pack downloads. */
export function OfflineStatus() {
  const insets = useSafeAreaInsets();
  const pack = useBasePack();

  let message: string | null = null;
  if (pack.status === 'downloading') {
    message = `Saving Maine map for offline use · ${pack.percentage}%`;
  }
  else if (pack.status === 'error') {
    message = 'Offline map download paused. It will continue when you\'re online.';
  }
  if (!message) {
    return null;
  }

  return (
    <View
      className="absolute inset-x-0 items-center"
      style={{ top: insets.top + 8 }}
      pointerEvents="none"
    >
      <View className="rounded-full bg-white/90 px-3 py-1.5 dark:bg-charcoal-900/90">
        <Text className="text-xs" testID="offline-status">
          {message}
        </Text>
      </View>
    </View>
  );
}

import type { PickedTrail } from '@/features/map/trail-picker';
import * as React from 'react';
import { Linking, Share } from 'react-native';

import { Button, Text, View } from '@/components/ui';
import { csvRow } from '@/features/map/trail-picker';

function describe(trail: PickedTrail) {
  const kind = [trail.bike ? 'bike' : null, trail.highway]
    .filter(Boolean)
    .join(' ');
  let name = 'Unnamed';
  if (trail.name) {
    name = trail.nameFrom ? `${trail.name} (from ${trail.nameFrom})` : trail.name;
  }
  return { name, kind };
}

type PanelProps = {
  trails: PickedTrail[];
  top: number;
  onClose: () => void;
};

/**
 * Shows the OSM way id of trails under a long-press, for filling in names in
 * tiles/local/trail-names.csv. "Share row" hands over a ready CSV line.
 */
export function TrailInfoPanel({ trails, top, onClose }: PanelProps) {
  return (
    <View
      testID="trail-info"
      className="absolute inset-x-4 gap-3 rounded-xl bg-white/95 p-4 dark:bg-charcoal-900/95"
      style={{ top }}
    >
      {trails.length === 0
        ? <Text className="text-sm">No trail here. Long-press on a trail line.</Text>
        : trails.map((trail) => {
            const { name, kind } = describe(trail);
            return (
              <View key={trail.osmId} className="gap-1">
                <Text selectable className="font-semibold">{name}</Text>
                <Text selectable className="text-sm text-neutral-500">
                  {`OSM way ${trail.osmId} · ${kind}`}
                </Text>
                <View className="flex-row gap-2">
                  <Button
                    className="flex-1"
                    size="sm"
                    variant="outline"
                    label="Share row"
                    onPress={() => Share.share({ message: csvRow(trail) })}
                  />
                  <Button
                    className="flex-1"
                    size="sm"
                    variant="outline"
                    label="Open in OSM"
                    onPress={() =>
                      Linking.openURL(`https://www.openstreetmap.org/way/${trail.osmId}`)}
                  />
                </View>
              </View>
            );
          })}
      <Button size="sm" variant="ghost" label="Close" onPress={onClose} />
    </View>
  );
}

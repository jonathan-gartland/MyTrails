import type { InstalledArea } from '@/features/areas/area-storage';
import type { AreaRow } from '@/features/areas/use-areas-list';
import type { Area } from '@/features/map/area';
import { useRouter } from 'expo-router';
import * as React from 'react';
import { Alert } from 'react-native';

import { ActivityIndicator, Button, ScrollView, Text, View } from '@/components/ui';
import { BUILT_IN_AREA, useActiveArea } from '@/features/areas/use-active-area';
import { useAreasList } from '@/features/areas/use-areas-list';
import { resolveArea } from '@/features/map/area';
import { formatBytes } from '@/features/map/format';
import { useMapFocus } from '@/features/map/use-map-focus';

const CARD = 'gap-2 rounded-xl border border-neutral-200 p-4 dark:border-neutral-700';

type RowProps = {
  row: AreaRow;
  inUse: boolean;
  progress?: number;
  error?: string;
  onDownload: () => void;
  onUse: (installed: InstalledArea) => void;
  onDelete: () => void;
};

function statusText({ row, inUse, progress }: Pick<RowProps, 'row' | 'inUse' | 'progress'>) {
  if (progress !== undefined) {
    return `Downloading · ${Math.floor(progress * 100)}%`;
  }
  const size = formatBytes((row.installed?.entry ?? row.published)!.bytes);
  if (inUse) {
    return `${size} · In use`;
  }
  if (row.hasUpdate) {
    return `${size} · Update available`;
  }
  return row.installed ? `${size} · Downloaded` : `${size} · Not downloaded`;
}

function AreaRowCard({ row, inUse, progress, error, onDownload, onUse, onDelete }: RowProps) {
  const busy = progress !== undefined;
  const { installed } = row;
  return (
    <View testID={`area-${row.id}`} className={CARD}>
      <Text className="font-semibold">{row.title}</Text>
      <Text className="text-sm text-neutral-500">{statusText({ row, inUse, progress })}</Text>
      {error && <Text className="text-sm text-red-600">{error}</Text>}
      <View className="flex-row gap-2">
        {row.published && (!installed || row.hasUpdate) && (
          <Button
            className="flex-1"
            size="sm"
            label={installed ? 'Update' : 'Download'}
            loading={busy}
            disabled={busy}
            onPress={onDownload}
          />
        )}
        {installed && !inUse && (
          <Button className="flex-1" size="sm" variant="outline" label="Use" onPress={() => onUse(installed)} />
        )}
        {installed && (
          <Button className="flex-1" size="sm" variant="destructive" label="Delete" disabled={busy} onPress={onDelete} />
        )}
      </View>
    </View>
  );
}

function ManifestNotice({ state }: { state: ReturnType<typeof useAreasList>['manifest'] }) {
  if (state.status === 'loading') {
    return <ActivityIndicator />;
  }
  if (state.status === 'error') {
    return (
      <Text className="text-center text-sm text-neutral-500">
        Can&apos;t reach the areas list right now. Downloaded areas still work offline.
      </Text>
    );
  }
  return state.manifest.attribution
    ? <Text className="text-center text-xs text-neutral-500">{state.manifest.attribution}</Text>
    : null;
}

/**
 * Lists map areas: the one built into the app, published areas to download,
 * and downloaded ones. Using an area switches the map to it and flies there.
 */
export function AreasScreen() {
  const router = useRouter();
  const activeArea = useActiveArea.use.area();
  const activeTiles = useActiveArea.use.tilesUri();
  const select = useActiveArea.use.select();
  const focus = useMapFocus.use.focus();
  const { manifest, rows, progress, failed, download, remove } = useAreasList();

  const switchTo = (installed: InstalledArea | null, area: Area) => {
    select(installed);
    focus(area.bbox);
    router.back();
  };

  const confirmDelete = (row: AreaRow) => {
    const inUse = activeTiles !== null && activeArea.id === row.id;
    Alert.alert(`Delete ${row.title}?`, inUse ? 'The map will switch to the built-in area.' : undefined, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          if (inUse) {
            select(null);
          }
          remove(row.id);
        },
      },
    ]);
  };

  return (
    <ScrollView contentContainerClassName="gap-3 p-4">
      <View testID="area-built-in" className={CARD}>
        <Text className="font-semibold">{BUILT_IN_AREA.title}</Text>
        <Text className="text-sm text-neutral-500">
          {activeTiles === null ? 'Built into the app · In use' : 'Built into the app'}
        </Text>
        {activeTiles !== null && (
          <Button size="sm" variant="outline" label="Use" onPress={() => switchTo(null, BUILT_IN_AREA)} />
        )}
      </View>

      {rows.map(row => (
        <AreaRowCard
          key={row.id}
          row={row}
          inUse={activeTiles !== null && activeArea.id === row.id}
          progress={progress[row.id]}
          error={failed[row.id]}
          onDownload={() => {
            download(row.published!).then((installed) => {
              if (installed) {
                switchTo(installed, resolveArea(installed.entry));
              }
            });
          }}
          onUse={installed => switchTo(installed, resolveArea(installed.entry))}
          onDelete={() => confirmDelete(row)}
        />
      ))}

      <ManifestNotice state={manifest} />
    </ScrollView>
  );
}

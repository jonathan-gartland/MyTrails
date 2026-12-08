import type { LngLatBounds } from '@maplibre/maplibre-react-native';

const KM_PER_DEGREE_LAT = 111.32;

/** Rough width × height of an area in km, e.g. "3.2 × 4.1 km". */
export function formatAreaSize([west, south, east, north]: LngLatBounds) {
  const midLat = ((south + north) / 2) * (Math.PI / 180);
  const width = (east - west) * KM_PER_DEGREE_LAT * Math.cos(midLat);
  const height = (north - south) * KM_PER_DEGREE_LAT;
  const fmt = (km: number) => (km < 10 ? km.toFixed(1) : Math.round(km).toString());
  return `${fmt(width)} × ${fmt(height)} km`;
}

/** Bytes as a short size, e.g. "850 KB", "12.4 MB". */
export function formatBytes(bytes: number) {
  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/** Saved timestamp for display, e.g. "Dec 8, 2026, 2:15 PM". */
export function formatSavedAt(iso: string | null) {
  if (!iso) {
    return 'Saved area';
  }
  return new Date(iso).toLocaleString(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

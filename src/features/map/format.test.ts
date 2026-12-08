import { formatAreaSize, formatBytes, formatSavedAt } from '@/features/map/format';

describe('formatAreaSize', () => {
  it('gives width × height in km, narrowing width with latitude', () => {
    // 0.1° × 0.1° near 45°N: ~7.9 km wide, ~11 km tall.
    expect(formatAreaSize([-70.1, 44.95, -70.0, 45.05])).toBe('7.9 × 11 km');
  });
});

describe('formatBytes', () => {
  it('uses KB under a megabyte and MB above', () => {
    expect(formatBytes(0)).toBe('1 KB');
    expect(formatBytes(850 * 1024)).toBe('850 KB');
    expect(formatBytes(12.4 * 1024 * 1024)).toBe('12.4 MB');
  });
});

describe('formatSavedAt', () => {
  it('falls back to a label when the date is missing', () => {
    expect(formatSavedAt(null)).toBe('Saved area');
  });

  it('includes the year for a saved date', () => {
    expect(formatSavedAt('2026-12-08T19:15:00.000Z')).toContain('2026');
  });
});

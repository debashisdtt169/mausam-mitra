import { useQuery } from '@tanstack/react-query';
import { fetchOpenMeteoGrid } from '../lib/openMeteo';

export interface BoundsBox {
  south: number;
  west: number;
  north: number;
  east: number;
}

/**
 * Generates an evenly spaced ~40-point (8x5) sample grid clipped to India bounds.
 */
export function buildSampleGrid(bounds: BoundsBox): Array<{ lat: number; lng: number }> {
  const south = Math.max(6.5, bounds.south);
  const north = Math.min(36.5, bounds.north);
  const west = Math.max(68.0, bounds.west);
  const east = Math.min(97.5, bounds.east);

  if (north <= south || east <= west) return [];

  const rows = 5;
  const cols = 8;
  const pts: Array<{ lat: number; lng: number }> = [];
  for (let r = 0; r < rows; r++) {
    const lat = south + ((r + 0.5) / rows) * (north - south);
    for (let c = 0; c < cols; c++) {
      const lng = west + ((c + 0.5) / cols) * (east - west);
      pts.push({
        lat: Math.round(lat * 100) / 100,
        lng: Math.round(lng * 100) / 100,
      });
    }
  }
  return pts;
}

export function useViewportGrid(bounds: BoundsBox | null, enabled: boolean) {
  const roundedKey = bounds
    ? `${bounds.south.toFixed(1)},${bounds.west.toFixed(1)},${bounds.north.toFixed(
        1
      )},${bounds.east.toFixed(1)}`
    : 'none';

  return useQuery({
    queryKey: ['viewport-grid', roundedKey],
    enabled: Boolean(bounds) && enabled,
    staleTime: 10 * 60 * 1000,
    queryFn: ({ signal }) => fetchOpenMeteoGrid(buildSampleGrid(bounds!), signal),
  });
}

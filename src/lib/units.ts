import type { PrecipUnit, TempUnit, WindUnit } from './types';

export function formatTemp(tempC: number, unit: TempUnit, decimals = 0): string {
  const val = unit === 'F' ? (tempC * 9) / 5 + 32 : tempC;
  return `${val.toFixed(decimals)}°${unit}`;
}

export function convertTempValue(tempC: number, unit: TempUnit): number {
  return unit === 'F' ? Math.round(((tempC * 9) / 5 + 32) * 10) / 10 : Math.round(tempC * 10) / 10;
}

export function formatWind(kmh: number, unit: WindUnit): string {
  if (unit === 'ms') {
    return `${(kmh / 3.6).toFixed(1)} m/s`;
  }
  return `${Math.round(kmh)} km/h`;
}

export function formatPrecip(mm: number, unit: PrecipUnit): string {
  if (unit === 'in') {
    return `${(mm / 25.4).toFixed(2)} in`;
  }
  return `${mm.toFixed(1)} mm`;
}

export function formatTimeIst(isoOrDate: string | Date): string {
  const d = typeof isoOrDate === 'string' ? new Date(isoOrDate) : isoOrDate;
  if (Number.isNaN(d.getTime())) return '--:--';
  return new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  }).format(d);
}

export function formatShortHourIst(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '--';
  return new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    hour: 'numeric',
    hour12: true,
  }).format(d);
}

export function formatDayIst(iso: string, locale = 'en-IN'): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat(locale, {
    timeZone: 'Asia/Kolkata',
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  }).format(d);
}

export function getCurrentIstParts(now = new Date()): { month: number; hourIst: number } {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Kolkata',
    month: 'numeric',
    hour: 'numeric',
    hour12: false,
  }).formatToParts(now);

  const month = Number(parts.find((p) => p.type === 'month')?.value ?? '1');
  const hour = Number(parts.find((p) => p.type === 'hour')?.value ?? '12') % 24;
  return { month, hourIst: hour };
}

export function cardinalDirection(deg: number): string {
  const dirs = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
  const idx = Math.round((((deg % 360) + 360) % 360) / 22.5) % 16;
  return dirs[idx] ?? 'N';
}

export function roundCellCoord(val: number): number {
  return Math.round(val * 100) / 100;
}

export function cellKey(lat: number, lng: number): string {
  return `${roundCellCoord(lat).toFixed(2)},${roundCellCoord(lng).toFixed(2)}`;
}

import type { ClimateNormalData } from './types';
import { CellTtlCache } from './cache';

const ARCHIVE_URL = 'https://archive-api.open-meteo.com/v1/archive';
const normalsCache = new CellTtlCache<ClimateNormalData>(12 * 60 * 60 * 1000);

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function getCurrentMonthDayIst(): { year: number; month: number; day: number } {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
  }).formatToParts(new Date());
  return {
    year: Number(parts.find((p) => p.type === 'year')?.value ?? '2025'),
    month: Number(parts.find((p) => p.type === 'month')?.value ?? '6'),
    day: Number(parts.find((p) => p.type === 'day')?.value ?? '15'),
  };
}

function dayOfYear(month: number, day: number): number {
  const d = new Date(Date.UTC(2023, month - 1, day));
  const start = new Date(Date.UTC(2023, 0, 0));
  return Math.floor((d.getTime() - start.getTime()) / 86400_000);
}

/**
 * Fetches ERA5 multi-year climatology (2015 to yesterday) in a single HTTP request,
 * cached per 0.25° ERA5 grid cell for 12 hours to avoid 429 rate limits.
 */
export async function fetchEra5Normals(
  lat: number,
  lng: number,
  last7DaysRainMm: number,
  elevationM: number,
  signal?: AbortSignal
): Promise<ClimateNormalData> {
  // Snap to 0.25 deg ERA5 grid
  const gridLat = Math.round(lat * 4) / 4;
  const gridLng = Math.round(lng * 4) / 4;
  const key = `${gridLat.toFixed(2)},${gridLng.toFixed(2)}`;
  const cached = normalsCache.get(key);
  if (cached) {
    return { ...cached, last7DaysRainMm };
  }

  const { year, month, day } = getCurrentMonthDayIst();
  const todayDoy = dayOfYear(month, day);
  const seasonStartMonth = month <= 2 ? 1 : month <= 5 ? 3 : month <= 9 ? 6 : 10;
  const seasonStartDoy = dayOfYear(seasonStartMonth, 1);

  const yesterday = new Date(Date.now() - 2 * 86400_000);
  const endStr = `${yesterday.getUTCFullYear()}-${pad2(
    yesterday.getUTCMonth() + 1
  )}-${pad2(yesterday.getUTCDate())}`;
  const startStr = `${Math.max(2015, year - 10)}-01-01`;

  let maxSum = 0;
  let minSum = 0;
  let tempCount = 0;
  const rainByYearWeek = new Map<number, number>();
  const rainByYearSeason = new Map<number, number>();
  let curSeasonRain = 0;

  try {
    const u = new URL(ARCHIVE_URL);
    u.searchParams.set('latitude', gridLat.toFixed(2));
    u.searchParams.set('longitude', gridLng.toFixed(2));
    u.searchParams.set('start_date', startStr);
    u.searchParams.set('end_date', endStr);
    u.searchParams.set('daily', 'temperature_2m_max,temperature_2m_min,precipitation_sum');
    u.searchParams.set('timezone', 'Asia/Kolkata');

    const res = await fetch(u.toString(), { signal });
    if (res.ok) {
      const json = (await res.json()) as {
        daily?: {
          time?: string[];
          temperature_2m_max?: Array<number | null>;
          temperature_2m_min?: Array<number | null>;
          precipitation_sum?: Array<number | null>;
        };
      };

      const times = json.daily?.time ?? [];
      const maxs = json.daily?.temperature_2m_max ?? [];
      const mins = json.daily?.temperature_2m_min ?? [];
      const rains = json.daily?.precipitation_sum ?? [];

      for (let i = 0; i < times.length; i++) {
        const t = times[i]!;
        const y = Number(t.slice(0, 4));
        const m = Number(t.slice(5, 7));
        const d = Number(t.slice(8, 10));
        const doy = dayOfYear(m, d);
        const rain = typeof rains[i] === 'number' ? rains[i]! : 0;

        // 7-day window around today's date (handles year boundary cleanly)
        const diff = Math.min(Math.abs(doy - todayDoy), 365 - Math.abs(doy - todayDoy));
        if (diff <= 3 && y < year) {
          if (typeof maxs[i] === 'number' && typeof mins[i] === 'number') {
            maxSum += maxs[i]!;
            minSum += mins[i]!;
            tempCount++;
          }
          rainByYearWeek.set(y, (rainByYearWeek.get(y) ?? 0) + rain);
        }

        // Season-to-date window (same day-of-year range across historical years vs current year)
        if (doy >= seasonStartDoy && doy <= todayDoy) {
          if (y === year) {
            curSeasonRain += rain;
          } else {
            rainByYearSeason.set(y, (rainByYearSeason.get(y) ?? 0) + rain);
          }
        }
      }
    }
  } catch (err) {
    if ((err as Error).name === 'AbortError') throw err;
  }

  const weekVals = Array.from(rainByYearWeek.values());
  const normalWeekRainMm =
    weekVals.length > 0
      ? Math.round((weekVals.reduce((a, b) => a + b, 0) / weekVals.length) * 10) / 10
      : 10;

  const seasonVals = Array.from(rainByYearSeason.values());
  const normalSeasonRainMm =
    seasonVals.length > 0
      ? Math.round((seasonVals.reduce((a, b) => a + b, 0) / seasonVals.length) * 10) / 10
      : Math.max(normalWeekRainMm * 4, 10);

  const result: ClimateNormalData = {
    normalMaxTempC: tempCount > 0 ? Math.round((maxSum / tempCount) * 10) / 10 : 30,
    normalMinTempC: tempCount > 0 ? Math.round((minSum / tempCount) * 10) / 10 : 18,
    normalWeekRainMm,
    normalSeasonRainMm,
    last7DaysRainMm,
    seasonToDateRainMm: Math.round((curSeasonRain + last7DaysRainMm * 0.25) * 10) / 10,
    elevationM,
  };

  normalsCache.set(key, result);
  return result;
}

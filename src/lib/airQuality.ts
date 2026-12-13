import type { AirQualityData } from './types';

/**
 * Free, key-less air quality from Open-Meteo (CAMS model), converted to India's
 * National AQI (CPCB) sub-indices for PM2.5 and PM10.
 */
const ENDPOINT = 'https://air-quality-api.open-meteo.com/v1/air-quality';

type Bp = [cLo: number, cHi: number, iLo: number, iHi: number];

// CPCB NAQI breakpoints (24-h averages, µg/m³).
const PM25_BP: Bp[] = [
  [0, 30, 0, 50],
  [31, 60, 51, 100],
  [61, 90, 101, 200],
  [91, 120, 201, 300],
  [121, 250, 301, 400],
  [251, 500, 401, 500],
];
const PM10_BP: Bp[] = [
  [0, 50, 0, 50],
  [51, 100, 51, 100],
  [101, 250, 101, 200],
  [251, 350, 201, 300],
  [351, 430, 301, 400],
  [431, 1000, 401, 500],
];

function subIndex(c: number, bps: Bp[]): number {
  const v = Math.max(0, c);
  for (const [cLo, cHi, iLo, iHi] of bps) {
    if (v <= cHi) return Math.round(iLo + ((iHi - iLo) / (cHi - cLo)) * (Math.max(v, cLo) - cLo));
  }
  return 500;
}

function category(aqi: number): { name: string; advice: string } {
  if (aqi <= 50) return { name: 'Good', advice: 'Air is clean. Enjoy outdoor activity.' };
  if (aqi <= 100)
    return { name: 'Satisfactory', advice: 'Minor discomfort possible for very sensitive people.' };
  if (aqi <= 200)
    return {
      name: 'Moderate',
      advice: 'People with asthma, heart or lung disease should limit long outdoor exertion.',
    };
  if (aqi <= 300)
    return { name: 'Poor', advice: 'Reduce outdoor exercise; sensitive groups should stay indoors.' };
  if (aqi <= 400)
    return { name: 'Very Poor', advice: 'Avoid outdoor activity; wear an N95 mask if you must go out.' };
  return { name: 'Severe', advice: 'Health emergency level. Stay indoors and keep windows closed.' };
}

const avg = (xs: Array<number | null | undefined>): number | null => {
  const v = xs.filter((x): x is number => typeof x === 'number' && Number.isFinite(x));
  return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null;
};

export async function fetchIndiaAirQuality(
  lat: number,
  lng: number,
  signal?: AbortSignal
): Promise<AirQualityData | null> {
  const url = new URL(ENDPOINT);
  url.searchParams.set('latitude', lat.toFixed(3));
  url.searchParams.set('longitude', lng.toFixed(3));
  url.searchParams.set('hourly', 'pm2_5,pm10');
  url.searchParams.set('current', 'pm2_5,pm10');
  url.searchParams.set('past_days', '1');
  url.searchParams.set('forecast_days', '1');
  url.searchParams.set('timezone', 'Asia/Kolkata');

  const res = await fetch(url.toString(), { signal });
  if (!res.ok) return null;
  const data = (await res.json()) as {
    current?: { pm2_5?: number; pm10?: number; time?: string };
    hourly?: { time?: string[]; pm2_5?: Array<number | null>; pm10?: Array<number | null> };
  };

  // 24-hour rolling average ending at the current hour, as CPCB uses.
  const times = data.hourly?.time ?? [];
  const nowIdx = Math.max(
    0,
    data.current?.time ? times.findIndex((t) => t >= data.current!.time!.slice(0, 13)) : times.length - 1
  );
  const end = nowIdx > 0 ? nowIdx + 1 : times.length;
  const start = Math.max(0, end - 24);
  const pm25 = avg((data.hourly?.pm2_5 ?? []).slice(start, end)) ?? data.current?.pm2_5 ?? null;
  const pm10 = avg((data.hourly?.pm10 ?? []).slice(start, end)) ?? data.current?.pm10 ?? null;
  if (pm25 == null && pm10 == null) return null;

  const i25 = pm25 != null ? subIndex(pm25, PM25_BP) : -1;
  const i10 = pm10 != null ? subIndex(pm10, PM10_BP) : -1;
  const aqi = Math.max(i25, i10);
  const cat = category(aqi);

  return {
    aqi,
    scaleName: 'India NAQI (est. from CAMS)',
    category: cat.name,
    dominantPollutant: i25 >= i10 ? 'PM2.5' : 'PM10',
    healthRecommendation: cat.advice,
    pm25: pm25 ?? undefined,
    pm10: pm10 ?? undefined,
    source: 'open-meteo',
  };
}

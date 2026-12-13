import type { DailyWeatherPoint, HourlyWeatherPoint, LanguageCode, ModelComparisonRow, ViewportGridPoint } from './types';

const OPEN_METEO_FORECAST = 'https://api.open-meteo.com/v1/forecast';

const HOURLY_VARS = [
  'temperature_2m',
  'apparent_temperature',
  'relative_humidity_2m',
  'dew_point_2m',
  'precipitation_probability',
  'precipitation',
  'rain',
  'showers',
  'snowfall',
  'snow_depth',
  'weather_code',
  'pressure_msl',
  'cloud_cover',
  'visibility',
  'wind_speed_10m',
  'wind_direction_10m',
  'wind_gusts_10m',
  'uv_index',
  'cape',
  'is_day',
].join(',');

export interface OpenMeteoBundle {
  elevationM: number;
  current: {
    tempC: number;
    feelsLikeC: number;
    humidity: number;
    dewPointC: number;
    windKmh: number;
    windGustKmh: number;
    windDirDeg: number;
    pressureHpa: number;
    visibilityM: number;
    uvIndex: number;
    cloudCover: number;
    precipProb: number;
    precip24hMm: number;
    snowfall24hCm: number;
    snowDepthCm: number;
    cape: number;
    weatherCode: number;
    isDay: boolean;
  };
  hourly48: HourlyWeatherPoint[];
  daily10: DailyWeatherPoint[];
  models: ModelComparisonRow[];
  last7DaysRainMm: number;
}

export function wmoCodeToLabel(code: number, language: LanguageCode = 'en'): string {
  const map: Record<string, { en: string; hi: string; bn: string }> = {
    clear: { en: 'Clear sky', hi: 'साफ़ आसमान', bn: 'পরিষ্কার আকাশ' },
    mainly_clear: { en: 'Mainly clear', hi: 'मुख्यतः साफ़', bn: 'প্রধানত পরিষ্কার' },
    partly_cloudy: { en: 'Partly cloudy', hi: 'आंशिक बादल', bn: 'আংশিক মেঘলা' },
    overcast: { en: 'Overcast', hi: 'घने बादल', bn: 'মেঘাচ্ছন্ন' },
    fog: { en: 'Fog', hi: 'कोहरा', bn: 'কুয়াশা' },
    drizzle: { en: 'Drizzle', hi: 'बूंदाबांदी', bn: 'গুঁড়ি গুঁড়ি বৃষ্টি' },
    rain: { en: 'Rain', hi: 'बारिश', bn: 'বৃষ্টি' },
    freezing_rain: { en: 'Freezing rain', hi: 'हिमपात युक्त बारिश', bn: 'হিমায়িত বৃষ্টি' },
    snow: { en: 'Snowfall', hi: 'हिमपात', bn: 'তুষারপাত' },
    showers: { en: 'Rain showers', hi: 'बौछारें', bn: 'বৃষ্টির ঝাপটা' },
    snow_showers: { en: 'Snow showers', hi: 'हिम बौछारें', bn: 'তুষার ঝাপটা' },
    thunderstorm: { en: 'Thunderstorm', hi: 'आंधी-तूफ़ान', bn: 'বজ্রবিদ্যুৎ-সহ ঝড়' },
    cloudy: { en: 'Cloudy', hi: 'बादल छाए हैं', bn: 'মেঘলা' },
  };
  let key = 'cloudy';
  if (code === 0) key = 'clear';
  else if (code === 1) key = 'mainly_clear';
  else if (code === 2) key = 'partly_cloudy';
  else if (code === 3) key = 'overcast';
  else if (code === 45 || code === 48) key = 'fog';
  else if (code >= 51 && code <= 55) key = 'drizzle';
  else if (code >= 61 && code <= 65) key = 'rain';
  else if (code >= 66 && code <= 67) key = 'freezing_rain';
  else if (code >= 71 && code <= 77) key = 'snow';
  else if (code >= 80 && code <= 82) key = 'showers';
  else if (code >= 85 && code <= 86) key = 'snow_showers';
  else if (code >= 95 && code <= 99) key = 'thunderstorm';
  return map[key]?.[language] ?? map[key]!.en;
}

const MODEL_SUFFIXES = ['ecmwf_ifs025', 'gfs_seamless', 'icon_seamless'] as const;

function getRawSeries(obj: Record<string, unknown>, baseKey: string, suffix: string): Array<number | null> {
  const arr = obj[`${baseKey}_${suffix}`];
  if (Array.isArray(arr)) {
    return arr.map((v) => (typeof v === 'number' && Number.isFinite(v) ? v : null));
  }
  return [];
}

/**
 * Merges across ecmwf_ifs025 -> gfs_seamless -> icon_seamless per index so fields missing
 * in one model (e.g. visibility in ECMWF) accurately fall back to GFS/ICON instead of 0.
 */
function buildMergedSeries(
  obj: Record<string, unknown>,
  baseKey: string,
  length: number,
  fallbackValue: number
): number[] {
  const candidates = MODEL_SUFFIXES.map((s) => getRawSeries(obj, baseKey, s));
  const plain = Array.isArray(obj[baseKey])
    ? (obj[baseKey] as unknown[]).map((v) => (typeof v === 'number' && Number.isFinite(v) ? v : null))
    : [];

  const out: number[] = new Array(length);
  for (let i = 0; i < length; i++) {
    let picked: number | null = null;
    for (const c of candidates) {
      if (i < c.length && c[i] !== null) {
        picked = c[i]!;
        break;
      }
    }
    if (picked === null && i < plain.length && plain[i] !== null) {
      picked = plain[i]!;
    }
    out[i] = picked ?? fallbackValue;
  }
  return out;
}

function getNullableNum(obj: Record<string, unknown>, baseKey: string, suffix: string, idx: number): number | null {
  const arr = obj[`${baseKey}_${suffix}`];
  if (Array.isArray(arr) && typeof arr[idx] === 'number' && Number.isFinite(arr[idx])) {
    return arr[idx] as number;
  }
  return null;
}

export async function fetchOpenMeteoForecast(
  lat: number,
  lng: number,
  language: LanguageCode = 'en',
  signal?: AbortSignal
): Promise<OpenMeteoBundle> {
  const url = new URL(OPEN_METEO_FORECAST);
  url.searchParams.set('latitude', lat.toFixed(4));
  url.searchParams.set('longitude', lng.toFixed(4));
  url.searchParams.set('models', 'ecmwf_ifs025,gfs_seamless,icon_seamless');
  url.searchParams.set('hourly', HOURLY_VARS);
  url.searchParams.set(
    'daily',
    'temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max,snowfall_sum,wind_speed_10m_max,wind_gusts_10m_max,weather_code,sunrise,sunset'
  );
  url.searchParams.set('past_days', '7');
  url.searchParams.set('forecast_days', '10');
  url.searchParams.set('timezone', 'Asia/Kolkata');

  const res = await fetch(url.toString(), { signal });
  if (!res.ok) {
    throw new Error(`Open-Meteo error: ${res.status}`);
  }
  const data = (await res.json()) as {
    elevation?: number;
    hourly?: Record<string, unknown> & { time?: string[] };
    daily?: Record<string, unknown> & { time?: string[] };
  };

  const elevationM = data.elevation ?? 0;
  const hourly = data.hourly ?? {};
  const times = (hourly.time as string[] | undefined) ?? [];

  const nowMs = Date.now();
  let curIdx = times.findIndex((t) => new Date(`${t}:00+05:30`).getTime() >= nowMs - 30 * 60 * 1000);
  if (curIdx < 0) curIdx = Math.max(0, Math.min(168, times.length - 1));

  const len = times.length;
  const tempArr = buildMergedSeries(hourly, 'temperature_2m', len, 25);
  const feelsArr = buildMergedSeries(hourly, 'apparent_temperature', len, tempArr[curIdx] ?? 25);
  const humArr = buildMergedSeries(hourly, 'relative_humidity_2m', len, 50);
  const dewArr = buildMergedSeries(hourly, 'dew_point_2m', len, 15);
  const probArr = buildMergedSeries(hourly, 'precipitation_probability', len, 0);
  const precipArr = buildMergedSeries(hourly, 'precipitation', len, 0);
  const snowArr = buildMergedSeries(hourly, 'snowfall', len, 0);
  const snowDepthArr = buildMergedSeries(hourly, 'snow_depth', len, 0);
  const codeArr = buildMergedSeries(hourly, 'weather_code', len, 0);
  const pressArr = buildMergedSeries(hourly, 'pressure_msl', len, 1013);
  const cloudArr = buildMergedSeries(hourly, 'cloud_cover', len, 0);
  const visArr = buildMergedSeries(hourly, 'visibility', len, 10000);
  const windArr = buildMergedSeries(hourly, 'wind_speed_10m', len, 8);
  const windDirArr = buildMergedSeries(hourly, 'wind_direction_10m', len, 0);
  const gustArr = buildMergedSeries(hourly, 'wind_gusts_10m', len, windArr[curIdx] ?? 12);
  const uvArr = buildMergedSeries(hourly, 'uv_index', len, 0);
  const capeArr = buildMergedSeries(hourly, 'cape', len, 0);
  const isDayArr = buildMergedSeries(hourly, 'is_day', len, 1);

  let precip24 = 0;
  let snow24 = 0;
  for (let i = curIdx; i < Math.min(times.length, curIdx + 24); i++) {
    precip24 += precipArr[i] ?? 0;
    snow24 += snowArr[i] ?? 0;
  }

  const hourly48: HourlyWeatherPoint[] = [];
  for (let i = curIdx; i < Math.min(times.length, curIdx + 48); i++) {
    const tIso = `${times[i]}:00+05:30`;
    const code = codeArr[i] ?? 0;
    hourly48.push({
      timeIso: tIso,
      tempC: tempArr[i] ?? 0,
      feelsLikeC: feelsArr[i] ?? tempArr[i] ?? 0,
      precipMm: precipArr[i] ?? 0,
      precipProb: probArr[i] ?? 0,
      snowCm: snowArr[i] ?? 0,
      windKmh: windArr[i] ?? 0,
      windGustKmh: gustArr[i] ?? windArr[i] ?? 0,
      windDirDeg: windDirArr[i] ?? 0,
      humidity: humArr[i] ?? 50,
      dewPointC: dewArr[i] ?? 15,
      uvIndex: uvArr[i] ?? 0,
      cloudCover: cloudArr[i] ?? 0,
      visibilityM: visArr[i] ?? 10000,
      pressureHpa: pressArr[i] ?? 1013,
      cape: capeArr[i] ?? 0,
      weatherCode: code,
      conditionText: wmoCodeToLabel(code, language),
      isDay: (isDayArr[i] ?? 1) === 1,
    });
  }

  const daily = data.daily ?? {};
  const dailyTimes = (daily.time as string[] | undefined) ?? [];
  const dLen = dailyTimes.length;
  const todayStr = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date());
  let todayDailyIdx = dailyTimes.findIndex((d) => d >= todayStr);
  if (todayDailyIdx < 0) todayDailyIdx = Math.max(0, dLen - 10);

  const dMax = buildMergedSeries(daily, 'temperature_2m_max', dLen, 28);
  const dMin = buildMergedSeries(daily, 'temperature_2m_min', dLen, 15);
  const dPrecip = buildMergedSeries(daily, 'precipitation_sum', dLen, 0);
  const dProb = buildMergedSeries(daily, 'precipitation_probability_max', dLen, 0);
  const dSnow = buildMergedSeries(daily, 'snowfall_sum', dLen, 0);
  const dWind = buildMergedSeries(daily, 'wind_speed_10m_max', dLen, 10);
  const dGust = buildMergedSeries(daily, 'wind_gusts_10m_max', dLen, 16);
  const dCode = buildMergedSeries(daily, 'weather_code', dLen, 0);

  const sunriseArr =
    (daily['sunrise_ecmwf_ifs025'] as string[] | undefined) ??
    (daily['sunrise_gfs_seamless'] as string[] | undefined) ??
    [];
  const sunsetArr =
    (daily['sunset_ecmwf_ifs025'] as string[] | undefined) ??
    (daily['sunset_gfs_seamless'] as string[] | undefined) ??
    [];

  let last7DaysRainMm = 0;
  for (let i = Math.max(0, todayDailyIdx - 7); i < todayDailyIdx; i++) {
    last7DaysRainMm += dPrecip[i] ?? 0;
  }

  const daily10: DailyWeatherPoint[] = [];
  for (let i = todayDailyIdx; i < Math.min(dLen, todayDailyIdx + 10); i++) {
    const code = dCode[i] ?? 0;
    daily10.push({
      dateIso: dailyTimes[i] ?? '',
      minTempC: dMin[i] ?? 15,
      maxTempC: dMax[i] ?? 28,
      precipMm: dPrecip[i] ?? 0,
      precipProb: dProb[i] ?? 0,
      snowCm: dSnow[i] ?? 0,
      windMaxKmh: dWind[i] ?? 0,
      windGustMaxKmh: dGust[i] ?? 0,
      weatherCode: code,
      conditionText: wmoCodeToLabel(code, language),
      sunriseIso: sunriseArr[i] ? `${sunriseArr[i]}:00+05:30` : undefined,
      sunsetIso: sunsetArr[i] ? `${sunsetArr[i]}:00+05:30` : undefined,
    });
  }

  const sum24 = (suffix: string, baseKey: string): number | null => {
    const arr = hourly[`${baseKey}_${suffix}`];
    if (!Array.isArray(arr)) return null;
    let total = 0;
    let hasValue = false;
    for (let i = curIdx; i < Math.min(arr.length, curIdx + 24); i++) {
      const v = arr[i];
      if (typeof v === 'number') {
        total += v;
        hasValue = true;
      }
    }
    return hasValue ? Math.round(total * 10) / 10 : null;
  };

  const models: ModelComparisonRow[] = [
    {
      model: 'ECMWF IFS 0.25°',
      tempC: getNullableNum(hourly, 'temperature_2m', 'ecmwf_ifs025', curIdx),
      precipProb: getNullableNum(hourly, 'precipitation_probability', 'ecmwf_ifs025', curIdx),
      precip24hMm: sum24('ecmwf_ifs025', 'precipitation'),
      windKmh: getNullableNum(hourly, 'wind_speed_10m', 'ecmwf_ifs025', curIdx),
      snowCm: sum24('ecmwf_ifs025', 'snowfall'),
    },
    {
      model: 'GFS Seamless',
      tempC: getNullableNum(hourly, 'temperature_2m', 'gfs_seamless', curIdx),
      precipProb: getNullableNum(hourly, 'precipitation_probability', 'gfs_seamless', curIdx),
      precip24hMm: sum24('gfs_seamless', 'precipitation'),
      windKmh: getNullableNum(hourly, 'wind_speed_10m', 'gfs_seamless', curIdx),
      snowCm: sum24('gfs_seamless', 'snowfall'),
    },
    {
      model: 'ICON Seamless',
      tempC: getNullableNum(hourly, 'temperature_2m', 'icon_seamless', curIdx),
      precipProb: getNullableNum(hourly, 'precipitation_probability', 'icon_seamless', curIdx),
      precip24hMm: sum24('icon_seamless', 'precipitation'),
      windKmh: getNullableNum(hourly, 'wind_speed_10m', 'icon_seamless', curIdx),
      snowCm: sum24('icon_seamless', 'snowfall'),
    },
  ];

  return {
    elevationM,
    current: {
      tempC: tempArr[curIdx] ?? 25,
      feelsLikeC: feelsArr[curIdx] ?? tempArr[curIdx] ?? 25,
      humidity: humArr[curIdx] ?? 50,
      dewPointC: dewArr[curIdx] ?? 15,
      windKmh: windArr[curIdx] ?? 8,
      windGustKmh: gustArr[curIdx] ?? windArr[curIdx] ?? 12,
      windDirDeg: windDirArr[curIdx] ?? 0,
      pressureHpa: pressArr[curIdx] ?? 1013,
      visibilityM: visArr[curIdx] ?? 10000,
      uvIndex: uvArr[curIdx] ?? 0,
      cloudCover: cloudArr[curIdx] ?? 0,
      precipProb: probArr[curIdx] ?? 0,
      precip24hMm: Math.round(precip24 * 10) / 10,
      snowfall24hCm: Math.round(snow24 * 10) / 10,
      snowDepthCm: (snowDepthArr[curIdx] ?? 0) * 100,
      cape: capeArr[curIdx] ?? 0,
      weatherCode: codeArr[curIdx] ?? 0,
      isDay: (isDayArr[curIdx] ?? 1) === 1,
    },
    hourly48,
    daily10,
    models,
    last7DaysRainMm: Math.round(last7DaysRainMm * 10) / 10,
  };
}

export async function fetchOpenMeteoGrid(
  points: Array<{ lat: number; lng: number }>,
  signal?: AbortSignal
): Promise<ViewportGridPoint[]> {
  if (points.length === 0) return [];
  const lats = points.map((p) => p.lat.toFixed(2)).join(',');
  const lngs = points.map((p) => p.lng.toFixed(2)).join(',');

  const url = new URL(OPEN_METEO_FORECAST);
  url.searchParams.set('latitude', lats);
  url.searchParams.set('longitude', lngs);
  url.searchParams.set(
    'current',
    'temperature_2m,wind_speed_10m,wind_direction_10m,precipitation_probability,weather_code'
  );
  url.searchParams.set('timezone', 'Asia/Kolkata');

  const res = await fetch(url.toString(), { signal });
  if (!res.ok) return [];
  const json = (await res.json()) as
    | Array<{
        latitude: number;
        longitude: number;
        current?: {
          temperature_2m?: number;
          wind_speed_10m?: number;
          wind_direction_10m?: number;
          precipitation_probability?: number;
          weather_code?: number;
        };
      }>
    | {
        latitude: number;
        longitude: number;
        current?: {
          temperature_2m?: number;
          wind_speed_10m?: number;
          wind_direction_10m?: number;
          precipitation_probability?: number;
          weather_code?: number;
        };
      };

  const list = Array.isArray(json) ? json : [json];
  return list.map((item, idx) => ({
    lat: points[idx]?.lat ?? item.latitude,
    lng: points[idx]?.lng ?? item.longitude,
    tempC: item.current?.temperature_2m ?? 25,
    windKmh: item.current?.wind_speed_10m ?? 8,
    windDirDeg: item.current?.wind_direction_10m ?? 0,
    precipProb: item.current?.precipitation_probability ?? 0,
    weatherCode: item.current?.weather_code ?? 0,
  }));
}

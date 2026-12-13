import type { DailyWeatherPoint, HourlyWeatherPoint } from './types';

const WEATHER_BASE = 'https://weather.googleapis.com/v1';

interface GoogleTemp {
  degrees?: number;
  unit?: string;
}

interface GoogleSpeed {
  value?: number;
  unit?: string;
}

interface GoogleWind {
  speed?: GoogleSpeed;
  gust?: GoogleSpeed;
  direction?: { degrees?: number; cardinal?: string };
}

interface GoogleCondition {
  iconBaseUri?: string;
  description?: { text?: string; languageCode?: string };
  type?: string;
}

interface GooglePrecipitation {
  probability?: { percent?: number; type?: string };
  qpf?: { quantity?: number; unit?: string };
  snowQpf?: { quantity?: number; unit?: string };
}

export interface GoogleCurrentResponse {
  currentTime?: string;
  isDaytime?: boolean;
  weatherCondition?: GoogleCondition;
  temperature?: GoogleTemp;
  feelsLikeTemperature?: GoogleTemp;
  relativeHumidity?: number;
  wind?: GoogleWind;
  dewPoint?: GoogleTemp;
  uvIndex?: number;
  cloudCover?: number;
  airPressure?: { meanSeaLevelMillibars?: number };
  visibility?: { distance?: number; unit?: string };
  precipitation?: GooglePrecipitation;
  currentConditionsHistory?: {
    temperatureChange?: GoogleTemp;
    maxTemperature?: GoogleTemp;
    minTemperature?: GoogleTemp;
    qpf?: { quantity?: number; unit?: string };
  };
}

interface GoogleForecastHour {
  interval?: { startTime?: string; endTime?: string };
  isDaytime?: boolean;
  weatherCondition?: GoogleCondition;
  temperature?: GoogleTemp;
  feelsLikeTemperature?: GoogleTemp;
  dewPoint?: GoogleTemp;
  relativeHumidity?: number;
  uvIndex?: number;
  precipitation?: GooglePrecipitation;
  thunderstormProbability?: number;
  airPressure?: { meanSeaLevelMillibars?: number };
  wind?: GoogleWind;
  visibility?: { distance?: number; unit?: string };
  cloudCover?: number;
}

interface GoogleForecastDay {
  interval?: { startTime?: string; endTime?: string };
  displayDate?: { year: number; month: number; day: number };
  daytimeForecast?: {
    weatherCondition?: GoogleCondition;
    precipitation?: GooglePrecipitation;
    wind?: GoogleWind;
    relativeHumidity?: number;
    uvIndex?: number;
    cloudCover?: number;
  };
  nighttimeForecast?: {
    weatherCondition?: GoogleCondition;
    precipitation?: GooglePrecipitation;
    wind?: GoogleWind;
  };
  maxTemperature?: GoogleTemp;
  minTemperature?: GoogleTemp;
  sunEvents?: {
    sunriseTime?: string;
    sunsetTime?: string;
  };
  moonEvents?: {
    moonPhase?: string;
  };
}

function getApiKey(): string {
  return import.meta.env.VITE_GOOGLE_MAPS_API_KEY ?? '';
}

function toKmPerHour(speed?: GoogleSpeed): number {
  const val = speed?.value ?? 0;
  if (speed?.unit === 'MILES_PER_HOUR') return val * 1.60934;
  return val;
}

function toMetersVisibility(vis?: { distance?: number; unit?: string }): number {
  if (!vis || vis.distance == null) return 10000;
  if (vis.unit === 'MILES') return vis.distance * 1609.34;
  if (vis.unit === 'KILOMETERS') return vis.distance * 1000;
  return vis.distance;
}

function toMillimeters(qpf?: { quantity?: number; unit?: string }): number {
  const q = qpf?.quantity ?? 0;
  if (qpf?.unit === 'INCHES') return q * 25.4;
  return q;
}

function mapGoogleConditionToWmo(type?: string): number {
  switch (type) {
    case 'CLEAR':
    case 'MOSTLY_CLEAR':
      return 0;
    case 'PARTLY_CLOUDY':
      return 2;
    case 'MOSTLY_CLOUDY':
    case 'CLOUDY':
      return 3;
    case 'FOG':
    case 'HAZE':
      return 45;
    case 'LIGHT_RAIN':
    case 'DRIZZLE':
      return 61;
    case 'RAIN':
    case 'SHOWERS':
    case 'SCATTERED_SHOWERS':
      return 63;
    case 'HEAVY_RAIN':
      return 65;
    case 'SNOW':
    case 'LIGHT_SNOW':
    case 'HEAVY_SNOW':
      return 73;
    case 'THUNDERSTORM':
    case 'THUNDERSHOWER':
      return 95;
    default:
      return 1;
  }
}

export async function fetchGoogleCurrentConditions(
  lat: number,
  lng: number,
  languageCode: string,
  signal?: AbortSignal
): Promise<GoogleCurrentResponse | null> {
  const key = getApiKey();
  if (!key) return null;

  const url = new URL(`${WEATHER_BASE}/currentConditions:lookup`);
  url.searchParams.set('key', key);
  url.searchParams.set('location.latitude', lat.toFixed(4));
  url.searchParams.set('location.longitude', lng.toFixed(4));
  url.searchParams.set('unitsSystem', 'METRIC');
  url.searchParams.set('languageCode', languageCode);

  const res = await fetch(url.toString(), { signal });
  if (!res.ok) return null;
  return (await res.json()) as GoogleCurrentResponse;
}

export async function fetchGoogleForecastHours(
  lat: number,
  lng: number,
  languageCode: string,
  hours = 48,
  signal?: AbortSignal
): Promise<HourlyWeatherPoint[]> {
  const key = getApiKey();
  if (!key) return [];

  const collected: GoogleForecastHour[] = [];
  let pageToken: string | undefined;
  const maxPages = Math.ceil(Math.min(hours, 240) / 24);

  for (let page = 0; page < maxPages; page++) {
    const url = new URL(`${WEATHER_BASE}/forecast/hours:lookup`);
    url.searchParams.set('key', key);
    url.searchParams.set('location.latitude', lat.toFixed(4));
    url.searchParams.set('location.longitude', lng.toFixed(4));
    url.searchParams.set('hours', String(Math.min(hours, 240)));
    url.searchParams.set('pageSize', '24');
    url.searchParams.set('unitsSystem', 'METRIC');
    url.searchParams.set('languageCode', languageCode);
    if (pageToken) url.searchParams.set('pageToken', pageToken);

    const res = await fetch(url.toString(), { signal });
    if (!res.ok) break;
    const data = (await res.json()) as {
      forecastHours?: GoogleForecastHour[];
      nextPageToken?: string;
    };
    if (data.forecastHours) collected.push(...data.forecastHours);
    if (!data.nextPageToken || collected.length >= hours) break;
    pageToken = data.nextPageToken;
  }

  return collected.slice(0, hours).map((h) => ({
    timeIso: h.interval?.startTime ?? new Date().toISOString(),
    tempC: h.temperature?.degrees ?? 0,
    feelsLikeC: h.feelsLikeTemperature?.degrees ?? h.temperature?.degrees ?? 0,
    precipMm: toMillimeters(h.precipitation?.qpf),
    precipProb: h.precipitation?.probability?.percent ?? 0,
    snowCm: toMillimeters(h.precipitation?.snowQpf) / 10,
    windKmh: toKmPerHour(h.wind?.speed),
    windGustKmh: toKmPerHour(h.wind?.gust),
    windDirDeg: h.wind?.direction?.degrees ?? 0,
    humidity: h.relativeHumidity ?? 50,
    dewPointC: h.dewPoint?.degrees ?? 15,
    uvIndex: h.uvIndex ?? 0,
    cloudCover: h.cloudCover ?? 0,
    visibilityM: toMetersVisibility(h.visibility),
    pressureHpa: h.airPressure?.meanSeaLevelMillibars ?? 1013,
    cape: (h.thunderstormProbability ?? 0) * 25,
    weatherCode: mapGoogleConditionToWmo(h.weatherCondition?.type),
    conditionText: h.weatherCondition?.description?.text ?? 'Clear',
    iconUri: h.weatherCondition?.iconBaseUri
      ? `${h.weatherCondition.iconBaseUri}.png`
      : undefined,
    isDay: h.isDaytime ?? true,
  }));
}

export async function fetchGoogleHistoryHours(
  lat: number,
  lng: number,
  languageCode: string,
  signal?: AbortSignal
): Promise<HourlyWeatherPoint[]> {
  const key = getApiKey();
  if (!key) return [];

  const url = new URL(`${WEATHER_BASE}/history/hours:lookup`);
  url.searchParams.set('key', key);
  url.searchParams.set('location.latitude', lat.toFixed(4));
  url.searchParams.set('location.longitude', lng.toFixed(4));
  url.searchParams.set('hours', '24');
  url.searchParams.set('pageSize', '24');
  url.searchParams.set('unitsSystem', 'METRIC');
  url.searchParams.set('languageCode', languageCode);

  const res = await fetch(url.toString(), { signal });
  if (!res.ok) return [];
  const data = (await res.json()) as { historyHours?: GoogleForecastHour[] };
  return (data.historyHours ?? []).map((h) => ({
    timeIso: h.interval?.startTime ?? new Date().toISOString(),
    tempC: h.temperature?.degrees ?? 0,
    feelsLikeC: h.feelsLikeTemperature?.degrees ?? h.temperature?.degrees ?? 0,
    precipMm: toMillimeters(h.precipitation?.qpf),
    precipProb: h.precipitation?.probability?.percent ?? 0,
    snowCm: toMillimeters(h.precipitation?.snowQpf) / 10,
    windKmh: toKmPerHour(h.wind?.speed),
    windGustKmh: toKmPerHour(h.wind?.gust),
    windDirDeg: h.wind?.direction?.degrees ?? 0,
    humidity: h.relativeHumidity ?? 50,
    dewPointC: h.dewPoint?.degrees ?? 15,
    uvIndex: h.uvIndex ?? 0,
    cloudCover: h.cloudCover ?? 0,
    visibilityM: toMetersVisibility(h.visibility),
    pressureHpa: h.airPressure?.meanSeaLevelMillibars ?? 1013,
    cape: 0,
    weatherCode: mapGoogleConditionToWmo(h.weatherCondition?.type),
    conditionText: h.weatherCondition?.description?.text ?? 'Clear',
    iconUri: h.weatherCondition?.iconBaseUri
      ? `${h.weatherCondition.iconBaseUri}.png`
      : undefined,
    isDay: h.isDaytime ?? true,
  }));
}

export async function fetchGoogleForecastDays(
  lat: number,
  lng: number,
  languageCode: string,
  signal?: AbortSignal
): Promise<DailyWeatherPoint[]> {
  const key = getApiKey();
  if (!key) return [];

  const url = new URL(`${WEATHER_BASE}/forecast/days:lookup`);
  url.searchParams.set('key', key);
  url.searchParams.set('location.latitude', lat.toFixed(4));
  url.searchParams.set('location.longitude', lng.toFixed(4));
  url.searchParams.set('days', '10');
  url.searchParams.set('pageSize', '10');
  url.searchParams.set('unitsSystem', 'METRIC');
  url.searchParams.set('languageCode', languageCode);

  const res = await fetch(url.toString(), { signal });
  if (!res.ok) return [];
  const data = (await res.json()) as { forecastDays?: GoogleForecastDay[] };

  return (data.forecastDays ?? []).map((d) => {
    const dateStr = d.displayDate
      ? `${d.displayDate.year}-${String(d.displayDate.month).padStart(2, '0')}-${String(
          d.displayDate.day
        ).padStart(2, '0')}`
      : d.interval?.startTime?.slice(0, 10) ?? '';
    const dayRain = toMillimeters(d.daytimeForecast?.precipitation?.qpf);
    const nightRain = toMillimeters(d.nighttimeForecast?.precipitation?.qpf);
    const daySnow = toMillimeters(d.daytimeForecast?.precipitation?.snowQpf) / 10;
    const nightSnow = toMillimeters(d.nighttimeForecast?.precipitation?.snowQpf) / 10;
    const prob = Math.max(
      d.daytimeForecast?.precipitation?.probability?.percent ?? 0,
      d.nighttimeForecast?.precipitation?.probability?.percent ?? 0
    );
    return {
      dateIso: dateStr,
      minTempC: d.minTemperature?.degrees ?? 0,
      maxTempC: d.maxTemperature?.degrees ?? 0,
      precipMm: dayRain + nightRain,
      precipProb: prob,
      snowCm: daySnow + nightSnow,
      windMaxKmh: Math.max(
        toKmPerHour(d.daytimeForecast?.wind?.speed),
        toKmPerHour(d.nighttimeForecast?.wind?.speed)
      ),
      windGustMaxKmh: Math.max(
        toKmPerHour(d.daytimeForecast?.wind?.gust),
        toKmPerHour(d.nighttimeForecast?.wind?.gust)
      ),
      weatherCode: mapGoogleConditionToWmo(d.daytimeForecast?.weatherCondition?.type),
      conditionText: d.daytimeForecast?.weatherCondition?.description?.text ?? 'Clear',
      iconUri: d.daytimeForecast?.weatherCondition?.iconBaseUri
        ? `${d.daytimeForecast.weatherCondition.iconBaseUri}.png`
        : undefined,
      sunriseIso: d.sunEvents?.sunriseTime,
      sunsetIso: d.sunEvents?.sunsetTime,
      moonPhase: d.moonEvents?.moonPhase,
    };
  });
}

export function extractGoogleCurrentMetrics(cur: GoogleCurrentResponse | null) {
  if (!cur) return null;
  return {
    tempC: cur.temperature?.degrees ?? null,
    feelsLikeC: cur.feelsLikeTemperature?.degrees ?? null,
    humidity: cur.relativeHumidity ?? null,
    dewPointC: cur.dewPoint?.degrees ?? null,
    windKmh: cur.wind?.speed ? toKmPerHour(cur.wind.speed) : null,
    windGustKmh: cur.wind?.gust ? toKmPerHour(cur.wind.gust) : null,
    windDirDeg: cur.wind?.direction?.degrees ?? null,
    pressureHpa: cur.airPressure?.meanSeaLevelMillibars ?? null,
    visibilityM: cur.visibility ? toMetersVisibility(cur.visibility) : null,
    uvIndex: cur.uvIndex ?? null,
    cloudCover: cur.cloudCover ?? null,
    precipProb: cur.precipitation?.probability?.percent ?? null,
    precip24hMm: cur.currentConditionsHistory?.qpf
      ? toMillimeters(cur.currentConditionsHistory.qpf)
      : null,
    todayMaxC: cur.currentConditionsHistory?.maxTemperature?.degrees ?? null,
    todayMinC: cur.currentConditionsHistory?.minTemperature?.degrees ?? null,
    weatherCode: mapGoogleConditionToWmo(cur.weatherCondition?.type),
    conditionText: cur.weatherCondition?.description?.text ?? null,
    iconUri: cur.weatherCondition?.iconBaseUri
      ? `${cur.weatherCondition.iconBaseUri}.png`
      : undefined,
    isDay: cur.isDaytime ?? true,
  };
}

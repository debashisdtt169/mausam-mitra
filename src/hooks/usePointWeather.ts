import { useQuery } from '@tanstack/react-query';
import {
  extractGoogleCurrentMetrics,
  type fetchGoogleForecastDays,
  type fetchGoogleForecastHours,
  type fetchGoogleHistoryHours,
} from '../lib/googleWeather';
import { fetchOpenMeteoForecast } from '../lib/openMeteo';
import { fetchEra5Normals } from '../lib/normals';
import { fetchIndiaAirQuality } from '../lib/airQuality';
import { reverseGeocodePlace } from '../lib/geocode';
import { evaluateIndiaWeather, type IndiaWeatherReport } from '../lib/indiaWeather';
import { cellKey, getCurrentIstParts, roundCellCoord } from '../lib/units';
import type { LanguageCode, ModelComparisonRow, PlaceInfo, PointWeatherBundle } from '../lib/types';

export interface FullPointWeatherResult {
  weather: PointWeatherBundle;
  place: PlaceInfo;
  intelligence: IndiaWeatherReport;
}

export async function fetchPointWeatherBundle(
  rawLat: number,
  rawLng: number,
  zoom: number,
  language: LanguageCode,
  signal?: AbortSignal
): Promise<FullPointWeatherResult> {
  const lat = roundCellCoord(rawLat);
  const lng = roundCellCoord(rawLng);

  const [
    googleCurrentRes,
    googleHoursRes,
    googleHistoryRes,
    googleDaysRes,
    openMeteo,
    airQuality,
    place,
  ] = await Promise.all([
    // Google Weather is disabled in the free build (no API key needed).
    Promise.resolve(null),
    Promise.resolve([] as Awaited<ReturnType<typeof fetchGoogleForecastHours>>),
    Promise.resolve([] as Awaited<ReturnType<typeof fetchGoogleHistoryHours>>),
    Promise.resolve([] as Awaited<ReturnType<typeof fetchGoogleForecastDays>>),
    fetchOpenMeteoForecast(lat, lng, language, signal),
    fetchIndiaAirQuality(lat, lng, signal).catch(() => null),
    reverseGeocodePlace(lat, lng, zoom, language, signal),
  ]);

  const normals = await fetchEra5Normals(
    lat,
    lng,
    openMeteo.last7DaysRainMm,
    openMeteo.elevationM,
    signal
  ).catch(() => null);

  const gCur = extractGoogleCurrentMetrics(googleCurrentRes);

  const sourceSummary: string[] = [];
  if (gCur) sourceSummary.push('Google Weather');
  sourceSummary.push('Open-Meteo (ECMWF/GFS/ICON)');
  if (normals) sourceSummary.push('ERA5');
  if (airQuality) sourceSummary.push('CAMS air quality');

  const todayMaxC =
    googleDaysRes[0]?.maxTempC ??
    openMeteo.daily10[0]?.maxTempC ??
    gCur?.todayMaxC ??
    openMeteo.current.tempC;
  const todayMinC =
    googleDaysRes[0]?.minTempC ??
    openMeteo.daily10[0]?.minTempC ??
    gCur?.todayMinC ??
    openMeteo.current.tempC;

  const googlePrecipProb = gCur?.precipProb ?? googleHoursRes[0]?.precipProb ?? null;
  const openMeteoPrecipProb = openMeteo.current.precipProb;

  const modelsDisagree =
    googlePrecipProb !== null && Math.abs(googlePrecipProb - openMeteoPrecipProb) > 30;
  const disagreementReason = modelsDisagree
    ? `Rain chance differs by ${Math.abs(
        Math.round(googlePrecipProb - openMeteoPrecipProb)
      )} pts (Google ${Math.round(googlePrecipProb)}% vs ECMWF ${Math.round(openMeteoPrecipProb)}%).`
    : undefined;

  const googleModelRow: ModelComparisonRow = {
    model: 'Google Weather',
    tempC: gCur?.tempC ?? null,
    precipProb: googlePrecipProb,
    precip24hMm:
      googleHoursRes.length > 0
        ? Math.round(
            googleHoursRes.slice(0, 24).reduce((acc, h) => acc + h.precipMm, 0) * 10
          ) / 10
        : gCur?.precip24hMm ?? null,
    windKmh: gCur?.windKmh ?? null,
    snowCm:
      googleHoursRes.length > 0
        ? Math.round(googleHoursRes.slice(0, 24).reduce((acc, h) => acc + h.snowCm, 0) * 10) / 10
        : null,
  };

  // Merge Google hours with Open-Meteo hours (Google primary, Open-Meteo fills CAPE/snow depth/gaps)
  const mergedHourly =
    googleHoursRes.length >= 24
      ? googleHoursRes.slice(0, 48).map((gh, idx) => {
          const om = openMeteo.hourly48[idx];
          return {
            ...gh,
            snowCm: Math.max(gh.snowCm, om?.snowCm ?? 0),
            cape: Math.max(gh.cape, om?.cape ?? 0),
          };
        })
      : openMeteo.hourly48;

  // Merge Google 10-day forecast with Open-Meteo 10-day forecast
  const mergedDaily =
    googleDaysRes.length >= 7
      ? googleDaysRes.map((gd, idx) => {
          const om = openMeteo.daily10[idx];
          return {
            ...gd,
            snowCm: Math.max(gd.snowCm, om?.snowCm ?? 0),
            sunriseIso: gd.sunriseIso ?? om?.sunriseIso,
            sunsetIso: gd.sunsetIso ?? om?.sunsetIso,
          };
        })
      : openMeteo.daily10;

  const currentPrecip24hMm =
    mergedDaily[0]?.precipMm ?? gCur?.precip24hMm ?? openMeteo.current.precip24hMm;
  const currentSnowfall24hCm = Math.max(
    mergedDaily[0]?.snowCm ?? 0,
    openMeteo.current.snowfall24hCm
  );

  const weather: PointWeatherBundle = {
    lat,
    lng,
    elevationM: openMeteo.elevationM,
    fetchedAt: Date.now(),
    sourceSummary,
    current: {
      tempC: gCur?.tempC ?? openMeteo.current.tempC,
      feelsLikeC: gCur?.feelsLikeC ?? openMeteo.current.feelsLikeC,
      humidity: gCur?.humidity ?? openMeteo.current.humidity,
      dewPointC: gCur?.dewPointC ?? openMeteo.current.dewPointC,
      windKmh: gCur?.windKmh ?? openMeteo.current.windKmh,
      windGustKmh: gCur?.windGustKmh ?? openMeteo.current.windGustKmh,
      windDirDeg: gCur?.windDirDeg ?? openMeteo.current.windDirDeg,
      pressureHpa: gCur?.pressureHpa ?? openMeteo.current.pressureHpa,
      visibilityM: Math.min(
        gCur?.visibilityM ?? openMeteo.current.visibilityM,
        openMeteo.current.visibilityM
      ),
      uvIndex: gCur?.uvIndex ?? openMeteo.current.uvIndex,
      cloudCover: gCur?.cloudCover ?? openMeteo.current.cloudCover,
      precipProb: googlePrecipProb ?? openMeteoPrecipProb,
      precip24hMm: currentPrecip24hMm,
      snowfall24hCm: currentSnowfall24hCm,
      snowDepthCm: openMeteo.current.snowDepthCm,
      cape: openMeteo.current.cape,
      weatherCode: gCur ? gCur.weatherCode : openMeteo.current.weatherCode,
      conditionText: gCur?.conditionText ?? openMeteo.hourly48[0]?.conditionText ?? 'Clear',
      iconUri: gCur?.iconUri,
      isDay: gCur?.isDay ?? openMeteo.current.isDay,
      sunriseIso: mergedDaily[0]?.sunriseIso,
      sunsetIso: mergedDaily[0]?.sunsetIso,
      moonPhase: mergedDaily[0]?.moonPhase,
      todayMaxC,
      todayMinC,
    },
    hourly48: mergedHourly,
    history24: googleHistoryRes,
    daily10: mergedDaily,
    models: gCur ? [googleModelRow, ...openMeteo.models] : openMeteo.models,
    modelsDisagree,
    disagreementReason,
    airQuality,
    normals,
  };

  const { month, hourIst } = getCurrentIstParts();
  const intelligence = evaluateIndiaWeather(
    {
      lat,
      lng,
      elevationM: weather.elevationM,
      month,
      hourIst,
      state: place.state,
      tempC: weather.current.tempC,
      maxTempC: weather.current.todayMaxC,
      minTempC: weather.current.todayMinC,
      normalMaxTempC: normals?.normalMaxTempC ?? null,
      normalMinTempC: normals?.normalMinTempC ?? null,
      humidity: weather.current.humidity,
      windKmh: weather.current.windKmh,
      windGustKmh: weather.current.windGustKmh,
      windDirDeg: weather.current.windDirDeg,
      precip24hMm: weather.current.precip24hMm,
      tomorrowPrecipMm: weather.daily10[1]?.precipMm ?? 0,
      precipProb: weather.current.precipProb,
      snowfallCm: weather.current.snowfall24hCm,
      snowDepthCm: weather.current.snowDepthCm,
      cape: weather.current.cape,
      weatherCode: weather.current.weatherCode,
      visibilityM: weather.current.visibilityM,
      last7DaysRainMm: normals?.last7DaysRainMm ?? openMeteo.last7DaysRainMm,
      normalWeekRainMm: normals?.normalWeekRainMm ?? null,
      seasonToDateRainMm: normals?.seasonToDateRainMm ?? null,
      normalSeasonRainMm: normals?.normalSeasonRainMm ?? null,
    },
    language
  );

  return { weather, place, intelligence };
}

export function usePointWeather(
  coords: { lat: number; lng: number } | null,
  zoom: number,
  language: LanguageCode
) {
  const key = coords ? cellKey(coords.lat, coords.lng) : 'none';
  const zoomTier = zoom <= 6 ? 1 : zoom <= 9 ? 2 : 3;

  return useQuery({
    queryKey: ['point-weather', key, zoomTier, language],
    enabled: Boolean(coords),
    staleTime: 10 * 60 * 1000,
    gcTime: 20 * 60 * 1000,
    queryFn: ({ signal }) =>
      fetchPointWeatherBundle(coords!.lat, coords!.lng, zoom, language, signal),
  });
}

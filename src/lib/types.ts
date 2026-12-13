export type LanguageCode = 'en' | 'hi' | 'bn';
export type TempUnit = 'C' | 'F';
export type WindUnit = 'kmh' | 'ms';
export type PrecipUnit = 'mm' | 'in';
export type MapStyleId = 'hybrid' | 'satellite' | 'terrain' | 'dark';

export interface Coordinates {
  lat: number;
  lng: number;
}

export interface PlaceInfo {
  displayName: string;
  locality?: string;
  district?: string;
  state?: string;
  country?: string;
  formattedAddress?: string;
  zoomLevelUsed: number;
}

export interface HourlyWeatherPoint {
  timeIso: string;
  tempC: number;
  feelsLikeC: number;
  precipMm: number;
  precipProb: number; // 0-100
  snowCm: number;
  windKmh: number;
  windGustKmh: number;
  windDirDeg: number;
  humidity: number;
  dewPointC: number;
  uvIndex: number;
  cloudCover: number;
  visibilityM: number;
  pressureHpa: number;
  cape: number;
  weatherCode: number;
  conditionText: string;
  iconUri?: string;
  isDay: boolean;
}

export interface DailyWeatherPoint {
  dateIso: string;
  minTempC: number;
  maxTempC: number;
  precipMm: number;
  precipProb: number;
  snowCm: number;
  windMaxKmh: number;
  windGustMaxKmh: number;
  weatherCode: number;
  conditionText: string;
  iconUri?: string;
  sunriseIso?: string;
  sunsetIso?: string;
  moonPhase?: string;
}

export interface ModelComparisonRow {
  model: 'Google Weather' | 'ECMWF IFS 0.25°' | 'GFS Seamless' | 'ICON Seamless';
  tempC: number | null;
  precipProb: number | null;
  precip24hMm: number | null;
  windKmh: number | null;
  snowCm: number | null;
}

export interface AirQualityData {
  aqi: number;
  scaleName: string; // e.g., "National Air Quality Index (IND_CPCB)" or "UAQI"
  category: string;
  dominantPollutant?: string;
  healthRecommendation?: string;
  pm25?: number;
  pm10?: number;
  source: 'google' | 'open-meteo' | 'unavailable';
}

export interface ClimateNormalData {
  normalMaxTempC: number;
  normalMinTempC: number;
  normalWeekRainMm: number;
  normalSeasonRainMm: number;
  last7DaysRainMm: number;
  seasonToDateRainMm: number;
  elevationM: number;
}

export interface PointWeatherBundle {
  lat: number;
  lng: number;
  elevationM: number;
  fetchedAt: number;
  sourceSummary: string[];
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
    conditionText: string;
    iconUri?: string;
    isDay: boolean;
    sunriseIso?: string;
    sunsetIso?: string;
    moonPhase?: string;
    todayMaxC: number;
    todayMinC: number;
  };
  hourly48: HourlyWeatherPoint[];
  history24: HourlyWeatherPoint[];
  daily10: DailyWeatherPoint[];
  models: ModelComparisonRow[];
  modelsDisagree: boolean;
  disagreementReason?: string;
  airQuality: AirQualityData | null;
  normals: ClimateNormalData | null;
}

export interface ViewportGridPoint {
  lat: number;
  lng: number;
  tempC: number;
  windKmh: number;
  windDirDeg: number;
  precipProb: number;
  weatherCode: number;
}

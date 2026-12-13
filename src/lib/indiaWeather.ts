import type { LanguageCode } from './types';

export type ImSeasonId = 'winter' | 'summer' | 'sw_monsoon' | 'ne_monsoon';

export type AlertSeverity = 'none' | 'advisory' | 'moderate' | 'severe' | 'extreme';

export interface DetectorResult {
  active: boolean;
  severity: AlertSeverity;
  label: string;
  explanation: string;
  metric?: string;
}

export interface MonsoonStatusResult extends DetectorResult {
  status: 'Active' | 'Normal' | 'Weak' | 'Break' | 'Off-season';
  departurePct: number | null;
  seasonToDateMm: number;
  seasonNormalMm: number;
  seasonDeparturePct: number | null;
}

export type RainfallCategoryId =
  | 'none'
  | 'very_light'
  | 'light'
  | 'moderate'
  | 'heavy'
  | 'very_heavy'
  | 'extremely_heavy';

export interface RainfallCategoryResult extends DetectorResult {
  category: RainfallCategoryId;
  categoryLabel: string;
  rain24hMm: number;
}

export interface SnowfallResult extends DetectorResult {
  snowfallCm: number;
  snowDepthCm: number;
  roadClosureRisk: boolean;
  himalayanRegion: boolean;
}

export interface ThunderstormResult extends DetectorResult {
  isKalbaisakhi: boolean;
}

export interface FogResult extends DetectorResult {
  isDense: boolean;
  visibilityM: number;
}

export interface IndiaWeatherInput {
  lat: number;
  lng: number;
  elevationM: number;
  month: number; // 1-12
  hourIst: number; // 0-23
  state?: string;
  tempC: number;
  maxTempC: number;
  minTempC: number;
  normalMaxTempC?: number | null;
  normalMinTempC?: number | null;
  humidity: number;
  windKmh: number;
  windGustKmh: number;
  windDirDeg: number; // meteorological: direction wind blows FROM (270 = West)
  precip24hMm: number;
  tomorrowPrecipMm?: number;
  precipProb: number;
  snowfallCm: number;
  snowDepthCm: number;
  cape: number;
  weatherCode: number;
  visibilityM: number;
  last7DaysRainMm?: number | null;
  normalWeekRainMm?: number | null;
  seasonToDateRainMm?: number | null;
  normalSeasonRainMm?: number | null;
}

export interface IndiaWeatherReport {
  season: {
    id: ImSeasonId;
    label: string;
    isNeMonsoonRegion: boolean;
  };
  isCoastal: boolean;
  isHills: boolean;
  heatwave: DetectorResult;
  coldWave: DetectorResult;
  coldDay: DetectorResult;
  loo: DetectorResult;
  seaBreeze: DetectorResult;
  monsoon: MonsoonStatusResult;
  rainfall: RainfallCategoryResult;
  snowfall: SnowfallResult;
  thunderstorm: ThunderstormResult;
  fog: FogResult;
  cycloneHint: DetectorResult;
  farmerTip: string;
  summarySentence: string;
}

/**
 * Simplified polyline segments of India's mainland and island coastlines (lat, lng).
 */
const INDIA_COAST_POLYLINES: Array<Array<[number, number]>> = [
  // Mainland west coast -> Kanyakumari -> east coast -> Sundarbans
  [
    [23.8, 68.5],
    [22.3, 69.0],
    [20.9, 70.4],
    [21.6, 72.2],
    [20.4, 72.8],
    [19.07, 72.87],
    [17.0, 73.3],
    [15.4, 73.8],
    [12.9, 74.8],
    [11.25, 75.77],
    [9.93, 76.26],
    [8.48, 76.95],
    [8.08, 77.55],
    [9.28, 79.31],
    [10.76, 79.84],
    [11.94, 79.83],
    [13.08, 80.27],
    [14.44, 80.15],
    [15.9, 80.8],
    [16.98, 82.24],
    [17.68, 83.21],
    [19.8, 85.83],
    [20.26, 86.67],
    [21.48, 87.05],
    [21.62, 87.52],
    [21.65, 88.85],
  ],
  // Andaman & Nicobar
  [
    [13.5, 92.9],
    [11.62, 92.72],
    [9.15, 92.8],
    [6.75, 93.85],
  ],
  // Lakshadweep
  [
    [11.5, 72.2],
    [10.57, 72.64],
    [8.28, 73.04],
  ],
];

function degToRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const dLat = degToRad(lat2 - lat1);
  const dLng = degToRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(degToRad(lat1)) * Math.cos(degToRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function pointToSegmentDistanceKm(
  lat: number,
  lng: number,
  aLat: number,
  aLng: number,
  bLat: number,
  bLng: number
): number {
  const cosLat = Math.cos(degToRad((lat + aLat + bLat) / 3));
  const px = lng * cosLat;
  const py = lat;
  const ax = aLng * cosLat;
  const ay = aLat;
  const bx = bLng * cosLat;
  const by = bLat;

  const dx = bx - ax;
  const dy = by - ay;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return haversineKm(lat, lng, aLat, aLng);

  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / lenSq));
  const projLat = aLat + t * (bLat - aLat);
  const projLng = aLng + t * (bLng - aLng);
  return haversineKm(lat, lng, projLat, projLng);
}

export function distanceToIndianCoastKm(lat: number, lng: number): number {
  let minDist = Infinity;
  for (const poly of INDIA_COAST_POLYLINES) {
    for (let i = 0; i < poly.length - 1; i++) {
      const p1 = poly[i]!;
      const p2 = poly[i + 1]!;
      const d = pointToSegmentDistanceKm(lat, lng, p1[0], p1[1], p2[0], p2[1]);
      if (d < minDist) minDist = d;
    }
  }
  return minDist;
}

export function isCoastalLocation(lat: number, lng: number, elevationM: number): boolean {
  return elevationM <= 600 && distanceToIndianCoastKm(lat, lng) <= 50;
}

function normalizeState(state?: string): string {
  return (state ?? '').trim().toLowerCase();
}

export function isNeMonsoonRegion(lat: number, lng: number, state?: string): boolean {
  const s = normalizeState(state);
  if (s) {
    if (
      s.includes('tamil nadu') ||
      s.includes('puducherry') ||
      s.includes('pondicherry') ||
      s.includes('kerala') ||
      s.includes('andhra pradesh') ||
      s.includes('karnataka')
    ) {
      return true;
    }
    return false;
  }
  // Geographic fallback for south peninsular India
  return lat <= 16.5 && lng >= 74 && lng <= 82;
}

function isLooRegion(lat: number, lng: number, state?: string): boolean {
  const s = normalizeState(state);
  if (s) {
    return (
      s.includes('rajasthan') ||
      s.includes('punjab') ||
      s.includes('haryana') ||
      s.includes('delhi') ||
      s.includes('uttar pradesh') ||
      s.includes('madhya pradesh') ||
      s.includes('bihar') ||
      s.includes('gujarat') ||
      s.includes('chandigarh')
    );
  }
  return lat >= 20.5 && lat <= 32.5 && lng >= 68.5 && lng <= 88.2;
}

function isKalbaisakhiRegion(lat: number, lng: number, state?: string): boolean {
  const s = normalizeState(state);
  if (s) {
    return (
      s.includes('west bengal') ||
      s.includes('odisha') ||
      s.includes('orissa') ||
      s.includes('assam') ||
      s.includes('jharkhand')
    );
  }
  return lat >= 18.0 && lat <= 28.0 && lng >= 82.0 && lng <= 96.0;
}

function isHimalayanSnowRegion(lat: number, lng: number, elevationM: number, state?: string): boolean {
  const s = normalizeState(state);
  if (s) {
    if (
      s.includes('jammu') ||
      s.includes('kashmir') ||
      s.includes('ladakh') ||
      s.includes('himachal') ||
      s.includes('uttarakhand') ||
      s.includes('sikkim') ||
      s.includes('arunachal')
    ) {
      return true;
    }
  }
  return elevationM >= 1200 || lat >= 29.5 || (lat >= 26.8 && lng >= 88.0);
}

/**
 * IMD Season Convention:
 * Jan-Feb: Winter
 * Mar-May: Summer / Pre-monsoon
 * Jun-Sep: South-West Monsoon
 * Oct-Dec: Post-monsoon / North-East Monsoon
 */
export function getImdSeason(
  month: number,
  lat: number,
  lng: number,
  state?: string
): { id: ImSeasonId; label: string; isNeMonsoonRegion: boolean } {
  const neRegion = isNeMonsoonRegion(lat, lng, state);
  if (month === 1 || month === 2) {
    return { id: 'winter', label: 'Winter', isNeMonsoonRegion: neRegion };
  }
  if (month >= 3 && month <= 5) {
    return { id: 'summer', label: 'Summer / Pre-monsoon', isNeMonsoonRegion: neRegion };
  }
  if (month >= 6 && month <= 9) {
    return { id: 'sw_monsoon', label: 'South-West Monsoon', isNeMonsoonRegion: neRegion };
  }
  return {
    id: 'ne_monsoon',
    label: neRegion ? 'North-East Monsoon' : 'Post-monsoon / NE Monsoon',
    isNeMonsoonRegion: neRegion,
  };
}

export function detectHeatwave(input: IndiaWeatherInput): DetectorResult {
  const isHills = input.elevationM > 1000;
  const isCoastal = isCoastalLocation(input.lat, input.lng, input.elevationM);
  const threshold = isHills ? 30 : isCoastal ? 37 : 40;
  const regionLabel = isHills ? 'hills' : isCoastal ? 'coastal' : 'plains';

  const departure =
    input.normalMaxTempC != null ? input.maxTempC - input.normalMaxTempC : null;

  // Absolute criteria regardless of normal: >=45°C heatwave, >=47°C severe heatwave
  if (input.maxTempC >= 47) {
    return {
      active: true,
      severity: 'extreme',
      label: 'Severe Heatwave',
      explanation: `Peak ${input.maxTempC.toFixed(1)} °C exceeds 47 °C IMD severe heatwave threshold.`,
      metric: `${input.maxTempC.toFixed(1)} °C`,
    };
  }

  if (input.maxTempC >= 45) {
    const isSevereByDep = departure !== null && departure >= 6.5;
    return {
      active: true,
      severity: isSevereByDep ? 'extreme' : 'severe',
      label: isSevereByDep ? 'Severe Heatwave' : 'Heatwave',
      explanation: `Peak ${input.maxTempC.toFixed(1)} °C meets IMD ≥45 °C absolute heatwave criterion${
        departure !== null ? ` (+${departure.toFixed(1)} °C vs normal)` : ''
      }.`,
      metric: `${input.maxTempC.toFixed(1)} °C`,
    };
  }

  if (input.maxTempC >= threshold && departure !== null && departure >= 4.5) {
    const severe = departure >= 6.5;
    return {
      active: true,
      severity: severe ? 'severe' : 'moderate',
      label: severe ? 'Severe Heatwave' : 'Heatwave',
      explanation: `${input.maxTempC.toFixed(1)} °C (${regionLabel} ≥${threshold} °C) and +${departure.toFixed(
        1
      )} °C above 30-yr normal.`,
      metric: `+${departure.toFixed(1)} °C`,
    };
  }

  return {
    active: false,
    severity: 'none',
    label: 'No Heatwave',
    explanation: 'Temperatures within normal IMD heatwave limits.',
  };
}

export function detectColdWave(input: IndiaWeatherInput): DetectorResult {
  const isHills = input.elevationM > 1000;
  const threshold = isHills ? 0 : 10;
  const departureMin =
    input.normalMinTempC != null ? input.minTempC - input.normalMinTempC : null;

  // Plains absolute criterion: min <= 4°C
  if (!isHills && input.minTempC <= 4) {
    const severe = input.minTempC <= 2 || (departureMin !== null && departureMin <= -6.5);
    return {
      active: true,
      severity: severe ? 'severe' : 'moderate',
      label: severe ? 'Severe Cold Wave' : 'Cold Wave',
      explanation: `Minimum ${input.minTempC.toFixed(1)} °C meets IMD plains ≤4 °C cold wave criterion.`,
      metric: `${input.minTempC.toFixed(1)} °C`,
    };
  }

  if (input.minTempC <= threshold && departureMin !== null && departureMin <= -4.5) {
    const severe = departureMin <= -6.5;
    return {
      active: true,
      severity: severe ? 'severe' : 'moderate',
      label: severe ? 'Severe Cold Wave' : 'Cold Wave',
      explanation: `Minimum ${input.minTempC.toFixed(1)} °C (${
        isHills ? 'hills ≤0 °C' : 'plains ≤10 °C'
      }) and ${departureMin.toFixed(1)} °C below normal.`,
      metric: `${departureMin.toFixed(1)} °C`,
    };
  }

  return {
    active: false,
    severity: 'none',
    label: 'No Cold Wave',
    explanation: 'Minimum temperatures within normal IMD limits.',
  };
}

export function detectColdDay(input: IndiaWeatherInput): DetectorResult {
  const departureMax =
    input.normalMaxTempC != null ? input.maxTempC - input.normalMaxTempC : null;

  if (input.minTempC <= 10 && departureMax !== null && departureMax <= -4.5) {
    const severe = departureMax <= -6.5;
    return {
      active: true,
      severity: severe ? 'severe' : 'moderate',
      label: severe ? 'Severe Cold Day' : 'Cold Day',
      explanation: `Daytime max ${input.maxTempC.toFixed(1)} °C is ${Math.abs(departureMax).toFixed(
        1
      )} °C below normal with min ≤10 °C.`,
      metric: `${departureMax.toFixed(1)} °C`,
    };
  }

  return {
    active: false,
    severity: 'none',
    label: 'No Cold Day',
    explanation: 'Daytime temperatures normal.',
  };
}

/**
 * Loo: Mar-Jun, NW / Central India, daytime temp >= 40°C, humidity <= 25%,
 * wind >= 15 km/h from W / NW / SW (195°..345°).
 */
export function detectLoo(input: IndiaWeatherInput): DetectorResult {
  const inSeason = input.month >= 3 && input.month <= 6;
  const inRegion = isLooRegion(input.lat, input.lng, input.state);
  const fromWesterly = input.windDirDeg >= 195 && input.windDirDeg <= 345;
  const tempQualifies = Math.max(input.tempC, input.maxTempC) >= 40 && input.tempC >= 38;

  if (
    inSeason &&
    inRegion &&
    tempQualifies &&
    input.humidity <= 25 &&
    input.windKmh >= 15 &&
    fromWesterly
  ) {
    const severe = input.tempC >= 45 || input.windKmh >= 30;
    return {
      active: true,
      severity: severe ? 'severe' : 'moderate',
      label: 'Loo (Hot Wind)',
      explanation: 'Loo warning — stay indoors 12–4 pm, drink water.',
      metric: `${Math.round(input.tempC)}°C · ${Math.round(input.humidity)}% RH · ${Math.round(
        input.windKmh
      )} km/h`,
    };
  }

  return {
    active: false,
    severity: 'none',
    label: 'No Loo',
    explanation: 'Hot dry westerly loo conditions not active.',
  };
}

/**
 * Summer / Sea breeze: coastal <= 50 km, afternoon, onshore wind 10-30 km/h, temp 28-36 °C.
 */
export function detectSeaBreeze(input: IndiaWeatherInput): DetectorResult {
  const isCoastal = isCoastalLocation(input.lat, input.lng, input.elevationM);
  const isAfternoon = input.hourIst >= 12 && input.hourIst <= 18;
  const tempOk = input.tempC >= 28 && input.tempC <= 36;
  const windOk = input.windKmh >= 10 && input.windKmh <= 30;

  // West coast onshore winds blow roughly from SSW-NW (190-330°);
  // East coast onshore winds blow roughly from NE-SE-S (30-190°);
  // Southern tip onshore is 90-270°.
  let isOnshore = false;
  if (input.lat < 9.5) {
    isOnshore = input.windDirDeg >= 80 && input.windDirDeg <= 280;
  } else if (input.lng < 77.6) {
    // West coast (Arabian Sea is to the west)
    isOnshore = input.windDirDeg >= 180 && input.windDirDeg <= 340;
  } else {
    // East coast (Bay of Bengal is to the east)
    isOnshore = input.windDirDeg >= 25 && input.windDirDeg <= 200;
  }

  if (isCoastal && isAfternoon && tempOk && windOk && isOnshore) {
    return {
      active: true,
      severity: 'advisory',
      label: 'Pleasant Sea Breeze',
      explanation: `Pleasant sea breeze onshore at ${Math.round(input.windKmh)} km/h keeping coastal heat moderate.`,
      metric: `${Math.round(input.windKmh)} km/h`,
    };
  }

  return {
    active: false,
    severity: 'none',
    label: 'No Sea Breeze',
    explanation: 'Sea breeze criteria not met.',
  };
}

export function detectMonsoonStatus(input: IndiaWeatherInput): MonsoonStatusResult {
  const season = getImdSeason(input.month, input.lat, input.lng, input.state);
  const activeMonsoonSeason =
    season.id === 'sw_monsoon' || (season.id === 'ne_monsoon' && season.isNeMonsoonRegion);

  const last7 = input.last7DaysRainMm ?? 0;
  const normal7 = input.normalWeekRainMm ?? 0;
  const seasonToDate = input.seasonToDateRainMm ?? last7;
  const seasonNormal = input.normalSeasonRainMm ?? Math.max(normal7 * 4, 1);

  const seasonDepPct =
    seasonNormal > 1 ? Math.round(((seasonToDate - seasonNormal) / seasonNormal) * 100) : null;

  if (!activeMonsoonSeason) {
    return {
      active: false,
      severity: 'none',
      status: 'Off-season',
      label: season.label,
      explanation: `Outside active monsoon window (${season.label}).`,
      departurePct: null,
      seasonToDateMm: seasonToDate,
      seasonNormalMm: seasonNormal,
      seasonDeparturePct: seasonDepPct,
    };
  }

  const denom = Math.max(normal7, 2);
  const departurePct = Math.round(((last7 - normal7) / denom) * 100);

  let status: MonsoonStatusResult['status'] = 'Normal';
  let severity: AlertSeverity = 'advisory';

  if (departurePct >= 20 && last7 >= 15) {
    status = 'Active';
    severity = departurePct >= 60 ? 'moderate' : 'advisory';
  } else if (departurePct >= -19) {
    status = 'Normal';
    severity = 'advisory';
  } else if (departurePct >= -59) {
    status = 'Weak';
    severity = 'moderate';
  } else {
    status = 'Break';
    severity = 'moderate';
  }

  const sign = departurePct >= 0 ? '+' : '';
  return {
    active: true,
    severity,
    status,
    label: `${status} Monsoon`,
    explanation: `7-day rainfall ${last7.toFixed(1)} mm vs ${normal7.toFixed(
      1
    )} mm normal (${sign}${departurePct}%).`,
    metric: `${sign}${departurePct}%`,
    departurePct,
    seasonToDateMm: seasonToDate,
    seasonNormalMm: seasonNormal,
    seasonDeparturePct: seasonDepPct,
  };
}

export function classifyRainfall24h(rain24hMm: number): RainfallCategoryResult {
  const mm = Math.max(0, rain24hMm);
  if (mm === 0) {
    return {
      active: false,
      severity: 'none',
      category: 'none',
      categoryLabel: 'No Rain',
      label: 'Dry',
      explanation: 'No measurable rainfall in 24 hours.',
      rain24hMm: 0,
    };
  }
  if (mm < 2.5) {
    return {
      active: false,
      severity: 'none',
      category: 'very_light',
      categoryLabel: 'Very Light Rain',
      label: 'Very Light Rain',
      explanation: `${mm.toFixed(1)} mm in 24 h (<2.5 mm IMD very light).`,
      metric: `${mm.toFixed(1)} mm`,
      rain24hMm: mm,
    };
  }
  if (mm <= 15.5) {
    return {
      active: false,
      severity: 'advisory',
      category: 'light',
      categoryLabel: 'Light Rain',
      label: 'Light Rain',
      explanation: `${mm.toFixed(1)} mm in 24 h (2.5–15.5 mm IMD light).`,
      metric: `${mm.toFixed(1)} mm`,
      rain24hMm: mm,
    };
  }
  if (mm <= 64.4) {
    return {
      active: false,
      severity: 'advisory',
      category: 'moderate',
      categoryLabel: 'Moderate Rain',
      label: 'Moderate Rain',
      explanation: `${mm.toFixed(1)} mm in 24 h (15.6–64.4 mm IMD moderate).`,
      metric: `${mm.toFixed(1)} mm`,
      rain24hMm: mm,
    };
  }
  if (mm <= 115.5) {
    return {
      active: true,
      severity: 'moderate',
      category: 'heavy',
      categoryLabel: 'Heavy Rain',
      label: 'Heavy Rain',
      explanation: `${mm.toFixed(1)} mm in 24 h (64.5–115.5 mm IMD heavy rain).`,
      metric: `${mm.toFixed(0)} mm`,
      rain24hMm: mm,
    };
  }
  if (mm <= 204.4) {
    return {
      active: true,
      severity: 'severe',
      category: 'very_heavy',
      categoryLabel: 'Very Heavy Rain',
      label: 'Very Heavy Rain',
      explanation: `${mm.toFixed(1)} mm in 24 h (115.6–204.4 mm IMD very heavy rain).`,
      metric: `${mm.toFixed(0)} mm`,
      rain24hMm: mm,
    };
  }
  return {
    active: true,
    severity: 'extreme',
    category: 'extremely_heavy',
    categoryLabel: 'Extremely Heavy Rain',
    label: 'Extremely Heavy Rain',
    explanation: `${mm.toFixed(1)} mm in 24 h (≥204.5 mm IMD extremely heavy rain).`,
    metric: `${mm.toFixed(0)} mm`,
    rain24hMm: mm,
  };
}

export function detectSnowfall(input: IndiaWeatherInput): SnowfallResult {
  const himalayan = isHimalayanSnowRegion(input.lat, input.lng, input.elevationM, input.state);
  if (input.snowfallCm > 0) {
    const roadClosureRisk = input.snowfallCm > 10;
    return {
      active: true,
      severity: roadClosureRisk ? 'severe' : 'moderate',
      label: roadClosureRisk ? 'Heavy Snowfall' : 'Snowfall',
      explanation: roadClosureRisk
        ? `${input.snowfallCm.toFixed(1)} cm/day snowfall — possible road closure in higher reaches.`
        : `${input.snowfallCm.toFixed(1)} cm/day snowfall expected (depth ${input.snowDepthCm.toFixed(
            0
          )} cm).`,
      metric: `${input.snowfallCm.toFixed(1)} cm`,
      snowfallCm: input.snowfallCm,
      snowDepthCm: input.snowDepthCm,
      roadClosureRisk,
      himalayanRegion: himalayan,
    };
  }

  return {
    active: false,
    severity: 'none',
    label: 'No Snowfall',
    explanation: 'No snowfall expected.',
    snowfallCm: 0,
    snowDepthCm: input.snowDepthCm,
    roadClosureRisk: false,
    himalayanRegion: himalayan,
  };
}

export function detectThunderstorm(input: IndiaWeatherInput): ThunderstormResult {
  const hasConvection = input.cape > 1000 && input.precipProb > 40;
  const hasWmoStorm = input.weatherCode >= 95 && input.weatherCode <= 99;
  const active = hasConvection || hasWmoStorm;
  const isKalbaisakhi =
    active &&
    input.month >= 3 &&
    input.month <= 5 &&
    isKalbaisakhiRegion(input.lat, input.lng, input.state);

  if (!active) {
    return {
      active: false,
      severity: 'none',
      label: 'No Thunderstorm',
      explanation: 'Atmospheric instability low.',
      isKalbaisakhi: false,
    };
  }

  const severe = input.cape >= 2000 || input.weatherCode >= 96 || input.windGustKmh >= 55;
  return {
    active: true,
    severity: severe ? 'severe' : 'moderate',
    label: isKalbaisakhi ? 'Norwester (Kalbaisakhi)' : 'Thunderstorm',
    explanation: isKalbaisakhi
      ? `Pre-monsoon Kalbaisakhi thunderstorm risk (CAPE ${Math.round(
          input.cape
        )} J/kg) — seek shelter from lightning and squalls.`
      : `Convective thunderstorm / lightning risk (CAPE ${Math.round(
          input.cape
        )} J/kg, rain chance ${Math.round(input.precipProb)}%).`,
    metric: `CAPE ${Math.round(input.cape)}`,
    isKalbaisakhi,
  };
}

export function detectFog(input: IndiaWeatherInput): FogResult {
  if (input.visibilityM < 1000) {
    const isDense = input.visibilityM < 200;
    return {
      active: true,
      severity: isDense ? 'severe' : 'moderate',
      label: isDense ? 'Dense Fog' : 'Fog',
      explanation: isDense
        ? `Dense fog with visibility ${Math.round(input.visibilityM)} m (<200 m) — travel disruption likely.`
        : `Foggy conditions with visibility ${Math.round(input.visibilityM)} m (<1000 m).`,
      metric: `${Math.round(input.visibilityM)} m`,
      isDense,
      visibilityM: input.visibilityM,
    };
  }

  return {
    active: false,
    severity: 'none',
    label: 'Clear Visibility',
    explanation: 'Visibility above fog threshold.',
    isDense: false,
    visibilityM: input.visibilityM,
  };
}

export function detectCycloneHint(input: IndiaWeatherInput): DetectorResult {
  const isCoastal = isCoastalLocation(input.lat, input.lng, input.elevationM);
  if (isCoastal && input.windGustKmh > 62) {
    return {
      active: true,
      severity: input.windGustKmh >= 89 ? 'extreme' : 'severe',
      label: 'Strong Coastal Winds',
      explanation: 'Strong winds — check IMD cyclone bulletin (mausam.imd.gov.in).',
      metric: `Gusts ${Math.round(input.windGustKmh)} km/h`,
    };
  }
  return {
    active: false,
    severity: 'none',
    label: 'No Coastal Gale',
    explanation: 'Coastal wind gusts below gale threshold.',
  };
}

export function generateFarmerTip(
  input: IndiaWeatherInput,
  detectors: {
    heatwave: DetectorResult;
    coldWave: DetectorResult;
    loo: DetectorResult;
    rainfall: RainfallCategoryResult;
    snowfall: SnowfallResult;
    thunderstorm: ThunderstormResult;
    cycloneHint: DetectorResult;
  }
): string {
  const tomorrowRain = input.tomorrowPrecipMm ?? 0;

  if (detectors.cycloneHint.active) {
    return 'Secure polyhouses, harvested grain, and farm equipment; avoid field work during coastal squalls.';
  }
  if (detectors.thunderstorm.active) {
    return 'Postpone pesticide spraying and keep livestock indoors away from open trees during lightning.';
  }
  if (detectors.snowfall.active) {
    return 'Protect orchard saplings and livestock sheds from heavy snow load and freezing night air.';
  }
  if (detectors.loo.active || detectors.heatwave.active) {
    return 'Irrigate crops in early morning or evening only; avoid midday spraying to prevent scorching.';
  }
  if (detectors.coldWave.active) {
    return 'Give light evening irrigation and use mulch/smoke cover to protect sensitive crops from frost.';
  }
  if (detectors.rainfall.rain24hMm >= 15.6 || tomorrowRain >= 15) {
    const expected = Math.max(detectors.rainfall.rain24hMm, tomorrowRain);
    return `Hold irrigation — ~${Math.round(expected)} mm rain expected; ensure field drainage channels are clear.`;
  }
  if (input.windKmh <= 12 && input.precipProb <= 25 && tomorrowRain < 2.5) {
    return 'Good day for spraying — low wind and no significant rain expected for the next 24 h.';
  }
  return 'Moderate field conditions — plan irrigation based on soil moisture and local wind gusts.';
}

export function buildSummarySentence(
  input: IndiaWeatherInput,
  report: Omit<IndiaWeatherReport, 'summarySentence'>
): string {
  const parts: string[] = [];

  if (report.cycloneHint.active) {
    parts.push('Strong coastal gusts — monitor IMD cyclone updates');
  } else if (report.snowfall.active) {
    parts.push(
      report.snowfall.roadClosureRisk
        ? `Heavy snowfall (${report.snowfall.snowfallCm.toFixed(0)} cm) with possible pass closures`
        : `Fresh snowfall (${report.snowfall.snowfallCm.toFixed(1)} cm) over the hills`
    );
  } else if (report.loo.active) {
    parts.push('Hot and dry with loo winds this afternoon');
  } else if (report.heatwave.active) {
    parts.push(`${report.heatwave.label.toLowerCase()} conditions peaking near ${Math.round(input.maxTempC)} °C`);
  } else if (report.coldWave.active) {
    parts.push(`${report.coldWave.label.toLowerCase()} with chilly minimum near ${Math.round(input.minTempC)} °C`);
  } else if (report.thunderstorm.active) {
    parts.push(
      report.thunderstorm.isKalbaisakhi
        ? 'Norwester (Kalbaisakhi) squall and lightning risk'
        : 'Thunderstorm and lightning activity likely'
    );
  } else if (report.rainfall.active) {
    parts.push(`${report.rainfall.categoryLabel.toLowerCase()} (${report.rainfall.rain24hMm.toFixed(0)} mm/24 h)`);
  } else if (report.fog.active) {
    parts.push(`${report.fog.label.toLowerCase()} reducing visibility to ${Math.round(input.visibilityM)} m`);
  } else if (report.seaBreeze.active) {
    parts.push('Warm with a pleasant afternoon sea breeze');
  } else if (input.tempC >= 35) {
    parts.push('Hot and mostly settled conditions');
  } else if (input.tempC <= 14) {
    parts.push('Cool and crisp conditions');
  } else {
    parts.push('Comfortable conditions with gentle winds');
  }

  if (!report.rainfall.active && !report.snowfall.active) {
    if (input.precipProb >= 50) {
      parts.push('scattered showers possible later');
    } else if ((input.tomorrowPrecipMm ?? 0) < 2) {
      parts.push('dry weather through tomorrow');
    }
  }

  const joined = parts.join('; ');
  return joined.charAt(0).toUpperCase() + joined.slice(1) + '.';
}

const ALERT_LABELS_I18N: Record<string, Record<LanguageCode, string>> = {
  'Winter': { en: 'Winter', hi: 'शीत ऋतु', bn: 'শীতকাল' },
  'Summer / Pre-monsoon': { en: 'Summer / Pre-monsoon', hi: 'ग्रीष्म / प्री-मानसून', bn: 'গ্রীষ্ম / প্রাক-বর্ষা' },
  'South-West Monsoon': { en: 'South-West Monsoon', hi: 'दक्षिण-पश्चिम मानसून', bn: 'দক্ষিণ-পশ্চিম মৌসুমি বায়ু' },
  'North-East Monsoon': { en: 'North-East Monsoon', hi: 'उत्तर-पूर्व मानसून', bn: 'উত্তর-পূর্ব মৌসুমি বায়ু' },
  'Post-monsoon / NE Monsoon': { en: 'Post-monsoon / NE Monsoon', hi: 'उत्तर-पूर्व मानसून', bn: 'উত্তর-পূর্ব মৌসুমি বায়ু' },
  'Severe Heatwave': { en: 'Severe Heatwave', hi: 'गंभीर लू / हीटवेव', bn: 'তীব্র তাপপ্রবাহ' },
  Heatwave: { en: 'Heatwave', hi: 'हीटवेव (लू)', bn: 'তাপপ্রবাহ' },
  'Severe Cold Wave': { en: 'Severe Cold Wave', hi: 'गंभीर शीतलहर', bn: 'তীব্র শৈত্যপ্রবাহ' },
  'Cold Wave': { en: 'Cold Wave', hi: 'शीतलहर', bn: 'শৈত্যপ্রবাহ' },
  'Severe Cold Day': { en: 'Severe Cold Day', hi: 'गंभीर शीत दिवस', bn: 'তীব্র শীতল দিন' },
  'Cold Day': { en: 'Cold Day', hi: 'शीत दिवस', bn: 'শীতল দিন' },
  'Loo (Hot Wind)': { en: 'Loo (Hot Wind)', hi: 'लू (गर्म हवा)', bn: 'লু (তপ্ত হাওয়া)' },
  'Pleasant Sea Breeze': { en: 'Pleasant Sea Breeze', hi: 'सुहावनी समुद्री हवा', bn: 'মনোরম সামুদ্রিক বাতাস' },
  'Active Monsoon': { en: 'Active Monsoon', hi: 'सक्रिय मानसून', bn: 'সক্রিয় বর্ষা' },
  'Normal Monsoon': { en: 'Normal Monsoon', hi: 'सामान्य मानसून', bn: 'স্বাভাবিক বর্ষা' },
  'Weak Monsoon': { en: 'Weak Monsoon', hi: 'कमज़ोर मानसून', bn: 'দুর্বল বর্ষা' },
  'Break Monsoon': { en: 'Break Monsoon', hi: 'मानसून विराम', bn: 'বর্ষায় বিরতি' },
  'Heavy Rain': { en: 'Heavy Rain', hi: 'भारी बारिश', bn: 'ভারী বৃষ্টি' },
  'Very Heavy Rain': { en: 'Very Heavy Rain', hi: 'बहुत भारी बारिश', bn: 'অতি ভারী বৃষ্টি' },
  'Extremely Heavy Rain': { en: 'Extremely Heavy Rain', hi: 'अत्यधिक भारी बारिश', bn: 'অত্যন্ত ভারী বৃষ্টি' },
  'Heavy Snowfall': { en: 'Heavy Snowfall', hi: 'भारी हिमपात', bn: 'ভারী তুষারপাত' },
  Snowfall: { en: 'Snowfall', hi: 'हिमपात', bn: 'তুষারপাত' },
  'No Snowfall': { en: 'No Snowfall', hi: 'कोई हिमपात नहीं', bn: 'তুষারপাত নেই' },
  'Norwester (Kalbaisakhi)': { en: 'Norwester (Kalbaisakhi)', hi: 'कालबैसाखी (आंधी)', bn: 'কালবৈশাখী ঝড়' },
  Thunderstorm: { en: 'Thunderstorm', hi: 'आंधी-तूफ़ान', bn: 'বজ্রবিদ্যুৎ-সহ ঝড়' },
  'Dense Fog': { en: 'Dense Fog', hi: 'घना कोहरा', bn: 'ঘন কুয়াশা' },
  Fog: { en: 'Fog', hi: 'कोहरा', bn: 'কুয়াশা' },
  'Strong Coastal Winds': { en: 'Strong Coastal Winds', hi: 'तेज़ तटीय हवाएँ', bn: 'প্রবল উপকূলীয় ঝড়ো হাওয়া' },
};

function localizeReport(
  report: IndiaWeatherReport,
  input: IndiaWeatherInput,
  language: LanguageCode
): IndiaWeatherReport {
  if (language === 'en') return report;

  const trLabel = (label: string) => ALERT_LABELS_I18N[label]?.[language] ?? label;

  const localizeDetector = <T extends DetectorResult>(d: T): T => ({
    ...d,
    label: trLabel(d.label),
  });

  // Localized summary sentence
  const buildLocalizedSummary = (): string => {
    if (language === 'hi') {
      if (report.cycloneHint.active) return 'तटीय इलाकों में तेज़ झोंके — IMD चक्रवात बुलेटिन देखें।';
      if (report.snowfall.active)
        return report.snowfall.roadClosureRisk
          ? `भारी हिमपात (${report.snowfall.snowfallCm.toFixed(0)} सेमी) — ऊँचे मार्ग बंद होने की संभावना।`
          : `पहाड़ियों पर ताज़ा हिमपात (${report.snowfall.snowfallCm.toFixed(1)} सेमी)।`;
      if (report.loo.active) return 'दोपहर में गर्म और शुष्क लू की हवाएँ; 12–4 बजे घर के अंदर रहें।';
      if (report.heatwave.active)
        return `${trLabel(report.heatwave.label)} की स्थिति, अधिकतम तापमान ~${Math.round(input.maxTempC)} °C।`;
      if (report.coldWave.active)
        return `${trLabel(report.coldWave.label)}, न्यूनतम तापमान ~${Math.round(input.minTempC)} °C।`;
      if (report.thunderstorm.active)
        return report.thunderstorm.isKalbaisakhi
          ? 'कालबैसाखी आंधी और बिजली गिरने की संभावना।'
          : 'आंधी-तूफ़ान और बिजली गिरने की संभावना।';
      if (report.rainfall.active)
        return `${trLabel(report.rainfall.categoryLabel)} (${report.rainfall.rain24hMm.toFixed(0)} मिमी/24 घं)।`;
      if (report.fog.active)
        return `${trLabel(report.fog.label)} से दृश्यता ${Math.round(input.visibilityM)} मीटर तक सीमित।`;
      if (report.seaBreeze.active) return 'सुहावनी समुद्री हवा के साथ सुगम तटीय मौसम।';
      if (input.tempC >= 35) return 'गर्म और मुख्यतः शुष्क मौसम।';
      if (input.tempC <= 14) return 'ठंडा और साफ़ मौसम।';
      return 'हल्की हवाओं के साथ आरामदायक मौसम।';
    }

    // Bengali
    if (report.cycloneHint.active) return 'উপকূলে প্রবল দমকা হাওয়া — IMD ঘূর্ণিঝড় বুলেটিন দেখুন।';
    if (report.snowfall.active)
      return report.snowfall.roadClosureRisk
        ? `ভারী তুষারপাত (${report.snowfall.snowfallCm.toFixed(0)} সেমি) — পাহাড়ি রাস্তা বন্ধের ঝুঁকি।`
        : `পাহাড়ে তাজা তুষারপাত (${report.snowfall.snowfallCm.toFixed(1)} সেমি)।`;
    if (report.loo.active) return 'দুপুরে তপ্ত ও শুষ্ক লু বাতাস; ১২–৪টা ঘরে থাকুন।';
    if (report.heatwave.active)
      return `${trLabel(report.heatwave.label)} পরিস্থিতি, সর্বোচ্চ তাপমাত্রা ~${Math.round(input.maxTempC)} °C।`;
    if (report.coldWave.active)
      return `${trLabel(report.coldWave.label)}, সর্বনিম্ন তাপমাত্রা ~${Math.round(input.minTempC)} °C।`;
    if (report.thunderstorm.active)
      return report.thunderstorm.isKalbaisakhi
        ? 'কালবৈশাখী ঝড় ও বজ্রপাতের সম্ভাবনা।'
        : 'বজ্রবিদ্যুৎ-সহ ঝড়বৃষ্টির সম্ভাবনা।';
    if (report.rainfall.active)
      return `${trLabel(report.rainfall.categoryLabel)} (${report.rainfall.rain24hMm.toFixed(0)} মিমি/২৪ ঘঃ)।`;
    if (report.fog.active)
      return `${trLabel(report.fog.label)}-এর কারণে দৃশ্যমানতা ${Math.round(input.visibilityM)} মিটারে নেমেছে।`;
    if (report.seaBreeze.active) return 'মনোরম সামুদ্রিক বাতাসে স্বস্তিদায়ক আবহাওয়া।';
    if (input.tempC >= 35) return 'উষ্ণ ও প্রধানত শুষ্ক আবহাওয়া।';
    if (input.tempC <= 14) return 'শীতল ও মনোরম আবহাওয়া।';
    return 'হালকা বাতাস-সহ আরামদায়ক আবহাওয়া।';
  };

  const localizeFarmerTip = (): string => {
    const tomorrowRain = input.tomorrowPrecipMm ?? 0;
    if (language === 'hi') {
      if (report.cycloneHint.active) return 'पॉलीहाउस और अनाज सुरक्षित रखें; तेज़ तटीय हवाओं में खेत का काम टालें।';
      if (report.thunderstorm.active) return 'छिड़काव स्थगित करें और बिजली चमकने पर मवेशियों को सुरक्षित स्थान पर रखें।';
      if (report.snowfall.active) return 'बगीचों के पौधों और पशुओं के बाड़े को भारी हिमपात और पाले से बचाएँ।';
      if (report.loo.active || report.heatwave.active) return 'सिंचाई सुबह या शाम को ही करें; दोपहर में छिड़काव से बचें।';
      if (report.coldWave.active) return 'पाले से बचाव के लिए शाम को हल्की सिंचाई और मल्चिंग का उपयोग करें।';
      if (report.rainfall.rain24hMm >= 15.6 || tomorrowRain >= 15) return 'सिंचाई रोकें — अच्छी बारिश की संभावना है; जल निकासी साफ़ रखें।';
      if (input.windKmh <= 12 && input.precipProb <= 25 && tomorrowRain < 2.5) return 'छिड़काव के लिए अच्छा दिन — हवा धीमी है और अगले 24 घंटों में बारिश नहीं है।';
      return 'मिट्टी की नमी और हवा की गति देखकर सिंचाई की योजना बनाएँ।';
    }
    if (report.cycloneHint.active) return 'পলিহাউস ও ফসল সুরক্ষিত রাখুন; দমকা হাওয়ায় মাঠে কাজ এড়িয়ে চলুন।';
    if (report.thunderstorm.active) return 'কীটনাশক স্প্রে স্থগিত রাখুন এবং বজ্রপাতের সময় গবাদি পশু নিরাপদে রাখুন।';
    if (report.snowfall.active) return 'ভারী তুষার ও হিমেল হাওয়া থেকে বাগানের চারা ও গোয়ালঘর রক্ষা করুন।';
    if (report.loo.active || report.heatwave.active) return 'শুধু সকাল বা সন্ধ্যায় সেচ দিন; দুপুরে স্প্রে করা এড়িয়ে চলুন।';
    if (report.coldWave.active) return 'হিম থেকে বাঁচাতে সন্ধ্যায় হালকা সেচ ও মাল্চিং ব্যবহার করুন।';
    if (report.rainfall.rain24hMm >= 15.6 || tomorrowRain >= 15) return 'সেচ বন্ধ রাখুন — বৃষ্টির সম্ভাবনা আছে; জমির নিকাশি পথ পরিষ্কার রাখুন।';
    if (input.windKmh <= 12 && input.precipProb <= 25 && tomorrowRain < 2.5) return 'স্প্রে করার জন্য ভালো দিন — বাতাস কম এবং আগামী ২৪ ঘণ্টায় বৃষ্টির সম্ভাবনা নেই।';
    return 'মাটির আর্দ্রতা ও বাতাসের গতি দেখে সেচের পরিকল্পনা করুন।';
  };

  const localizeMonsoonExplanation = (): string => {
    if (!report.monsoon.active) {
      return language === 'hi'
        ? 'सक्रिय मानसून अवधि से बाहर।'
        : 'সক্রিয় বর্ষা মৌসুমের বাইরে।';
    }
    const sign = (report.monsoon.departurePct ?? 0) >= 0 ? '+' : '';
    return language === 'hi'
      ? `पिछले 7 दिनों में ${input.last7DaysRainMm?.toFixed(1) ?? 0} मिमी बारिश (सामान्य ${input.normalWeekRainMm?.toFixed(1) ?? 0} मिमी, ${sign}${report.monsoon.departurePct ?? 0}%)।`
      : `গত ৭ দিনে বৃষ্টি ${input.last7DaysRainMm?.toFixed(1) ?? 0} মিমি (স্বাভাবিক ${input.normalWeekRainMm?.toFixed(1) ?? 0} মিমি, ${sign}${report.monsoon.departurePct ?? 0}%)।`;
  };

  return {
    ...report,
    heatwave: localizeDetector(report.heatwave),
    coldWave: localizeDetector(report.coldWave),
    coldDay: localizeDetector(report.coldDay),
    loo: localizeDetector(report.loo),
    seaBreeze: localizeDetector(report.seaBreeze),
    monsoon: {
      ...localizeDetector(report.monsoon),
      explanation: localizeMonsoonExplanation(),
    },
    rainfall: {
      ...localizeDetector(report.rainfall),
      categoryLabel: trLabel(report.rainfall.categoryLabel),
    },
    snowfall: localizeDetector(report.snowfall),
    thunderstorm: localizeDetector(report.thunderstorm),
    fog: localizeDetector(report.fog),
    cycloneHint: localizeDetector(report.cycloneHint),
    farmerTip: localizeFarmerTip(),
    summarySentence: buildLocalizedSummary(),
  };
}

export function evaluateIndiaWeather(
  input: IndiaWeatherInput,
  language: LanguageCode = 'en'
): IndiaWeatherReport {
  const season = getImdSeason(input.month, input.lat, input.lng, input.state);
  const isCoastal = isCoastalLocation(input.lat, input.lng, input.elevationM);
  const isHills = input.elevationM > 1000;

  const heatwave = detectHeatwave(input);
  const coldWave = detectColdWave(input);
  const coldDay = detectColdDay(input);
  const loo = detectLoo(input);
  const seaBreeze = detectSeaBreeze(input);
  const monsoon = detectMonsoonStatus(input);
  const rainfall = classifyRainfall24h(input.precip24hMm);
  const snowfall = detectSnowfall(input);
  const thunderstorm = detectThunderstorm(input);
  const fog = detectFog(input);
  const cycloneHint = detectCycloneHint(input);

  const farmerTip = generateFarmerTip(input, {
    heatwave,
    coldWave,
    loo,
    rainfall,
    snowfall,
    thunderstorm,
    cycloneHint,
  });

  const partial: Omit<IndiaWeatherReport, 'summarySentence'> = {
    season,
    isCoastal,
    isHills,
    heatwave,
    coldWave,
    coldDay,
    loo,
    seaBreeze,
    monsoon,
    rainfall,
    snowfall,
    thunderstorm,
    fog,
    cycloneHint,
    farmerTip,
  };

  return localizeReport(
    {
      ...partial,
      summarySentence: buildSummarySentence(input, partial),
    },
    input,
    language
  );
}

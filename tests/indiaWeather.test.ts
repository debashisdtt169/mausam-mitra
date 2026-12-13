import { describe, expect, it } from 'vitest';
import {
  classifyRainfall24h,
  detectColdDay,
  detectColdWave,
  detectCycloneHint,
  detectFog,
  detectHeatwave,
  detectLoo,
  detectMonsoonStatus,
  detectSeaBreeze,
  detectSnowfall,
  detectThunderstorm,
  evaluateIndiaWeather,
  getImdSeason,
  type IndiaWeatherInput,
} from '../src/lib/indiaWeather';

function baseInput(overrides: Partial<IndiaWeatherInput> = {}): IndiaWeatherInput {
  return {
    lat: 28.61,
    lng: 77.21,
    elevationM: 216,
    month: 3,
    hourIst: 14,
    state: 'Delhi',
    tempC: 28,
    maxTempC: 30,
    minTempC: 16,
    normalMaxTempC: 29,
    normalMinTempC: 15,
    humidity: 45,
    windKmh: 10,
    windGustKmh: 16,
    windDirDeg: 270,
    precip24hMm: 0,
    tomorrowPrecipMm: 0,
    precipProb: 10,
    snowfallCm: 0,
    snowDepthCm: 0,
    cape: 100,
    weatherCode: 0,
    visibilityM: 10000,
    last7DaysRainMm: 2,
    normalWeekRainMm: 2,
    seasonToDateRainMm: 20,
    normalSeasonRainMm: 20,
    ...overrides,
  };
}

describe('India Weather Intelligence (IMD criteria)', () => {
  it('detects loo and severe heatwave for Jaisalmer in May at 46 °C, 12% RH, 20 km/h W wind', () => {
    const input = baseInput({
      lat: 26.92,
      lng: 70.9,
      elevationM: 225,
      month: 5,
      hourIst: 15,
      state: 'Rajasthan',
      tempC: 46,
      maxTempC: 46,
      minTempC: 29,
      normalMaxTempC: 41,
      humidity: 12,
      windKmh: 20,
      windGustKmh: 32,
      windDirDeg: 270,
    });

    const report = evaluateIndiaWeather(input);
    expect(report.loo.active).toBe(true);
    expect(report.loo.explanation).toContain('stay indoors 12–4 pm');
    expect(report.heatwave.active).toBe(true);
    expect(report.heatwave.severity).toBe('severe');

    // Non-loo humid easterly wind should not trigger loo
    expect(detectLoo({ ...input, humidity: 65, windDirDeg: 90 }).active).toBe(false);
  });

  it('detects snowfall alert with road closure warning for Shimla in January with 15 cm snow', () => {
    const input = baseInput({
      lat: 31.1,
      lng: 77.17,
      elevationM: 2205,
      month: 1,
      state: 'Himachal Pradesh',
      tempC: -1,
      maxTempC: 2,
      minTempC: -3,
      snowfallCm: 15,
      snowDepthCm: 28,
      weatherCode: 75,
    });

    const snow = detectSnowfall(input);
    expect(snow.active).toBe(true);
    expect(snow.roadClosureRisk).toBe(true);
    expect(snow.explanation.toLowerCase()).toContain('possible road closure');
    expect(snow.himalayanRegion).toBe(true);
  });

  it('classifies Mawsynram in July with 250 mm/24 h as extremely heavy rain', () => {
    const input = baseInput({
      lat: 25.3,
      lng: 91.58,
      elevationM: 1400,
      month: 7,
      state: 'Meghalaya',
      precip24hMm: 250,
      precipProb: 95,
    });

    const rain = classifyRainfall24h(input.precip24hMm);
    expect(rain.active).toBe(true);
    expect(rain.category).toBe('extremely_heavy');
    expect(rain.severity).toBe('extreme');
  });

  it('identifies Chennai in November as North-East Monsoon season', () => {
    const season = getImdSeason(11, 13.08, 80.27, 'Tamil Nadu');
    expect(season.id).toBe('ne_monsoon');
    expect(season.isNeMonsoonRegion).toBe(true);
    expect(season.label).toBe('North-East Monsoon');

    const monsoon = detectMonsoonStatus(
      baseInput({
        lat: 13.08,
        lng: 80.27,
        elevationM: 12,
        month: 11,
        state: 'Tamil Nadu',
        last7DaysRainMm: 85,
        normalWeekRainMm: 50,
      })
    );
    expect(monsoon.active).toBe(true);
    expect(monsoon.status).toBe('Active');
  });

  it('detects fog in Lucknow in January with 300 m visibility', () => {
    const fog = detectFog(
      baseInput({
        lat: 26.85,
        lng: 80.95,
        month: 1,
        state: 'Uttar Pradesh',
        visibilityM: 300,
      })
    );
    expect(fog.active).toBe(true);
    expect(fog.isDense).toBe(false);
    expect(fog.label).toBe('Fog');

    const denseFog = detectFog(baseInput({ visibilityM: 120 }));
    expect(denseFog.active).toBe(true);
    expect(denseFog.isDense).toBe(true);
    expect(denseFog.label).toBe('Dense Fog');
  });

  it('detects Norwester (Kalbaisakhi) in Kolkata in April with CAPE 2000', () => {
    const storm = detectThunderstorm(
      baseInput({
        lat: 22.57,
        lng: 88.36,
        month: 4,
        state: 'West Bengal',
        cape: 2000,
        precipProb: 75,
        weatherCode: 95,
      })
    );
    expect(storm.active).toBe(true);
    expect(storm.isKalbaisakhi).toBe(true);
    expect(storm.label).toBe('Norwester (Kalbaisakhi)');
  });

  it('detects coastal heatwave at 38 °C with +5 °C departure and pleasant sea breeze', () => {
    const hw = detectHeatwave(
      baseInput({
        lat: 19.07,
        lng: 72.87,
        elevationM: 14,
        state: 'Maharashtra',
        maxTempC: 38,
        normalMaxTempC: 33,
      })
    );
    expect(hw.active).toBe(true);
    expect(hw.severity).toBe('moderate');

    const breeze = detectSeaBreeze(
      baseInput({
        lat: 19.07,
        lng: 72.87,
        elevationM: 14,
        hourIst: 15,
        tempC: 31,
        windKmh: 18,
        windDirDeg: 270, // onshore from Arabian Sea
      })
    );
    expect(breeze.active).toBe(true);
    expect(breeze.label).toBe('Pleasant Sea Breeze');
  });

  it('detects cold wave, cold day, and coastal cyclone risk hint', () => {
    const cw = detectColdWave(
      baseInput({
        elevationM: 216,
        minTempC: 3.5,
        normalMinTempC: 8.5,
      })
    );
    expect(cw.active).toBe(true);

    const cd = detectColdDay(
      baseInput({
        minTempC: 8,
        maxTempC: 13,
        normalMaxTempC: 19,
      })
    );
    expect(cd.active).toBe(true);

    const cyc = detectCycloneHint(
      baseInput({
        lat: 19.8,
        lng: 85.83,
        elevationM: 5,
        windGustKmh: 78,
      })
    );
    expect(cyc.active).toBe(true);
    expect(cyc.explanation).toContain('mausam.imd.gov.in');
  });
});

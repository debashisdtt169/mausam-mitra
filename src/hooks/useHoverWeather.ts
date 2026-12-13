import type { extractGoogleCurrentMetrics } from '../lib/googleWeather';
import { useCallback, useEffect, useRef, useState } from 'react';
import { CellTtlCache, hoverRateLimiter } from '../lib/cache';
import { fetchOpenMeteoForecast } from '../lib/openMeteo';
import { reverseGeocodePlace } from '../lib/geocode';
import { evaluateIndiaWeather, type DetectorResult } from '../lib/indiaWeather';
import { cellKey, getCurrentIstParts, roundCellCoord } from '../lib/units';
import type { LanguageCode } from '../lib/types';

export interface HoverWeatherSnapshot {
  lat: number;
  lng: number;
  placeName: string;
  tempC: number;
  precipProb: number;
  weatherCode: number;
  conditionText: string;
  iconUri?: string;
  isDay: boolean;
  activeAlert: DetectorResult | null;
  fetchedAt: number;
}

const hoverCache = new CellTtlCache<HoverWeatherSnapshot>(10 * 60 * 1000);

export interface HoverState {
  x: number;
  y: number;
  loading: boolean;
  data: HoverWeatherSnapshot | null;
}

export function useHoverWeather(zoom: number, language: LanguageCode) {
  const [hover, setHover] = useState<HoverState | null>(null);
  const timerRef = useRef<number | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const lastCellRef = useRef<string | null>(null);

  const clearHover = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    abortRef.current?.abort();
    abortRef.current = null;
    lastCellRef.current = null;
    setHover(null);
  }, []);

  const handleMapMove = useCallback(
    (lat: number, lng: number, x: number, y: number) => {
      // Keep within India + neighbour bounding box
      if (lat < 4 || lat > 40 || lng < 65 || lng > 100) {
        clearHover();
        return;
      }

      const rLat = roundCellCoord(lat);
      const rLng = roundCellCoord(lng);
      const zoomTier = zoom <= 6 ? 1 : zoom <= 9 ? 2 : 3;
      const cacheKey = `${cellKey(rLat, rLng)}:${language}:${zoomTier}`;

      const cached = hoverCache.get(cacheKey);
      if (cached) {
        if (timerRef.current !== null) {
          window.clearTimeout(timerRef.current);
          timerRef.current = null;
        }
        abortRef.current?.abort();
        lastCellRef.current = cacheKey;
        setHover({ x, y, loading: false, data: cached });
        return;
      }

      // If cursor moved to a different cell, cancel in-flight fetch & reset 350ms timer
      if (lastCellRef.current !== cacheKey) {
        abortRef.current?.abort();
        abortRef.current = null;
        lastCellRef.current = cacheKey;
      }

      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }

      setHover((prev) => ({
        x,
        y,
        loading: true,
        data: prev?.data ?? null,
      }));

      timerRef.current = window.setTimeout(async () => {
        const controller = new AbortController();
        abortRef.current = controller;

        try {
          await hoverRateLimiter.waitTurn(controller.signal);

          const [om, place] = await Promise.all([
            fetchOpenMeteoForecast(rLat, rLng, language, controller.signal),
            reverseGeocodePlace(rLat, rLng, zoom, language, controller.signal),
          ]);

          if (controller.signal.aborted) return;

          const gCur = null as ReturnType<typeof extractGoogleCurrentMetrics>;
          const tempC = gCur?.tempC ?? om.current.tempC;
          const precipProb = gCur?.precipProb ?? om.current.precipProb;
          const { month, hourIst } = getCurrentIstParts();

          const report = evaluateIndiaWeather(
            {
              lat: rLat,
              lng: rLng,
              elevationM: om.elevationM,
              month,
              hourIst,
              state: place.state,
              tempC,
              maxTempC: om.daily10[0]?.maxTempC ?? tempC,
              minTempC: om.daily10[0]?.minTempC ?? tempC,
              humidity: gCur?.humidity ?? om.current.humidity,
              windKmh: gCur?.windKmh ?? om.current.windKmh,
              windGustKmh: gCur?.windGustKmh ?? om.current.windGustKmh,
              windDirDeg: gCur?.windDirDeg ?? om.current.windDirDeg,
              precip24hMm: om.daily10[0]?.precipMm ?? om.current.precip24hMm,
              precipProb,
              snowfallCm: om.daily10[0]?.snowCm ?? om.current.snowfall24hCm,
              snowDepthCm: om.current.snowDepthCm,
              cape: om.current.cape,
              weatherCode: gCur ? gCur.weatherCode : om.current.weatherCode,
              visibilityM: Math.min(gCur?.visibilityM ?? 10000, om.current.visibilityM),
            },
            language
          );

          const alerts = [
            report.cycloneHint,
            report.loo,
            report.heatwave,
            report.coldWave,
            report.snowfall,
            report.thunderstorm,
            report.rainfall,
            report.fog,
          ].filter((a) => a.active);

          const snapshot: HoverWeatherSnapshot = {
            lat: rLat,
            lng: rLng,
            placeName: place.displayName,
            tempC,
            precipProb,
            weatherCode: gCur ? gCur.weatherCode : om.current.weatherCode,
            conditionText: gCur?.conditionText ?? om.hourly48[0]?.conditionText ?? 'Clear',
            iconUri: gCur?.iconUri,
            isDay: gCur?.isDay ?? om.current.isDay,
            activeAlert: alerts[0] ?? null,
            fetchedAt: Date.now(),
          };

          hoverCache.set(cacheKey, snapshot);
          setHover((prev) =>
            prev ? { x: prev.x, y: prev.y, loading: false, data: snapshot } : null
          );
        } catch (err) {
          if ((err as Error).name !== 'AbortError') {
            setHover((prev) => (prev ? { ...prev, loading: false } : null));
          }
        }
      }, 350);
    },
    [zoom, language, clearHover]
  );

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      abortRef.current?.abort();
    };
  }, []);

  return { hover, handleMapMove, clearHover };
}

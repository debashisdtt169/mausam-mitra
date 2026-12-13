import { create } from 'zustand';
import type {
  Coordinates,
  LanguageCode,
  MapStyleId,
  PrecipUnit,
  TempUnit,
  WindUnit,
} from '../lib/types';

export interface ActiveOverlays {
  rainRadar: boolean;
  heatDots: boolean;
  windArrows: boolean;
  alerts: boolean;
}

interface AppState {
  language: LanguageCode;
  tempUnit: TempUnit;
  windUnit: WindUnit;
  precipUnit: PrecipUnit;
  mapStyle: MapStyleId;
  overlays: ActiveOverlays;
  selectedPoint: Coordinates | null;
  selectedZoom: number;
  detailOpen: boolean;
  shareOpen: boolean;
  introDone: boolean;
  mapCenter: Coordinates;
  mapZoom: number;
  setLanguage: (lang: LanguageCode) => void;
  setTempUnit: (u: TempUnit) => void;
  setWindUnit: (u: WindUnit) => void;
  setPrecipUnit: (u: PrecipUnit) => void;
  setMapStyle: (style: MapStyleId) => void;
  toggleOverlay: (key: keyof ActiveOverlays) => void;
  selectPoint: (coords: Coordinates, zoom?: number) => void;
  closeDetail: () => void;
  setShareOpen: (open: boolean) => void;
  setIntroDone: (done: boolean) => void;
  setMapViewport: (center: Coordinates, zoom: number) => void;
}

function getInitialFromUrl(): {
  selectedPoint: Coordinates | null;
  mapCenter: Coordinates;
  mapZoom: number;
  detailOpen: boolean;
} {
  if (typeof window === 'undefined') {
    return {
      selectedPoint: null,
      mapCenter: { lat: 22.5, lng: 79.0 },
      mapZoom: 5,
      detailOpen: false,
    };
  }
  const params = new URLSearchParams(window.location.search);
  const lat = Number(params.get('lat'));
  const lng = Number(params.get('lng'));
  const z = Number(params.get('z'));
  if (
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= 4 &&
    lat <= 40 &&
    lng >= 65 &&
    lng <= 100 &&
    params.has('lat') &&
    params.has('lng')
  ) {
    const zoom = Number.isFinite(z) && z >= 4 && z <= 18 ? z : 10;
    return {
      selectedPoint: { lat, lng },
      mapCenter: { lat, lng },
      mapZoom: zoom,
      detailOpen: true,
    };
  }
  return {
    selectedPoint: null,
    mapCenter: { lat: 22.5, lng: 79.0 },
    mapZoom: 5,
    detailOpen: false,
  };
}

const initial = getInitialFromUrl();

export const useAppStore = create<AppState>((set) => ({
  language: 'en',
  tempUnit: 'C',
  windUnit: 'kmh',
  precipUnit: 'mm',
  mapStyle: 'hybrid',
  overlays: {
    rainRadar: false,
    heatDots: false,
    windArrows: false,
    alerts: true,
  },
  selectedPoint: initial.selectedPoint,
  selectedZoom: initial.mapZoom,
  detailOpen: initial.detailOpen,
  shareOpen: false,
  introDone: Boolean(initial.selectedPoint),
  mapCenter: initial.mapCenter,
  mapZoom: initial.mapZoom,
  setLanguage: (language) => set({ language }),
  setTempUnit: (tempUnit) => set({ tempUnit }),
  setWindUnit: (windUnit) => set({ windUnit }),
  setPrecipUnit: (precipUnit) => set({ precipUnit }),
  setMapStyle: (mapStyle) => set({ mapStyle }),
  toggleOverlay: (key) =>
    set((s) => ({
      overlays: { ...s.overlays, [key]: !s.overlays[key] },
    })),
  selectPoint: (coords, zoom) =>
    set((s) => {
      const z = zoom ?? Math.max(s.mapZoom, 8);
      if (typeof window !== 'undefined') {
        const url = new URL(window.location.href);
        url.searchParams.set('lat', coords.lat.toFixed(4));
        url.searchParams.set('lng', coords.lng.toFixed(4));
        url.searchParams.set('z', String(Math.round(z)));
        window.history.replaceState({}, '', url.toString());
      }
      return {
        selectedPoint: coords,
        selectedZoom: z,
        detailOpen: true,
        mapCenter: coords,
        mapZoom: z,
      };
    }),
  closeDetail: () =>
    set(() => {
      if (typeof window !== 'undefined') {
        const url = new URL(window.location.href);
        url.searchParams.delete('lat');
        url.searchParams.delete('lng');
        url.searchParams.delete('z');
        window.history.replaceState({}, '', url.toString());
      }
      return { detailOpen: false };
    }),
  setShareOpen: (shareOpen) => set({ shareOpen }),
  setIntroDone: (introDone) => set({ introDone }),
  setMapViewport: (mapCenter, mapZoom) => set({ mapCenter, mapZoom }),
}));

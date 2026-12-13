import type { LanguageCode, PlaceInfo } from './types';
import { CellTtlCache } from './cache';

const geocodeCache = new CellTtlCache<PlaceInfo>(30 * 60 * 1000);

async function fallbackReverseGeocode(
  lat: number,
  lng: number,
  zoomTier: number,
  zoom: number,
  language: LanguageCode,
  signal?: AbortSignal
): Promise<PlaceInfo | null> {
  try {
    const url = new URL('https://api.bigdatacloud.net/data/reverse-geocode-client');
    url.searchParams.set('latitude', lat.toFixed(4));
    url.searchParams.set('longitude', lng.toFixed(4));
    url.searchParams.set('localityLanguage', language);
    const res = await fetch(url.toString(), { signal });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      city?: string;
      locality?: string;
      principalSubdivision?: string;
      countryName?: string;
      localityInfo?: {
        administrative?: Array<{ name?: string; order?: number }>;
      };
    };
    const admins = data.localityInfo?.administrative ?? [];
    const state = data.principalSubdivision;
    const clean = (n?: string) => (n && n !== state && n !== data.countryName ? n : undefined);
    const district =
      clean(admins.find((a) => a.order === 6)?.name) ??
      clean(admins.find((a) => a.order === 5)?.name) ??
      clean(data.city);
    const locality = clean(data.locality) ?? clean(data.city) ?? district;

    let displayName: string;
    if (zoomTier === 1) {
      displayName = state ?? district ?? data.countryName ?? `${lat.toFixed(2)}°N, ${lng.toFixed(2)}°E`;
    } else if (zoomTier === 2) {
      const primary = district ?? locality;
      displayName = [primary, state].filter(Boolean).join(', ') || `${lat.toFixed(2)}°N, ${lng.toFixed(2)}°E`;
    } else {
      const parts = [locality, district !== locality ? district : undefined, state].filter(Boolean);
      displayName = parts.join(', ') || `${lat.toFixed(2)}°N, ${lng.toFixed(2)}°E`;
    }

    return {
      displayName,
      locality,
      district,
      state,
      country: data.countryName,
      zoomLevelUsed: zoom,
    };
  } catch (err) {
    if ((err as Error).name === 'AbortError') throw err;
    return null;
  }
}

/**
 * Reverse geocodes lat/lng with the free BigDataCloud client endpoint (OpenStreetMap-based)
 * in the chosen UI language.
 */
export async function reverseGeocodePlace(
  lat: number,
  lng: number,
  zoom: number,
  language: LanguageCode,
  signal?: AbortSignal
): Promise<PlaceInfo> {
  const zoomTier = zoom <= 6 ? 1 : zoom <= 9 ? 2 : 3;
  const key = `${lat.toFixed(2)},${lng.toFixed(2)},${language},${zoomTier}`;
  const cached = geocodeCache.get(key);
  if (cached) return cached;

  const fallback = await fallbackReverseGeocode(lat, lng, zoomTier, zoom, language, signal);
  if (fallback) {
    geocodeCache.set(key, fallback);
    return fallback;
  }

  return {
    displayName: `${lat.toFixed(2)}°N, ${lng.toFixed(2)}°E`,
    zoomLevelUsed: zoom,
  };
}

export interface PlaceSuggestion {
  placeId: string;
  mainText: string;
  secondaryText: string;
  fullText: string;
  directCoords?: { lat: number; lng: number };
}

export async function autocompleteIndiaPlaces(
  input: string,
  language: LanguageCode,
  signal?: AbortSignal
): Promise<PlaceSuggestion[]> {
  if (input.trim().length < 2) return [];

  // Fallback to Open-Meteo Geocoding (India-filtered) when Places API (New) returns 403/quota
  try {
    const u = new URL('https://geocoding-api.open-meteo.com/v1/search');
    u.searchParams.set('name', input.trim());
    u.searchParams.set('count', '6');
    u.searchParams.set('language', language);
    u.searchParams.set('countryCode', 'IN');
    const r = await fetch(u.toString(), { signal });
    if (!r.ok) return [];
    const g = (await r.json()) as {
      results?: Array<{
        id: number;
        name: string;
        admin2?: string;
        admin1?: string;
        latitude: number;
        longitude: number;
      }>;
    };
    const om = (g.results ?? []).map((item) => ({
      placeId: `om:${item.id}`,
      mainText: item.name,
      secondaryText: [item.admin2, item.admin1, 'India'].filter(Boolean).join(', '),
      fullText: [item.name, item.admin1].filter(Boolean).join(', '),
      directCoords: { lat: item.latitude, lng: item.longitude },
    }));
    if (om.length >= 3) return om;
    const extra = await photonIndiaSearch(input.trim(), signal).catch(() => []);
    const seen = new Set(om.map((o) => `${o.directCoords.lat.toFixed(2)},${o.directCoords.lng.toFixed(2)}`));
    return [
      ...om,
      ...extra.filter((e) => !seen.has(`${e.directCoords!.lat.toFixed(2)},${e.directCoords!.lng.toFixed(2)}`)),
    ].slice(0, 6);
  } catch (err) {
    if ((err as Error).name === 'AbortError') throw err;
    return [];
  }
}

/** OpenStreetMap search (Photon, free, no key) restricted to India — catches alternate spellings and villages. */
async function photonIndiaSearch(q: string, signal?: AbortSignal): Promise<PlaceSuggestion[]> {
  const u = new URL('https://photon.komoot.io/api/');
  u.searchParams.set('q', q);
  u.searchParams.set('limit', '6');
  u.searchParams.set('bbox', '68,6,98,37');
  const r = await fetch(u.toString(), { signal });
  if (!r.ok) return [];
  const d = (await r.json()) as {
    features?: Array<{
      geometry?: { coordinates?: [number, number] };
      properties?: { osm_id?: number; name?: string; county?: string; state?: string; countrycode?: string };
    }>;
  };
  return (d.features ?? [])
    .filter((f) => f.properties?.countrycode === 'IN' && f.geometry?.coordinates && f.properties?.name)
    .map((f) => {
      const p = f.properties!;
      const [lng, lat] = f.geometry!.coordinates!;
      return {
        placeId: `osm:${p.osm_id ?? `${lat},${lng}`}`,
        mainText: p.name!,
        secondaryText: [p.county, p.state, 'India'].filter(Boolean).join(', '),
        fullText: [p.name, p.state].filter(Boolean).join(', '),
        directCoords: { lat, lng },
      };
    });
}

export async function fetchPlaceLatLng(
  placeId: string,
  language: LanguageCode,
  directCoords?: { lat: number; lng: number }
): Promise<{ lat: number; lng: number; name?: string } | null> {
  if (directCoords) return directCoords;

  void placeId;
  void language;
  return null;
}

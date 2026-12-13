import { useEffect, useRef, useState } from 'react';
import { LocateFixed, Search, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import {
  autocompleteIndiaPlaces,
  fetchPlaceLatLng,
  type PlaceSuggestion,
} from '../../lib/geocode';
import { useAppStore } from '../../store/appStore';
import type { LanguageCode } from '../../lib/types';

export function SearchBar() {
  const { t, i18n } = useTranslation();
  const {
    language,
    setLanguage,
    tempUnit,
    setTempUnit,
    windUnit,
    setWindUnit,
    precipUnit,
    setPrecipUnit,
    selectPoint,
  } = useAppStore();

  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState<PlaceSuggestion[]>([]);
  const [open, setOpen] = useState(false);
  const [locating, setLocating] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setSuggestions([]);
      return;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      try {
        const res = await autocompleteIndiaPlaces(trimmed, language, controller.signal);
        setSuggestions(res);
        setOpen(true);
      } catch {
        // ignore aborted
      }
    }, 250);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [query, language]);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (!containerRef.current?.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const handleSelectSuggestion = async (s: PlaceSuggestion) => {
    setQuery(s.mainText);
    setOpen(false);
    const loc = await fetchPlaceLatLng(s.placeId, language, s.directCoords);
    if (loc) {
      selectPoint({ lat: loc.lat, lng: loc.lng }, 11);
    }
  };

  const handleMyLocation = () => {
    if (!navigator.geolocation) return;
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        selectPoint({ lat: pos.coords.latitude, lng: pos.coords.longitude }, 12);
      },
      () => setLocating(false),
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const handleLanguage = (lang: LanguageCode) => {
    setLanguage(lang);
    i18n.changeLanguage(lang);
  };

  return (
    <div className="pointer-events-auto flex flex-col gap-2 w-full max-w-2xl" ref={containerRef}>
      <div className="flex flex-wrap items-center gap-2">
        {/* Brand pill */}
        <div className="glass-panel rounded-2xl px-3.5 py-2 flex items-center gap-2.5 shrink-0 min-h-[44px]">
          <span className="h-2.5 w-2.5 rounded-full bg-cyan-400 shadow-[0_0_12px_rgba(34,211,238,0.85)]" />
          <div className="leading-tight">
            <div className="text-sm font-bold text-white tracking-tight">{t('appName')}</div>
            <div className="text-[10px] text-slate-400 hidden sm:block">{t('appTagline')}</div>
          </div>
        </div>

        {/* Search input */}
        <div className="relative flex-1 min-w-[200px]">
          <div className="glass-panel rounded-2xl flex items-center px-3 min-h-[44px] focus-within:border-cyan-400/60 transition">
            <Search size={16} className="text-slate-400 shrink-0 mr-2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onFocus={() => suggestions.length > 0 && setOpen(true)}
              placeholder={t('searchPlaceholder')}
              aria-label={t('searchPlaceholder')}
              className="w-full bg-transparent text-sm text-white placeholder-slate-400 focus:outline-none py-2"
            />
            {query && (
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setSuggestions([]);
                }}
                aria-label="Clear search"
                className="p-1.5 text-slate-400 hover:text-white"
              >
                <X size={15} />
              </button>
            )}
          </div>

          {open && suggestions.length > 0 && (
            <ul
              role="listbox"
              className="absolute left-0 right-0 mt-1.5 glass-panel rounded-2xl overflow-hidden z-50 divide-y divide-slate-800/70 max-h-72 overflow-y-auto"
            >
              {suggestions.map((s) => (
                <li key={s.placeId}>
                  <button
                    type="button"
                    onClick={() => handleSelectSuggestion(s)}
                    className="w-full text-left px-4 py-2.5 hover:bg-white/5 transition flex flex-col min-h-[44px]"
                  >
                    <span className="text-sm font-medium text-white">{s.mainText}</span>
                    {s.secondaryText && (
                      <span className="text-xs text-slate-400">{s.secondaryText}</span>
                    )}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* My location */}
        <button
          type="button"
          onClick={handleMyLocation}
          aria-label={t('myLocation')}
          className="glass-panel rounded-2xl px-3 min-h-[44px] min-w-[44px] flex items-center justify-center gap-1.5 text-xs font-medium text-cyan-200 hover:bg-cyan-500/20 transition shrink-0"
        >
          <LocateFixed size={16} className={locating ? 'animate-spin' : ''} />
          <span className="hidden md:inline">
            {locating ? t('locating') : t('myLocation')}
          </span>
        </button>
      </div>

      {/* Language & Unit toggles */}
      <div className="flex flex-wrap items-center gap-1.5">
        <div
          className="glass-chip rounded-xl p-0.5 flex items-center gap-0.5"
          role="group"
          aria-label="Language"
        >
          {(['en', 'hi', 'bn'] as LanguageCode[]).map((lang) => (
            <button
              key={lang}
              type="button"
              onClick={() => handleLanguage(lang)}
              className={`px-2.5 py-1 rounded-lg text-xs font-medium min-h-[36px] transition ${
                language === lang
                  ? 'bg-cyan-500/25 text-cyan-200'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              {lang === 'en' ? 'EN' : lang === 'hi' ? 'हिन्दी' : 'বাংলা'}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setTempUnit(tempUnit === 'C' ? 'F' : 'C')}
          aria-label="Toggle temperature unit"
          className="glass-chip rounded-xl px-2.5 py-1 min-h-[36px] text-xs font-medium text-slate-200 hover:text-white transition"
        >
          °{tempUnit}
        </button>
        <button
          type="button"
          onClick={() => setWindUnit(windUnit === 'kmh' ? 'ms' : 'kmh')}
          aria-label="Toggle wind unit"
          className="glass-chip rounded-xl px-2.5 py-1 min-h-[36px] text-xs font-medium text-slate-200 hover:text-white transition"
        >
          {windUnit === 'kmh' ? 'km/h' : 'm/s'}
        </button>
        <button
          type="button"
          onClick={() => setPrecipUnit(precipUnit === 'mm' ? 'in' : 'mm')}
          aria-label="Toggle precipitation unit"
          className="glass-chip rounded-xl px-2.5 py-1 min-h-[36px] text-xs font-medium text-slate-200 hover:text-white transition"
        >
          {precipUnit}
        </button>
      </div>
    </div>
  );
}

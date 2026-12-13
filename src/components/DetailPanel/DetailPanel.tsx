import { useEffect, useState } from 'react';
import { AnimatePresence, motion, type PanInfo } from 'framer-motion';
import {
  AlertCircle,
  Cloud,
  CloudSnow,
  Droplets,
  Eye,
  Gauge,
  Moon,
  Share2,
  Sprout,
  Sun,
  Sunrise,
  Sunset,
  Thermometer,
  Wind,
  X,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { usePointWeather } from '../../hooks/usePointWeather';
import { formatTemp, formatTimeIst } from '../../lib/units';
import { useAppStore } from '../../store/appStore';
import { AlertChips } from '../Alerts/AlertChips';
import { getConditionAccent, WeatherIcon } from '../Alerts/WeatherIcon';
import { HourlyForecastChart } from '../Charts/HourlyForecastChart';
import { CompareModels } from './CompareModels';
import { MonsoonCard } from './MonsoonCard';
import { TenDayForecast } from './TenDayForecast';
import { WindCompass } from './WindCompass';

function DetailSkeleton({ onClose }: { onClose: () => void }) {
  return (
    <div className="p-5 space-y-4 animate-pulse">
      <div className="flex items-start justify-between">
        <div className="space-y-2">
          <div className="h-5 w-48 bg-slate-700/70 rounded-lg" />
          <div className="h-3 w-36 bg-slate-800/80 rounded" />
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="h-11 w-11 rounded-xl bg-slate-800/70 flex items-center justify-center text-slate-300"
        >
          <X size={18} />
        </button>
      </div>
      <div className="h-28 bg-slate-800/60 rounded-2xl" />
      <div className="h-44 bg-slate-800/60 rounded-2xl" />
      <div className="h-56 bg-slate-800/60 rounded-2xl" />
    </div>
  );
}

function aqiBadgeColor(aqi: number): string {
  if (aqi <= 50) return 'bg-emerald-500/20 text-emerald-200 border-emerald-400/40';
  if (aqi <= 100) return 'bg-lime-500/20 text-lime-200 border-lime-400/40';
  if (aqi <= 200) return 'bg-amber-500/20 text-amber-200 border-amber-400/40';
  if (aqi <= 300) return 'bg-orange-500/20 text-orange-200 border-orange-400/40';
  if (aqi <= 400) return 'bg-red-500/20 text-red-200 border-red-400/40';
  return 'bg-rose-700/30 text-rose-100 border-rose-500/50';
}

export function DetailPanel() {
  const { t } = useTranslation();
  const {
    selectedPoint,
    selectedZoom,
    detailOpen,
    closeDetail,
    language,
    tempUnit,
    setShareOpen,
  } = useAppStore();

  const [mobileExpanded, setMobileExpanded] = useState(true);
  const [isMobile, setIsMobile] = useState(
    typeof window !== 'undefined' ? window.innerWidth < 768 : false
  );

  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    if (detailOpen) setMobileExpanded(true);
  }, [detailOpen, selectedPoint?.lat, selectedPoint?.lng]);

  const { data, isLoading } = usePointWeather(
    detailOpen ? selectedPoint : null,
    selectedZoom,
    language
  );

  const handleDragEnd = (_: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    if (info.offset.y > 120 || info.velocity.y > 450) {
      if (mobileExpanded) {
        setMobileExpanded(false);
      } else {
        closeDetail();
      }
    } else if (info.offset.y < -60 || info.velocity.y < -300) {
      setMobileExpanded(true);
    }
  };

  if (!detailOpen || !selectedPoint) return null;

  const minsAgo = data ? Math.max(0, Math.floor((Date.now() - data.weather.fetchedAt) / 60000)) : 0;
  const accent = data
    ? getConditionAccent(data.weather.current.weatherCode, data.weather.current.tempC)
    : getConditionAccent(0, 25);

  const panelInner =
    isLoading || !data ? (
      <DetailSkeleton onClose={closeDetail} />
    ) : (
      <div className="p-4 sm:p-5 space-y-4">
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg sm:text-xl font-bold text-white leading-tight break-words">
                {data.place.displayName}
              </h2>
              <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-emerald-500/20 border border-emerald-400/35 text-emerald-200">
                {t(`seasons.${data.intelligence.season.id}`)}
              </span>
            </div>
            <div className="text-xs text-slate-400 flex flex-wrap items-center gap-x-2.5 gap-y-0.5">
              <span>
                {data.weather.lat.toFixed(2)}°N, {data.weather.lng.toFixed(2)}°E
              </span>
              <span>·</span>
              <span>
                {t('detail.elevation')} {Math.round(data.weather.elevationM)} m
              </span>
              <span>·</span>
              <span>
                {formatTimeIst(new Date())} {t('detail.ist')}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setShareOpen(true)}
              aria-label={t('detail.shareCard')}
              className="h-11 px-3 rounded-xl bg-cyan-500/20 border border-cyan-400/40 text-cyan-200 hover:bg-cyan-500/30 transition inline-flex items-center gap-1.5 text-xs font-semibold"
            >
              <Share2 size={15} />
              <span className="hidden sm:inline">{t('detail.shareCard')}</span>
            </button>
            <button
              type="button"
              onClick={closeDetail}
              aria-label={t('detail.close')}
              className="h-11 w-11 rounded-xl bg-slate-800/70 hover:bg-slate-700/80 text-slate-200 flex items-center justify-center transition"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Hero Weather Card */}
        <div
          className={`rounded-2xl p-4 border ${accent.bgClass} ${accent.borderClass} space-y-3`}
        >
          <div className="flex items-center justify-between gap-4">
            <div>
              <div className="text-4xl sm:text-5xl font-bold tracking-tight text-white">
                {formatTemp(data.weather.current.tempC, tempUnit)}
              </div>
              <div className="text-xs text-slate-200 mt-1">
                {t('detail.feelsLike')}{' '}
                <span className="font-semibold">
                  {formatTemp(data.weather.current.feelsLikeC, tempUnit)}
                </span>{' '}
                · {data.weather.current.conditionText}
              </div>
            </div>

            <div className="h-16 w-16 rounded-2xl bg-black/25 flex items-center justify-center">
              <WeatherIcon
                code={data.weather.current.weatherCode}
                isDay={data.weather.current.isDay}
                iconUri={data.weather.current.iconUri}
                size={44}
              />
            </div>
          </div>

          <p className="text-sm text-slate-100 leading-relaxed">
            {data.intelligence.summarySentence}
          </p>

          {data.weather.modelsDisagree && (
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-500/20 border border-amber-400/40 text-amber-100 text-xs">
              <AlertCircle size={14} className="shrink-0" />
              <span>{t('detail.modelsDisagree')}</span>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-white/10 text-[11px] text-slate-300">
            <span>{t('detail.areaNote')}</span>
            <span>
              {minsAgo === 0 ? t('detail.justNow') : t('detail.updatedAgo', { mins: minsAgo })}
            </span>
          </div>
        </div>

        {/* Active Alerts */}
        <AlertChips report={data.intelligence} />

        {/* Snowfall detail card if relevant */}
        {(data.intelligence.snowfall.active || data.weather.current.snowDepthCm > 0) && (
          <div className="bg-slate-100/10 border border-white/25 rounded-2xl p-3.5 flex items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2.5">
              <CloudSnow size={20} className="text-white shrink-0" />
              <div>
                <div className="font-semibold text-white">{data.intelligence.snowfall.label}</div>
                <div className="text-slate-200">{data.intelligence.snowfall.explanation}</div>
              </div>
            </div>
            <span className="font-semibold text-white shrink-0">
              {t('detail.snowfallDepth', {
                cm: Math.round(data.weather.current.snowDepthCm),
              })}
            </span>
          </div>
        )}

        {/* Farmer Tip */}
        <div className="bg-emerald-950/40 border border-emerald-500/30 rounded-2xl p-3 flex items-start gap-2.5">
          <Sprout size={16} className="text-emerald-300 shrink-0 mt-0.5" />
          <div className="text-xs">
            <span className="font-semibold text-emerald-200">{t('detail.farmerTipTitle')}: </span>
            <span className="text-slate-200">{data.intelligence.farmerTip}</span>
          </div>
        </div>

        {/* 48h Hourly Chart */}
        <HourlyForecastChart hours={data.weather.hourly48} />

        {/* 10-Day Forecast */}
        <TenDayForecast days={data.weather.daily10} />

        {/* Wind & Atmosphere Grid */}
        <div className="space-y-2.5">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
            {t('detail.windAndAtmosphere')}
          </h3>

          <WindCompass
            windKmh={data.weather.current.windKmh}
            windGustKmh={data.weather.current.windGustKmh}
            windDirDeg={data.weather.current.windDirDeg}
          />

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
            <div className="bg-slate-950/50 border border-slate-800/70 rounded-xl p-2.5">
              <div className="flex items-center gap-1 text-slate-400 text-[11px]">
                <Droplets size={12} />
                {t('detail.humidity')}
              </div>
              <div className="text-sm font-semibold text-white mt-0.5">
                {Math.round(data.weather.current.humidity)}%
              </div>
            </div>

            <div className="bg-slate-950/50 border border-slate-800/70 rounded-xl p-2.5">
              <div className="flex items-center gap-1 text-slate-400 text-[11px]">
                <Thermometer size={12} />
                {t('detail.dewPoint')}
              </div>
              <div className="text-sm font-semibold text-white mt-0.5">
                {formatTemp(data.weather.current.dewPointC, tempUnit)}
              </div>
            </div>

            <div className="bg-slate-950/50 border border-slate-800/70 rounded-xl p-2.5">
              <div className="flex items-center gap-1 text-slate-400 text-[11px]">
                <Sun size={12} />
                {t('detail.uvIndex')}
              </div>
              <div className="text-sm font-semibold text-white mt-0.5">
                {data.weather.current.uvIndex.toFixed(1)}
              </div>
            </div>

            <div className="bg-slate-950/50 border border-slate-800/70 rounded-xl p-2.5">
              <div className="flex items-center gap-1 text-slate-400 text-[11px]">
                <Gauge size={12} />
                {t('detail.pressure')}
              </div>
              <div className="text-sm font-semibold text-white mt-0.5">
                {Math.round(data.weather.current.pressureHpa)} hPa
              </div>
            </div>

            <div className="bg-slate-950/50 border border-slate-800/70 rounded-xl p-2.5">
              <div className="flex items-center gap-1 text-slate-400 text-[11px]">
                <Eye size={12} />
                {t('detail.visibility')}
              </div>
              <div className="text-sm font-semibold text-white mt-0.5">
                {(data.weather.current.visibilityM / 1000).toFixed(1)} km
              </div>
            </div>

            <div className="bg-slate-950/50 border border-slate-800/70 rounded-xl p-2.5">
              <div className="flex items-center gap-1 text-slate-400 text-[11px]">
                <Cloud size={12} />
                {t('detail.cloudCover')}
              </div>
              <div className="text-sm font-semibold text-white mt-0.5">
                {Math.round(data.weather.current.cloudCover)}%
              </div>
            </div>
          </div>

          {/* Sun & Moon */}
          <div className="grid grid-cols-3 gap-2 text-xs">
            <div className="bg-slate-950/50 border border-slate-800/70 rounded-xl p-2.5">
              <div className="flex items-center gap-1 text-slate-400 text-[11px]">
                <Sunrise size={12} />
                {t('detail.sunrise')}
              </div>
              <div className="text-xs font-semibold text-amber-200 mt-0.5">
                {data.weather.current.sunriseIso
                  ? formatTimeIst(data.weather.current.sunriseIso)
                  : '--:--'}
              </div>
            </div>
            <div className="bg-slate-950/50 border border-slate-800/70 rounded-xl p-2.5">
              <div className="flex items-center gap-1 text-slate-400 text-[11px]">
                <Sunset size={12} />
                {t('detail.sunset')}
              </div>
              <div className="text-xs font-semibold text-orange-200 mt-0.5">
                {data.weather.current.sunsetIso
                  ? formatTimeIst(data.weather.current.sunsetIso)
                  : '--:--'}
              </div>
            </div>
            <div className="bg-slate-950/50 border border-slate-800/70 rounded-xl p-2.5">
              <div className="flex items-center gap-1 text-slate-400 text-[11px]">
                <Moon size={12} />
                {t('detail.moonPhase')}
              </div>
              <div className="text-[11px] font-semibold text-slate-200 mt-0.5 truncate">
                {data.weather.current.moonPhase?.replace(/_/g, ' ') ?? '—'}
              </div>
            </div>
          </div>
        </div>

        {/* Air Quality */}
        <div className="bg-slate-950/50 border border-slate-800/70 rounded-2xl p-3.5 space-y-2">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
              {t('detail.airQuality')}
            </h3>
            {data.weather.airQuality && (
              <span
                className={`px-2.5 py-0.5 rounded-full text-xs font-bold border ${aqiBadgeColor(
                  data.weather.airQuality.aqi
                )}`}
              >
                {data.weather.airQuality.aqi} · {data.weather.airQuality.category}
              </span>
            )}
          </div>
          {data.weather.airQuality ? (
            <div className="space-y-1 text-xs">
              <div className="text-slate-400 flex flex-wrap gap-2">
                <span>{data.weather.airQuality.scaleName}</span>
                {data.weather.airQuality.pm25 != null && (
                  <span>· PM2.5: {data.weather.airQuality.pm25.toFixed(1)} µg/m³</span>
                )}
                {data.weather.airQuality.pm10 != null && (
                  <span>· PM10: {data.weather.airQuality.pm10.toFixed(1)} µg/m³</span>
                )}
              </div>
              <p className="text-slate-200 leading-relaxed">
                {data.weather.airQuality.healthRecommendation}
              </p>
            </div>
          ) : (
            <p className="text-xs text-slate-400">{t('detail.aqiUnavailable')}</p>
          )}
        </div>

        {/* Monsoon / Season Card */}
        <MonsoonCard
          monsoon={data.intelligence.monsoon}
          last7DaysRainMm={data.weather.normals?.last7DaysRainMm ?? 0}
          normalWeekRainMm={data.weather.normals?.normalWeekRainMm ?? 0}
        />

        {/* Compare Models */}
        <CompareModels models={data.weather.models} />

        {/* Data Sources + IMD Official Authority */}
        <div className="text-[11px] text-slate-400 space-y-1 pt-1 pb-2">
          <div className="flex items-center gap-1.5">
            <Wind size={12} />
            <span>{data.weather.sourceSummary.join(' · ')}</span>
          </div>
          <div>
            <a
              href="https://mausam.imd.gov.in/"
              target="_blank"
              rel="noreferrer"
              className="text-cyan-300 hover:underline"
            >
              {t('detail.imdAuthority')}
            </a>
          </div>
        </div>
      </div>
    );

  return (
    <AnimatePresence>
      {isMobile ? (
        <motion.aside
          key="mobile-sheet"
          aria-label="Location weather details"
          initial={{ y: '100%' }}
          animate={{ y: mobileExpanded ? '8vh' : '64vh' }}
          exit={{ y: '100%' }}
          transition={{ type: 'spring', damping: 28, stiffness: 280 }}
          drag="y"
          dragConstraints={{ top: 0, bottom: 320 }}
          dragElastic={0.1}
          onDragEnd={handleDragEnd}
          className="fixed inset-x-0 bottom-0 z-40 h-[92vh] glass-panel rounded-t-3xl flex flex-col overflow-hidden"
        >
          <button
            type="button"
            onClick={() => setMobileExpanded((v) => !v)}
            aria-label="Toggle sheet height"
            className="w-full py-3 flex items-center justify-center shrink-0 min-h-[36px] cursor-grab active:cursor-grabbing"
          >
            <span className="h-1.5 w-12 rounded-full bg-slate-500/70" />
          </button>
          <div className="flex-1 overflow-y-auto custom-scroll pb-10">{panelInner}</div>
        </motion.aside>
      ) : (
        <motion.aside
          key="desktop-panel"
          aria-label="Location weather details"
          initial={{ x: 460, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          exit={{ x: 460, opacity: 0 }}
          transition={{ type: 'spring', damping: 28, stiffness: 280 }}
          className="fixed top-4 right-4 bottom-12 z-40 w-[430px] max-w-[92vw] glass-panel rounded-2xl overflow-y-auto custom-scroll"
        >
          {panelInner}
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
